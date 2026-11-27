import { v4 as uuidv4 } from 'uuid';
import {
  OnboardingRulesEngine,
  type RuleMilestone,
  type RuleTask,
} from '../policies/onboarding-rules.engine.js';
import type {
  OnboardingRepository,
  StudentOnboardingRecord,
  StudentTaskRecord,
} from '../repositories/onboarding.repository.js';

export class OnboardingNotFoundError extends Error {
  status = 404;
  code = 'NOT_FOUND';
}

export class OnboardingProgressService {
  constructor(private readonly repo: OnboardingRepository) {}

  /**
   * Workflow A: Idempotent enrollment initialization.
   */
  initializeForStudent(
    studentId: string,
    enrollmentDate: string = new Date().toISOString(),
    advisorId: string = 'ADV-001'
  ): StudentOnboardingRecord {
    const existing = this.repo.findOnboardingByStudentId(studentId);
    if (existing) {
      return existing;
    }

    const onboardingId = uuidv4();
    const nowIso = new Date().toISOString();

    const record: StudentOnboardingRecord = {
      id: onboardingId,
      studentId,
      advisorId,
      enrollmentDate,
      completionPercentage: 0,
      isCompleted: false,
      gracePeriodExpired: false,
      adminOverrideBy: null,
      overrideReason: null,
      extendedUntil: null,
      completedAt: null,
      createdAt: nowIso,
    };

    const tasks: StudentTaskRecord[] = this.repo
      .getTaskTemplates()
      .map((tpl) => ({
        id: tpl.id,
        onboardingId,
        templateId: tpl.id,
        milestoneId: tpl.milestoneId,
        status: tpl.milestoneId === 'ms_1' ? 'PENDING' : 'LOCKED',
        submissionData: null,
        completedAt: null,
        updatedAt: nowIso,
      }));

    this.repo.createOnboarding(record, tasks);
    this.repo.appendAuditLog({
      studentId,
      actorId: 'SYSTEM',
      action: 'ONBOARDING_INITIALIZED',
      entityType: 'student_onboarding',
      entityId: onboardingId,
      previousState: null,
      newState: { enrollmentDate, advisorId },
      reason: 'Student enrollment initialized',
    });

    return record;
  }

