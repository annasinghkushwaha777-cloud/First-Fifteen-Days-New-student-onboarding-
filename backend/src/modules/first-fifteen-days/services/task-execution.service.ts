import type { CompleteTaskDto } from '../dto/complete-task.dto.js';
import {
  OnboardingRulesEngine,
  type RuleMilestone,
  type RuleTask,
} from '../policies/onboarding-rules.engine.js';
import type { OnboardingRepository } from '../repositories/onboarding.repository.js';
import { OnboardingNotFoundError } from './onboarding-progress.service.js';

export class DomainRuleError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
  }
}

export class TaskExecutionService {
  constructor(private readonly repo: OnboardingRepository) {}

  submitTask(
    studentId: string,
    taskId: string,
    dto: CompleteTaskDto,
    now: Date = new Date()
  ) {
    const onboarding = this.repo.findOnboardingByStudentId(studentId);
    if (!onboarding) {
      throw new OnboardingNotFoundError(
        `Onboarding record not found for student ${studentId}`
      );
    }

    const templates = this.repo.getTaskTemplates();
    const taskRecords = this.repo.getTasksForStudent(studentId);
    const targetRecord = taskRecords.find((t) => t.id === taskId);
    const targetTemplate = templates.find((t) => t.id === taskId);

    if (!targetRecord || !targetTemplate) {
      throw new DomainRuleError(404, 'TASK_NOT_FOUND', `Task ${taskId} not found.`);
    }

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

    const { currentDay } = OnboardingRulesEngine.calculateDayMetrics(
      onboarding.enrollmentDate,
      OnboardingRulesEngine.areAllMandatoryCompleted(ruleTasks),
      onboarding.extendedUntil,
      now
    );

    const ruleMilestones: RuleMilestone[] = this.repo
      .getMilestones()
      .map((ms) => ({
        id: ms.id,
        phaseNumber: ms.phaseNumber,
        dayRange: [ms.startDay, ms.endDay],
        tasks: ruleTasks.filter((t) => t.milestoneId === ms.id),
      }));

    const targetMilestone = ruleMilestones.find(
      (m) => m.id === targetRecord.milestoneId
    )!;

    if (
      !OnboardingRulesEngine.isMilestoneUnlocked(
        targetMilestone,
        ruleMilestones,
        currentDay
      )
    ) {
      throw new DomainRuleError(
        403,
        'MILESTONE_LOCKED',
        'Complete prerequisite phase before submitting this task.'
      );
    }

    if (targetTemplate.type === 'DOCUMENT_UPLOAD') {
      throw new DomainRuleError(
        400,
        'VALIDATION_FAILED',
        'Document upload tasks must use the /document endpoint.'
      );
    }

    let nextStatus = dto.status;

    // BR-07: Readiness Quiz requires >= 80% score
    if (targetTemplate.type === 'QUIZ' && dto.status === 'COMPLETED') {
      const quizResult = OnboardingRulesEngine.evaluateQuizSubmission(
        dto.submissionData
      );
      if (!quizResult.passed) {
        nextStatus = 'IN_PROGRESS';
      }
    }

    const previousStatus = targetRecord.status;
    const nowIso = now.toISOString();

    const updatedTasks = taskRecords.map((tr) =>
      tr.id === taskId
        ? {
            ...tr,
            status: nextStatus,
            submissionData: dto.submissionData,
            completedAt:
              nextStatus === 'COMPLETED' ? tr.completedAt ?? nowIso : null,
            updatedAt: nowIso,
          }
        : tr
    );

    const updatedRuleTasks: RuleTask[] = updatedTasks.map((tr) => {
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

    const completionPercentage =
      OnboardingRulesEngine.calculateCompletionPercentage(updatedRuleTasks);
    const onboardingCompleted = completionPercentage === 100;

    this.repo.saveTasksForStudent(studentId, updatedTasks);
    this.repo.saveOnboarding({
      ...onboarding,
      completionPercentage,
      isCompleted: onboardingCompleted,
      gracePeriodExpired: onboardingCompleted ? false : onboarding.gracePeriodExpired,
      completedAt: onboardingCompleted ? onboarding.completedAt ?? nowIso : null,
    });

    this.repo.appendAuditLog({
      studentId,
      actorId: studentId,
      action: 'TASK_SUBMITTED',
      entityType: 'student_onboarding_tasks',
      entityId: taskId,
      previousState: { status: previousStatus },
      newState: { status: nextStatus, completionPercentage },
      reason: null,
    });

    return {
      taskId,
      status: nextStatus,
      completionPercentage,
      onboardingCompleted,
    };
  }
}
