import type {
  AdminDocumentItem,
  ApiError,
  CompleteTaskRequest,
  CompleteTaskResponse,
  DocumentCategory,
  OnboardingMilestone,
  OnboardingProgressData,
  ReviewDocumentResponse,
  UploadDocumentResponse,
} from '../types/onboarding.types';

const API_BASE_URL = '/api/v1';
const USE_REAL_API = import.meta.env.VITE_USE_REAL_API === 'true';

const MOCK_STORAGE_KEY = 'ffd_mock_onboarding_state_v1';
const ADMIN_SESSION_KEY = 'ffd_admin_session_v1';

export interface AdminSession {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: 'ADMIN' | 'ADVISOR';
  };
}

export function getAdminSession(): AdminSession | null {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    return raw ? (JSON.parse(raw) as AdminSession) : null;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  localStorage.removeItem(ADMIN_SESSION_KEY);
}

function getAdminAuthHeaders(): HeadersInit {
  const session = getAdminSession();
  return {
    Authorization: `Bearer ${session?.token ?? ''}`,
  };
}

function createInitialMockData(studentId: string): OnboardingProgressData {
  return {
    studentId,
    enrollmentDate: '2026-11-15T00:00:00Z',
    currentDay: 4,
    daysRemaining: 11,
    completionPercentage: 25,
    isGracePeriodExpired: false,
    advisorContact: {
      name: 'Prof. Komal Gupta',
      email: 'komal.gupta@university.edu',
      bookingUrl: 'https://portal.university.edu/advisors/k-gupta',
    },
    milestones: [
      {
        id: 'ms_1',
        phaseNumber: 1,
        title: 'Days 1–3: Profile & KYC',
        dayRange: [1, 3],
        isUnlocked: true,
        tasks: [
          {
            id: 'task_101',
            milestoneId: 'ms_1',
            title: 'Verify Personal & Emergency Contact Details',
            description:
              'Confirm your phone number, permanent address, and guardian contact.',
            type: 'FORM',
            isMandatory: true,
            status: 'COMPLETED',
            dueDay: 2,
          },
          {
            id: 'task_102',
            milestoneId: 'ms_1',
            title: 'Upload Government ID & Senior Secondary Transcript',
            description:
              'Upload clear PDF or JPG scans for registrar verification.',
            type: 'DOCUMENT_UPLOAD',
            isMandatory: true,
            status: 'REJECTED',
            dueDay: 3,
            rejectionReason:
              'Uploaded transcript is cropped; please re-upload full page.',
            metadata: {
              acceptedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
              maxFileSizeMb: 5,
              documentCategory: 'TRANSCRIPT',
            },
          },
        ],
      },
      {
        id: 'ms_2',
        phaseNumber: 2,
        title: 'Days 4–7: Orientation & Policies',
        dayRange: [4, 7],
        isUnlocked: true,
        tasks: [
          {
            id: 'task_201',
            milestoneId: 'ms_2',
            title: 'Watch Campus Orientation & Safety Briefing',
            description:
              'Complete the 4-minute welcome briefing covering campus facilities and emergency protocols.',
            type: 'VIDEO_ACK',
            isMandatory: true,
            status: 'PENDING',
            dueDay: 5,
            metadata: {
              videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
            },
          },
          {
            id: 'task_202',
            milestoneId: 'ms_2',
            title: 'Acknowledge Academic Integrity & Honor Code',
            description:
              'Review and sign the university academic integrity, anti-plagiarism, and conduct policies.',
            type: 'FORM',
            isMandatory: true,
            status: 'PENDING',
            dueDay: 6,
          },
        ],
      },
      {
        id: 'ms_3',
        phaseNumber: 3,
        title: 'Days 8–12: Courses & Digital Tools',
        dayRange: [8, 12],
        isUnlocked: true,
        tasks: [
          {
            id: 'task_301',
            milestoneId: 'ms_3',
            title: 'Activate University Email & LMS Workspace',
            description:
              'Set up your @university.edu SSO credentials and verify access to the Learning Management System.',
            type: 'EXTERNAL_LINK',
            isMandatory: true,
            status: 'PENDING',
            dueDay: 9,
            metadata: {
              externalUrl: 'https://lms.university.edu/activate',
            },
          },
          {
            id: 'task_302',
            milestoneId: 'ms_3',
            title: 'Upload Tuition Fee Payment Receipt',
            description:
              'Attach your semester tuition confirmation receipt for finance clearance.',
            type: 'DOCUMENT_UPLOAD',
            isMandatory: false,
            status: 'PENDING',
            dueDay: 11,
            metadata: {
              acceptedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
              maxFileSizeMb: 5,
              documentCategory: 'FEE_RECEIPT',
            },
          },
        ],
      },
      {
        id: 'ms_4',
        phaseNumber: 4,
        title: 'Days 13–15: Readiness & Portal Unlock',
        dayRange: [13, 15],
        isUnlocked: false,
        tasks: [
          {
            id: 'task_401',
            milestoneId: 'ms_4',
            title: 'Complete First Fifteen Days Readiness Quiz',
            description:
              'Pass the 3-question check on academic policies, advising support, and LMS deadlines.',
            type: 'QUIZ',
            isMandatory: true,
            status: 'LOCKED',
            dueDay: 15,
          },
        ],
      },
    ],
  };
}

