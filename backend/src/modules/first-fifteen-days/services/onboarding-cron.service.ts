import cron from 'node-cron';
import { OnboardingRulesEngine } from '../policies/onboarding-rules.engine.js';
import type { OnboardingRepository } from '../repositories/onboarding.repository.js';

export interface CronSweepResult {
  scannedCount: number;
  day12WarningsSent: string[];
  day16ExpiredFlagged: string[];
}

export class OnboardingCronService {
  private task: ReturnType<typeof cron.schedule> | null = null;

  constructor(private readonly repo: OnboardingRepository) {}

  runDailyDeadlineSweep(now: Date = new Date()): CronSweepResult {
    const incompleteRecords = this.repo.listAllIncompleteOnboardings();
    const templates = this.repo.getTaskTemplates();

    const day12WarningsSent: string[] = [];
    const day16ExpiredFlagged: string[] = [];

    for (const record of incompleteRecords) {
      const taskRecords = this.repo.getTasksForStudent(record.studentId);
      const ruleTasks = taskRecords.map((tr) => {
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
      const { currentDay, isGracePeriodExpired } =
        OnboardingRulesEngine.calculateDayMetrics(
          record.enrollmentDate,
          allMandatoryCompleted,
          record.extendedUntil,
          now
        );

      if (currentDay === 12 && !allMandatoryCompleted) {
        day12WarningsSent.push(record.studentId);
        this.repo.appendAuditLog({
          studentId: record.studentId,
          actorId: 'CRON_WORKER',
          action: 'DAY_12_URGENCY_ALERT_DISPATCHED',
          entityType: 'student_onboarding',
          entityId: record.id,
          previousState: null,
          newState: { currentDay, advisorId: record.advisorId },
          reason: '72-hour onboarding deadline warning',
        });
      }

      if (isGracePeriodExpired && !record.gracePeriodExpired) {
        this.repo.saveOnboarding({
          ...record,
          gracePeriodExpired: true,
        });
        day16ExpiredFlagged.push(record.studentId);
        this.repo.appendAuditLog({
          studentId: record.studentId,
          actorId: 'CRON_WORKER',
          action: 'ONBOARDING_EXPIRED',
          entityType: 'student_onboarding',
          entityId: record.id,
          previousState: { gracePeriodExpired: false },
          newState: { gracePeriodExpired: true, currentDay },
          reason: 'Day 16+ grace period expired with incomplete mandatory tasks',
        });
      }
    }

    return {
      scannedCount: incompleteRecords.length,
      day12WarningsSent,
      day16ExpiredFlagged,
    };
  }

  /**
   * Daily Cron at 00:30 UTC (02_system_architecture_md.md).
   */
  startSchedule(): void {
    if (this.task) return;
    this.task = cron.schedule(
      '30 0 * * *',
      () => {
        this.runDailyDeadlineSweep();
      },
      { timezone: 'UTC' }
    );
  }

  stopSchedule(): void {
    this.task?.stop();
    this.task = null;
  }
}