  getStudentProgress(studentId: string, now: Date = new Date()) {
    const onboarding = this.repo.findOnboardingByStudentId(studentId);
    if (!onboarding) {
      throw new OnboardingNotFoundError(
        `Onboarding record not found for student ${studentId}`
      );
    }

    const templates = this.repo.getTaskTemplates();
    const taskRecords = this.repo.getTasksForStudent(studentId);
    const milestoneTemplates = this.repo.getMilestones();

    const ruleTasks: RuleTask[] = taskRecords.map((tr) => {
      const tpl = templates.find((t) => t.id === tr.templateId)!;
      return {
        id: tr.id,
        milestoneId: tr.milestoneId,
        isMandatory: tpl.isMandatory,
        status: tr.status,
        dueDay: tpl.dueDay,
        type: tpl.type,
      };
    });

    const allMandatoryCompleted =
      OnboardingRulesEngine.areAllMandatoryCompleted(ruleTasks);
    const completionPercentage =
      OnboardingRulesEngine.calculateCompletionPercentage(ruleTasks);

    const { currentDay, daysRemaining, isGracePeriodExpired } =
      OnboardingRulesEngine.calculateDayMetrics(
        onboarding.enrollmentDate,
        allMandatoryCompleted,
        onboarding.extendedUntil,
        now
      );

    // Sync cached fields if changed
    if (
      onboarding.completionPercentage !== completionPercentage ||
      onboarding.gracePeriodExpired !== isGracePeriodExpired
    ) {
      this.repo.saveOnboarding({
        ...onboarding,
        completionPercentage,
        gracePeriodExpired: isGracePeriodExpired,
      });
    }

    const ruleMilestones: RuleMilestone[] = milestoneTemplates.map((ms) => ({
      id: ms.id,
      phaseNumber: ms.phaseNumber,
      dayRange: [ms.startDay, ms.endDay],
      tasks: ruleTasks.filter((t) => t.milestoneId === ms.id),
    }));

    const milestones = milestoneTemplates.map((ms) => {
      const ruleMs = ruleMilestones.find((rm) => rm.id === ms.id)!;
      const isUnlocked = OnboardingRulesEngine.isMilestoneUnlocked(
        ruleMs,
        ruleMilestones,
        currentDay
      );

      const tasks = taskRecords
        .filter((tr) => tr.milestoneId === ms.id)
        .map((tr) => {
          const tpl = templates.find((t) => t.id === tr.templateId)!;
          const effectiveStatus =
            isUnlocked && tr.status === 'LOCKED' ? 'PENDING' : tr.status;
          const docs =
            tpl.type === 'DOCUMENT_UPLOAD'
              ? this.repo.findDocumentsByTask(studentId, tr.id)
              : [];
          const latestDoc = docs[0];

          return {
            id: tr.id,
            milestoneId: tr.milestoneId,
            title: tpl.title,
            description: tpl.description,
            type: tpl.type,
            isMandatory: tpl.isMandatory,
            status: effectiveStatus,
            dueDay: tpl.dueDay,
            isOverdue: OnboardingRulesEngine.isTaskOverdue(
              {
                id: tr.id,
                milestoneId: tr.milestoneId,
                isMandatory: tpl.isMandatory,
                status: effectiveStatus,
                dueDay: tpl.dueDay,
                type: tpl.type,
              },
              currentDay
            ),
            ...(latestDoc?.reviewStatus === 'REJECTED' &&
            latestDoc.rejectionReason
              ? { rejectionReason: latestDoc.rejectionReason }
              : {}),
            ...(tpl.metadata || latestDoc
              ? {
                  metadata: {
                    ...tpl.metadata,
                    ...(latestDoc
                      ? {
                          uploadedFileUrl: `/api/v1/students/${studentId}/onboarding/documents/${latestDoc.id}/download`,
                          uploadedAt: latestDoc.createdAt,
                        }
                      : {}),
                  },
                }
              : {}),
          };
        });

      return {
        id: ms.id,
        phaseNumber: ms.phaseNumber,
        title: ms.title,
        dayRange: [ms.startDay, ms.endDay] as [number, number],
        isUnlocked,
        tasks,
      };
    });

    return {
      studentId: onboarding.studentId,
      enrollmentDate: onboarding.enrollmentDate,
      currentDay,
      daysRemaining,
      completionPercentage,
      isGracePeriodExpired,
      advisorContact: this.repo.getAdvisor(onboarding.advisorId),
      milestones,
    };
  }

  /**
   * BR-11: Admin-only 7-day grace period override with mandatory audit log.
   */
  applyAdminOverride(
    studentId: string,
    adminId: string,
    reason: string
  ): StudentOnboardingRecord {
    const onboarding = this.repo.findOnboardingByStudentId(studentId);
    if (!onboarding) {
      throw new OnboardingNotFoundError(
        `Onboarding record not found for student ${studentId}`
      );
    }

    const extendedUntil = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const updated: StudentOnboardingRecord = {
      ...onboarding,
      gracePeriodExpired: false,
      adminOverrideBy: adminId,
      overrideReason: reason,
      extendedUntil,
    };

    this.repo.saveOnboarding(updated);
    this.repo.appendAuditLog({
      studentId,
      actorId: adminId,
      action: 'GRACE_PERIOD_OVERRIDE',
      entityType: 'student_onboarding',
      entityId: onboarding.id,
      previousState: { gracePeriodExpired: onboarding.gracePeriodExpired },
      newState: { gracePeriodExpired: false, extendedUntil },
      reason,
    });

    return updated;
  }
}
