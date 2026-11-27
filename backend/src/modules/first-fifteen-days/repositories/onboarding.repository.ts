import { v4 as uuidv4 } from 'uuid';
import type { DocumentCategory } from '../dto/upload-document.dto.js';
import type { TaskStatus, TaskType } from '../policies/onboarding-rules.engine.js';

export interface AdvisorProfile {
  id: string;
  name: string;
  email: string;
  bookingUrl: string;
}

export interface MilestoneTemplate {
  id: string;
  phaseNumber: 1 | 2 | 3 | 4;
  title: string;
  startDay: number;
  endDay: number;
}

export interface TaskTemplate {
  id: string;
  milestoneId: string;
  title: string;
  description: string;
  type: TaskType;
  isMandatory: boolean;
  dueDay: number;
  metadata?: {
    videoUrl?: string;
    externalUrl?: string;
    acceptedMimeTypes?: string[];
    maxFileSizeMb?: number;
    documentCategory?: DocumentCategory;
  };
  isActive: boolean;
}

export interface StudentTaskRecord {
  id: string;
  onboardingId: string;
  templateId: string;
  milestoneId: string;
  status: TaskStatus;
  submissionData: Record<string, unknown> | null;
  completedAt: string | null;
  updatedAt: string;
}

export interface OnboardingDocumentRecord {
  id: string;
  studentTaskId: string;
  studentId: string;
  documentCategory: DocumentCategory;
  storageKey: string;
  originalFilename: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  fileSizeBytes: number;
  reviewStatus: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  buffer?: Buffer;
}

export interface StudentOnboardingRecord {
  id: string;
  studentId: string;
  advisorId: string;
  enrollmentDate: string;
  completionPercentage: number;
  isCompleted: boolean;
  gracePeriodExpired: boolean;
  adminOverrideBy: string | null;
  overrideReason: string | null;
  extendedUntil: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface OnboardingAuditLog {
  id: string;
  studentId: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  previousState: Record<string, unknown> | null;
  newState: Record<string, unknown> | null;
  reason: string | null;
  createdAt: string;
}

const DEFAULT_ADVISORS: Record<string, AdvisorProfile> = {
  'ADV-001': {
    id: 'ADV-001',
    name: 'Prof. Komal Gupta',
    email: 'komal.gupta@university.edu',
    bookingUrl: 'https://portal.university.edu/advisors/k-gupta',
  },
};

const MILESTONE_TEMPLATES: MilestoneTemplate[] = [
  {
    id: 'ms_1',
    phaseNumber: 1,
    title: 'Days 1–3: Profile & KYC',
    startDay: 1,
    endDay: 3,
  },
  {
    id: 'ms_2',
    phaseNumber: 2,
    title: 'Days 4–7: Orientation & Policies',
    startDay: 4,
    endDay: 7,
  },
  {
    id: 'ms_3',
    phaseNumber: 3,
    title: 'Days 8–12: Courses & Digital Tools',
    startDay: 8,
    endDay: 12,
  },
  {
    id: 'ms_4',
    phaseNumber: 4,
    title: 'Days 13–15: Readiness & Portal Unlock',
    startDay: 13,
    endDay: 15,
  },
];

const TASK_TEMPLATES: TaskTemplate[] = [
  {
    id: 'task_101',
    milestoneId: 'ms_1',
    title: 'Verify Personal & Emergency Contact Details',
    description:
      'Confirm your phone number, permanent address, and guardian contact.',
    type: 'FORM',
    isMandatory: true,
    dueDay: 2,
    isActive: true,
  },
  {
    id: 'task_102',
    milestoneId: 'ms_1',
    title: 'Upload Government ID & Senior Secondary Transcript',
    description: 'Upload clear PDF or JPG scans for registrar verification.',
    type: 'DOCUMENT_UPLOAD',
    isMandatory: true,
    dueDay: 3,
    metadata: {
      acceptedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
      maxFileSizeMb: 5,
      documentCategory: 'TRANSCRIPT',
    },
    isActive: true,
  },
  {
    id: 'task_201',
    milestoneId: 'ms_2',
    title: 'Watch Campus Orientation & Safety Briefing',
    description:
      'Complete the 4-minute welcome briefing covering campus facilities and emergency protocols.',
    type: 'VIDEO_ACK',
    isMandatory: true,
    dueDay: 5,
    metadata: {
      videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
    },
    isActive: true,
  },
  {
    id: 'task_202',
    milestoneId: 'ms_2',
    title: 'Acknowledge Academic Integrity & Honor Code',
    description:
      'Review and sign the university academic integrity, anti-plagiarism, and conduct policies.',
    type: 'FORM',
    isMandatory: true,
    dueDay: 6,
    isActive: true,
  },
  {
    id: 'task_301',
    milestoneId: 'ms_3',
    title: 'Activate University Email & LMS Workspace',
    description:
      'Set up your @university.edu SSO credentials and verify access to the Learning Management System.',
    type: 'EXTERNAL_LINK',
    isMandatory: true,
    dueDay: 9,
    metadata: {
      externalUrl: 'https://lms.university.edu/activate',
    },
    isActive: true,
  },
  {
    id: 'task_302',
    milestoneId: 'ms_3',
    title: 'Upload Tuition Fee Payment Receipt',
    description:
      'Attach your semester tuition confirmation receipt for finance clearance.',
    type: 'DOCUMENT_UPLOAD',
    isMandatory: false,
    dueDay: 11,
    metadata: {
      acceptedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
      maxFileSizeMb: 5,
      documentCategory: 'FEE_RECEIPT',
    },
    isActive: true,
  },
  {
    id: 'task_401',
    milestoneId: 'ms_4',
    title: 'Complete First Fifteen Days Readiness Quiz',
    description:
      'Pass the 3-question check on academic policies, advising support, and LMS deadlines.',
    type: 'QUIZ',
    isMandatory: true,
    dueDay: 15,
    isActive: true,
  },
];

export class OnboardingRepository {
  private onboardings = new Map<string, StudentOnboardingRecord>();
  private tasksByStudent = new Map<string, StudentTaskRecord[]>();
  private documents = new Map<string, OnboardingDocumentRecord>();
  private auditLogs: OnboardingAuditLog[] = [];