export function calculateCompletionPercentage(
  milestones: OnboardingMilestone[]
): number {
  const mandatoryTasks = milestones.flatMap((m) =>
    m.tasks.filter((t) => t.isMandatory)
  );
  if (mandatoryTasks.length === 0) return 100;
  const completedCount = mandatoryTasks.filter(
    (t) => t.status === 'COMPLETED' || t.status === 'UNDER_REVIEW'
  ).length;
  return Math.round((completedCount / mandatoryTasks.length) * 100);
}

function syncPhaseUnlockState(
  milestones: OnboardingMilestone[]
): OnboardingMilestone[] {
  const earlierMandatoryDone = milestones
    .filter((m) => m.phaseNumber < 4)
    .every((m) =>
      m.tasks
        .filter((t) => t.isMandatory)
        .every((t) => t.status === 'COMPLETED' || t.status === 'UNDER_REVIEW')
    );

  return milestones.map((m) => {
    if (m.phaseNumber !== 4) return m;
    return {
      ...m,
      isUnlocked: earlierMandatoryDone,
      tasks: m.tasks.map((t) => ({
        ...t,
        status:
          earlierMandatoryDone && t.status === 'LOCKED'
            ? 'PENDING'
            : !earlierMandatoryDone && t.status === 'PENDING'
              ? 'LOCKED'
              : t.status,
      })),
    };
  });
}

function loadMockState(studentId: string): OnboardingProgressData {
  try {
    const raw = localStorage.getItem(MOCK_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as OnboardingProgressData;
      if (parsed.studentId === studentId) return parsed;
    }
  } catch {
    // Fallback to fresh mock
  }
  const fresh = createInitialMockData(studentId);
  saveMockState(fresh);
  return fresh;
}

