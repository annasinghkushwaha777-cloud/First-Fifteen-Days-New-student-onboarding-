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

export type DocumentCategory = 'GOV_ID' | 'TRANSCRIPT' | 'FEE_RECEIPT';

export interface OnboardingTask {
  id: string;
  milestoneId: string;
  title: string;
  description: string;
  type: TaskType;
  isMandatory: boolean;
  status: TaskStatus;
  dueDay: number;
  rejectionReason?: string;
  metadata?: {
    videoUrl?: string;
    externalUrl?: string;
    acceptedMimeTypes?: string[];
    maxFileSizeMb?: number;
    documentCategory?: DocumentCategory;
    uploadedFileUrl?: string;
    uploadedAt?: string;
  };
}

export interface OnboardingMilestone {
  id: string;
  phaseNumber: 1 | 2 | 3 | 4;
  title: string;
  dayRange: [number, number];
  isUnlocked: boolean;
  tasks: OnboardingTask[];
}

export interface AdvisorContact {
  name: string;
  email: string;
  bookingUrl: string;
}

export interface OnboardingProgressData {
  studentId: string;
  enrollmentDate: string;
  currentDay: number;
  daysRemaining: number;
  completionPercentage: number;
  isGracePeriodExpired: boolean;
  advisorContact: AdvisorContact;
  milestones: OnboardingMilestone[];
}

export interface CompleteTaskRequest {
  status: 'COMPLETED' | 'IN_PROGRESS';
  submissionData: Record<string, unknown>;
}

export interface CompleteTaskResponse {
  taskId: string;
  status: TaskStatus;
  completionPercentage: number;
  onboardingCompleted: boolean;
}

export interface UploadDocumentResponse {
  taskId: string;
  status: 'UNDER_REVIEW';
  fileUrl: string;
  uploadedAt: string;
}

export type ApiErrorCode =
  | 'INVALID_FILE_TYPE'
  | 'FILE_TOO_LARGE'
  | 'TOKEN_EXPIRED'
  | 'MILESTONE_LOCKED'
  | 'VALIDATION_FAILED'
  | 'NETWORK_ERROR';

export interface ApiError {
  status: number;
  code: ApiErrorCode;
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface StudentUser {
  id: string;
  name: string;
  email: string;
  role: 'STUDENT' | 'ADMIN';
  onboardingCompleted: boolean;
}

export interface AdminDocumentItem {
  id: string;
  studentTaskId: string;
  studentId: string;
  documentCategory: DocumentCategory;
  originalFilename: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  fileSizeBytes: number;
  reviewStatus: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  hasFileBytes: boolean;
  downloadUrl: string;
}

export interface ReviewDocumentResponse {
  documentId: string;
  taskId: string;
  reviewStatus: 'APPROVED' | 'REJECTED';
  taskStatus: TaskStatus;
  completionPercentage: number;
  onboardingCompleted: boolean;
}