  constructor() {
    this.seedDemoStudent();
  }

  private seedDemoStudent(): void {
    const studentId = 'STU-2026-0055';
    const threeDaysAgo = new Date(
      Date.now() - 3 * 24 * 60 * 60 * 1000
    ).toISOString();
    const onboardingId = uuidv4();
    const nowIso = new Date().toISOString();

    this.onboardings.set(studentId, {
      id: onboardingId,
      studentId,
      advisorId: 'ADV-001',
      enrollmentDate: threeDaysAgo,
      completionPercentage: 17,
      isCompleted: false,
      gracePeriodExpired: false,
      adminOverrideBy: null,
      overrideReason: null,
      extendedUntil: null,
      completedAt: null,
      createdAt: threeDaysAgo,
    });

    const tasks: StudentTaskRecord[] = TASK_TEMPLATES.map((tpl) => {
      if (tpl.id === 'task_101') {
        return {
          id: tpl.id,
          onboardingId,
          templateId: tpl.id,
          milestoneId: tpl.milestoneId,
          status: 'COMPLETED',
          submissionData: { verified: true },
          completedAt: nowIso,
          updatedAt: nowIso,
        };
      }
      if (tpl.id === 'task_102') {
        return {
          id: tpl.id,
          onboardingId,
          templateId: tpl.id,
          milestoneId: tpl.milestoneId,
          status: 'REJECTED',
          submissionData: null,
          completedAt: null,
          updatedAt: nowIso,
        };
      }
      return {
        id: tpl.id,
        onboardingId,
        templateId: tpl.id,
        milestoneId: tpl.milestoneId,
        status: tpl.milestoneId === 'ms_4' ? 'LOCKED' : 'PENDING',
        submissionData: null,
        completedAt: null,
        updatedAt: nowIso,
      };
    });

    this.tasksByStudent.set(studentId, tasks);

    const rejectedDocId = 'doc_102_initial';
    this.documents.set(rejectedDocId, {
      id: rejectedDocId,
      studentTaskId: 'task_102',
      studentId,
      documentCategory: 'TRANSCRIPT',
      storageKey: 'onboarding-docs-private/stu-2026-0055/initial-transcript.pdf',
      originalFilename: 'transcript_scan.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 245_120,
      reviewStatus: 'REJECTED',
      rejectionReason:
        'Uploaded transcript is cropped; please re-upload full page.',
      reviewedBy: 'ADV-001',
      reviewedAt: nowIso,
      createdAt: nowIso,
    });
  }

  getMilestones(): MilestoneTemplate[] {
    return MILESTONE_TEMPLATES;
  }

  getTaskTemplates(): TaskTemplate[] {
    return TASK_TEMPLATES.filter((t) => t.isActive);
  }

  getAdvisor(advisorId: string): AdvisorProfile {
    return (
      DEFAULT_ADVISORS[advisorId] ?? {
        id: advisorId,
        name: 'Prof. Komal Gupta',
        email: 'komal.gupta@university.edu',
        bookingUrl: 'https://portal.university.edu/advisors/k-gupta',
      }
    );
  }

  findOnboardingByStudentId(studentId: string): StudentOnboardingRecord | null {
    return this.onboardings.get(studentId) ?? null;
  }

  listAllIncompleteOnboardings(): StudentOnboardingRecord[] {
    return Array.from(this.onboardings.values()).filter((o) => !o.isCompleted);
  }

  createOnboarding(
    record: StudentOnboardingRecord,
    tasks: StudentTaskRecord[]
  ): StudentOnboardingRecord {
    this.onboardings.set(record.studentId, record);
    this.tasksByStudent.set(record.studentId, tasks);
    return record;
  }

  saveOnboarding(record: StudentOnboardingRecord): StudentOnboardingRecord {
    this.onboardings.set(record.studentId, record);
    return record;
  }

  getTasksForStudent(studentId: string): StudentTaskRecord[] {
    return this.tasksByStudent.get(studentId) ?? [];
  }

  saveTasksForStudent(studentId: string, tasks: StudentTaskRecord[]): void {
    this.tasksByStudent.set(studentId, tasks);
  }

  saveDocument(doc: OnboardingDocumentRecord): OnboardingDocumentRecord {
    this.documents.set(doc.id, doc);
    return doc;
  }

  findDocumentById(documentId: string): OnboardingDocumentRecord | null {
    return this.documents.get(documentId) ?? null;
  }

  findDocumentsByTask(
    studentId: string,
    taskId: string
  ): OnboardingDocumentRecord[] {
    return Array.from(this.documents.values())
      .filter((d) => d.studentId === studentId && d.studentTaskId === taskId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  listAllDocuments(): OnboardingDocumentRecord[] {
    return Array.from(this.documents.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  appendAuditLog(
    entry: Omit<OnboardingAuditLog, 'id' | 'createdAt'>
  ): OnboardingAuditLog {
    const log: OnboardingAuditLog = {
      ...entry,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.push(log);
    return log;
  }

  getAuditLogsForStudent(studentId: string): OnboardingAuditLog[] {
    return this.auditLogs.filter((l) => l.studentId === studentId);
  }
}
