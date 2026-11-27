import { create } from 'zustand';

interface OnboardingUIState {
  activeMilestoneId: string | null;
  selectedTaskId: string | null;
  isCompletionModalOpen: boolean;
  setActiveMilestoneId: (milestoneId: string) => void;
  setSelectedTaskId: (taskId: string | null) => void;
  setCompletionModalOpen: (isOpen: boolean) => void;
  getDraft: (studentId: string, taskId: string) => Record<string, unknown> | null;
  saveDraft: (studentId: string, taskId: string, data: Record<string, unknown>) => void;
  clearDraft: (studentId: string, taskId: string) => void;
}

const getDraftKey = (studentId: string, taskId: string) =>
  `ffd_draft_${studentId}_${taskId}`;

export const useOnboardingStore = create<OnboardingUIState>((set) => ({
  activeMilestoneId: 'ms_1',
  selectedTaskId: null,
  isCompletionModalOpen: false,

  setActiveMilestoneId: (milestoneId) => set({ activeMilestoneId: milestoneId }),

  setSelectedTaskId: (taskId) => set({ selectedTaskId: taskId }),

  setCompletionModalOpen: (isOpen) => set({ isCompletionModalOpen: isOpen }),

  getDraft: (studentId, taskId) => {
    try {
      const raw = localStorage.getItem(getDraftKey(studentId, taskId));
      if (!raw) return null;
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return null;
    }
  },

  saveDraft: (studentId, taskId, data) => {
    try {
      localStorage.setItem(getDraftKey(studentId, taskId), JSON.stringify(data));
    } catch {
      // Ignore storage quota errors
    }
  },

  clearDraft: (studentId, taskId) => {
    try {
      localStorage.removeItem(getDraftKey(studentId, taskId));
    } catch {
      // Ignore storage errors
    }
  },
}));
