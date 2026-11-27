export type TaskStatus =
  | 'LOCKED'
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'UNDER_REVIEW'
  | 'COMPLETED'
  | 'REJECTED';

export type TaskType =
  | 'FORM'
  | 'DOCUMENT_UPLOAD'
  | 'VIDEO_ACK'
  | 'QUIZ'
  | 'EXTERNAL_LINK';

export interface RuleTask {
  id: string;
  milestoneId: string;
  isMandatory: boolean;
  status: TaskStatus;
  dueDay: number;
  type: TaskType;
}

export interface RuleMilestone {
  id: string;
  phaseNumber: 1 | 2 | 3 | 4;
  dayRange: [number, number];
  tasks: RuleTask[];
}

export const QUIZ_PASSING_SCORE = 80;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (BR-08)
export const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
] as const;

export class OnboardingRulesEngine {
  /**
   * BR-01: Day 1 = enrollmentDate in UTC calendar days.
   */
  static calculateDayMetrics(
    enrollmentDateIso: string,
    allMandatoryTasksCompleted: boolean,
    extendedUntilIso?: string | null,
    now: Date = new Date()
  ): {
    currentDay: number;
    daysRemaining: number;
    isGracePeriodExpired: boolean;
  } {
    const enrollment = new Date(enrollmentDateIso);
    const todayUtc = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate()
    );
    const enrollUtc = Date.UTC(
      enrollment.getUTCFullYear(),
      enrollment.getUTCMonth(),
      enrollment.getUTCDate()
    );

    const diffDays = Math.floor((todayUtc - enrollUtc) / (1000 * 60 * 60 * 24));
    const currentDay = Math.max(1, diffDays + 1);
    const daysRemaining = Math.max(0, 15 - currentDay);

    const hasActiveOverride =
      Boolean(extendedUntilIso) && new Date(extendedUntilIso!) > now;

    const isGracePeriodExpired =
      currentDay > 15 && !allMandatoryTasksCompleted && !hasActiveOverride;

    return {
      currentDay,
      daysRemaining,
      isGracePeriodExpired,
    };
  }

  /**
   * BR-05 & BR-06: Completion percentage calculated strictly across mandatory tasks
   * where status === 'COMPLETED'.
   */
  static calculateCompletionPercentage(tasks: RuleTask[]): number {
    const mandatoryTasks = tasks.filter((t) => t.isMandatory);
    if (mandatoryTasks.length === 0) return 100;
    const completedCount = mandatoryTasks.filter(
      (t) => t.status === 'COMPLETED'
    ).length;
    return Math.round((completedCount / mandatoryTasks.length) * 100);
  }

  static areAllMandatoryCompleted(tasks: RuleTask[]): boolean {
    const mandatory = tasks.filter((t) => t.isMandatory);
    return (
      mandatory.length > 0 && mandatory.every((t) => t.status === 'COMPLETED')
    );
  }

  /**
   * BR-02: Phase 1 unlocks on Day 1. Phase N unlocks when currentDay >= startDay
   * OR all mandatory tasks in Phase N-1 are COMPLETED.
   */
  static isMilestoneUnlocked(
    milestone: RuleMilestone,
    allMilestones: RuleMilestone[],
    currentDay: number
  ): boolean {
    if (milestone.phaseNumber === 1) return true;
    if (currentDay >= milestone.dayRange[0]) return true;

    const previousPhase = allMilestones.find(
      (m) => m.phaseNumber === milestone.phaseNumber - 1
    );
    if (!previousPhase) return true;

    return this.areAllMandatoryCompleted(previousPhase.tasks);
  }

  /**
   * BR-03: Task is overdue when currentDay > task.dueDay and status !== 'COMPLETED'.
   */
  static isTaskOverdue(task: RuleTask, currentDay: number): boolean {
    return currentDay > task.dueDay && task.status !== 'COMPLETED';
  }

  /**
   * BR-07: Readiness Quiz requires >= 80% to pass.
   */
  static evaluateQuizSubmission(submissionData: Record<string, unknown>): {
    passed: boolean;
    score: number;
  } {
    const rawScore = Number(submissionData.quizScore ?? 0);
    const score = Number.isFinite(rawScore) ? rawScore : 0;
    return {
      passed: score >= QUIZ_PASSING_SCORE,
      score,
    };
  }

  /**
   * Validates file binary magic bytes against PDF, JPEG, and PNG signatures.
   */
  static detectMimeFromMagicBytes(
    buffer: Buffer
  ): 'application/pdf' | 'image/jpeg' | 'image/png' | null {
    if (buffer.length < 4) return null;

    // PDF: %PDF (25 50 44 46)
    if (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    ) {
      return 'application/pdf';
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return 'image/png';
    }

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }

    return null;
  }
}