function saveMockState(data: OnboardingProgressData): void {
  try {
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export function setMockDayScenario(
  studentId: string,
  day: number
): OnboardingProgressData {
  const current = loadMockState(studentId);
  const daysRemaining = Math.max(0, 15 - day);
  const updated: OnboardingProgressData = {
    ...current,
    currentDay: day,
    daysRemaining,
    isGracePeriodExpired: day > 15 && current.completionPercentage < 100,
  };
  saveMockState(updated);
  return updated;
}

export function resetMockOnboarding(studentId: string): OnboardingProgressData {
  const fresh = createInitialMockData(studentId);
  saveMockState(fresh);
  return fresh;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('auth_token') ?? 'demo-jwt-token';
  return {
    Authorization: `Bearer ${token}`,
  };
}

export const onboardingApi = {
  async getOnboardingProgress(
    studentId: string
  ): Promise<OnboardingProgressData> {
    if (USE_REAL_API) {
      const res = await fetch(`${API_BASE_URL}/students/${studentId}/onboarding`, {
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json',
        },
      });
      if (!res.ok) {
        const err = (await res.json()) as ApiError;
        throw err;
      }
      return (await res.json()) as OnboardingProgressData;
    }

    await delay(250);
    return loadMockState(studentId);
  },

  async completeTask(
    studentId: string,
    taskId: string,
    payload: CompleteTaskRequest
  ): Promise<CompleteTaskResponse> {
    if (USE_REAL_API) {
      const res = await fetch(
        `${API_BASE_URL}/students/${studentId}/onboarding/tasks/${taskId}`,
        {
          method: 'PATCH',
          headers: {
            ...getAuthHeaders(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const err = (await res.json()) as ApiError;
        throw err;
      }
      return (await res.json()) as CompleteTaskResponse;
    }

    await delay(350);
    const current = loadMockState(studentId);
    const targetMilestone = current.milestones.find((m) =>
      m.tasks.some((t) => t.id === taskId)
    );

    if (targetMilestone && !targetMilestone.isUnlocked) {
      const err: ApiError = {
        status: 403,
        code: 'MILESTONE_LOCKED',
        message: 'Complete earlier mandatory phases before submitting this task.',
      };
      throw err;
    }

    const updatedMilestones = syncPhaseUnlockState(
      current.milestones.map((m) => ({
        ...m,
        tasks: m.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: payload.status,
                rejectionReason: undefined,
              }
            : t
        ),
      }))
    );

    const completionPercentage = calculateCompletionPercentage(updatedMilestones);
    const onboardingCompleted = completionPercentage === 100;

    const updatedState: OnboardingProgressData = {
      ...current,
      milestones: updatedMilestones,
      completionPercentage,
      isGracePeriodExpired:
        current.currentDay > 15 && !onboardingCompleted,
    };
    saveMockState(updatedState);

    return {
      taskId,
      status: payload.status,
      completionPercentage,
      onboardingCompleted,
    };
  },

  async uploadDocument(
    studentId: string,
    taskId: string,
    file: File,
    documentCategory: DocumentCategory,
    onProgress?: (percent: number) => void
  ): Promise<UploadDocumentResponse> {
    if (USE_REAL_API) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('documentCategory', documentCategory);

      const res = await fetch(
        `${API_BASE_URL}/students/${studentId}/onboarding/tasks/${taskId}/document`,
        {
          method: 'POST',
          headers: getAuthHeaders(),
          body: formData,
        }
      );
      if (!res.ok) {
        const err = (await res.json()) as ApiError;
        throw err;
      }
      return (await res.json()) as UploadDocumentResponse;
    }

    // Simulate upload progress
    for (const pct of [25, 60, 90, 100]) {
      onProgress?.(pct);
      await delay(140);
    }

    const uploadedAt = new Date().toISOString();
    const fileUrl = `https://cdn.university.edu/docs/${studentId.toLowerCase()}/${encodeURIComponent(file.name)}`;

    const current = loadMockState(studentId);
    const updatedMilestones = syncPhaseUnlockState(
      current.milestones.map((m) => ({
        ...m,
        tasks: m.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'UNDER_REVIEW',
                rejectionReason: undefined,
                metadata: {
                  ...t.metadata,
                  uploadedFileUrl: fileUrl,
                  uploadedAt,
                },
              }
            : t
        ),
      }))
    );

    const completionPercentage = calculateCompletionPercentage(updatedMilestones);
    const updatedState: OnboardingProgressData = {
      ...current,
      milestones: updatedMilestones,
      completionPercentage,
    };
    saveMockState(updatedState);

    return {
      taskId,
      status: 'UNDER_REVIEW',
      fileUrl,
      uploadedAt,
    };
  },

  async loginAdmin(email: string, password: string): Promise<AdminSession> {
    if (USE_REAL_API) {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = (await res.json()) as ApiError;
        throw err;
      }
      const data = (await res.json()) as AdminSession;
      if (data.user.role !== 'ADMIN' && data.user.role !== 'ADVISOR') {
        throw {
          status: 403,
          code: 'FORBIDDEN',
          message: 'Only Admin or Advisor accounts can access the review portal.',
        } as unknown as ApiError;
      }
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(data));
      return data;
    }

    await delay(150);
    const normalized = email.trim().toLowerCase();
    if (
      normalized === 'admin@university.edu' &&
      password === 'Admin@2026!'
    ) {
      const session: AdminSession = {
        token: 'demo-admin-token',
        user: {
          id: 'ADM-001',
          name: 'Registrar Admin',
          email: 'admin@university.edu',
          role: 'ADMIN',
        },
      };
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
      return session;
    }
    if (
      normalized === 'komal.gupta@university.edu' &&
      password === 'Advisor@2026!'
    ) {
      const session: AdminSession = {
        token: 'demo-advisor-token',
        user: {
          id: 'ADV-001',
          name: 'Prof. Komal Gupta',
          email: 'komal.gupta@university.edu',
          role: 'ADVISOR',
        },
      };
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
      return session;
    }
    throw {
      status: 401,
      code: 'TOKEN_EXPIRED',
      message: 'Invalid email or password.',
    } as ApiError;
  },

  async listReviewDocuments(): Promise<AdminDocumentItem[]> {
    if (USE_REAL_API) {
      const res = await fetch(`${API_BASE_URL}/admin/onboarding/documents`, {
        headers: getAdminAuthHeaders(),
      });
      if (!res.ok) {
        const err = (await res.json()) as ApiError;
        throw err;
      }
      const data = (await res.json()) as { documents: AdminDocumentItem[] };
      return data.documents;
    }

    await delay(150);
    const current = loadMockState('STU-2026-0055');
    return current.milestones
      .flatMap((m) => m.tasks)
      .filter((t) => t.type === 'DOCUMENT_UPLOAD')
      .map((t) => ({
        id: `doc_${t.id}`,
        studentTaskId: t.id,
        studentId: current.studentId,
        documentCategory: t.metadata?.documentCategory ?? 'TRANSCRIPT',
        originalFilename:
          t.metadata?.uploadedFileUrl?.split('/').pop() ?? 'uploaded_document',
        mimeType: 'application/pdf' as const,
        fileSizeBytes: 245120,
        reviewStatus:
          t.status === 'COMPLETED'
            ? ('APPROVED' as const)
            : t.status === 'REJECTED'
              ? ('REJECTED' as const)
              : ('UNDER_REVIEW' as const),
        rejectionReason: t.rejectionReason ?? null,
        reviewedBy: null,
        reviewedAt: null,
        createdAt: t.metadata?.uploadedAt ?? current.enrollmentDate,
        hasFileBytes: Boolean(t.metadata?.uploadedFileUrl),
        downloadUrl: t.metadata?.uploadedFileUrl ?? '',
      }));
  },

  async reviewDocument(
    documentId: string,
    decision: 'APPROVED' | 'REJECTED',
    rejectionReason?: string
  ): Promise<ReviewDocumentResponse> {
    if (USE_REAL_API) {
      const res = await fetch(
        `${API_BASE_URL}/admin/onboarding/documents/${documentId}/review`,
        {
          method: 'PATCH',
          headers: {
            ...getAdminAuthHeaders(),
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ decision, rejectionReason }),
        }
      );
      if (!res.ok) {
        const err = (await res.json()) as ApiError;
        throw err;
      }
      return (await res.json()) as ReviewDocumentResponse;
    }

    await delay(200);
    const taskId = documentId.replace(/^doc_/, '');
    const current = loadMockState('STU-2026-0055');
    const nextStatus = decision === 'APPROVED' ? 'COMPLETED' : 'REJECTED';
    const updatedMilestones = syncPhaseUnlockState(
      current.milestones.map((m) => ({
        ...m,
        tasks: m.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: nextStatus,
                rejectionReason:
                  decision === 'REJECTED' ? rejectionReason : undefined,
              }
            : t
        ),
      }))
    );
    const completionPercentage = calculateCompletionPercentage(updatedMilestones);
    saveMockState({
      ...current,
      milestones: updatedMilestones,
      completionPercentage,
    });
    return {
      documentId,
      taskId,
      reviewStatus: decision,
      taskStatus: nextStatus,
      completionPercentage,
      onboardingCompleted: completionPercentage === 100,
    };
  },

  async fetchDocumentBlobUrl(downloadUrl: string): Promise<string> {
    const res = await fetch(downloadUrl, {
      headers: getAdminAuthHeaders(),
    });
    if (!res.ok) {
      const err = (await res.json()) as ApiError;
      throw err;
    }
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },
};
