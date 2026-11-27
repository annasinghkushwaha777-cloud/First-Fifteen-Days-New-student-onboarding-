import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  calculateCompletionPercentage,
  onboardingApi,
} from '../services/onboardingApi';
import { useOnboardingStore } from '../store/useOnboardingStore';
import type {
  ApiError,
  CompleteTaskRequest,
  OnboardingProgressData,
} from '../types/onboarding.types';
import { ONBOARDING_QUERY_KEY } from './useOnboardingProgress';

interface CompleteTaskVariables {
  taskId: string;
  payload: CompleteTaskRequest;
}

export function useCompleteTask(studentId: string) {
  const queryClient = useQueryClient();
  const clearDraft = useOnboardingStore((s) => s.clearDraft);
  const setCompletionModalOpen = useOnboardingStore(
    (s) => s.setCompletionModalOpen
  );

  return useMutation({
    mutationFn: ({ taskId, payload }: CompleteTaskVariables) =>
      onboardingApi.completeTask(studentId, taskId, payload),

    onMutate: async ({ taskId, payload }) => {
      const queryKey = ONBOARDING_QUERY_KEY(studentId);
      await queryClient.cancelQueries({ queryKey });

      const previousData =
        queryClient.getQueryData<OnboardingProgressData>(queryKey);

      if (previousData) {
        const updatedMilestones = previousData.milestones.map((m) => ({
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
        }));

        const nextCompletion = calculateCompletionPercentage(updatedMilestones);

        queryClient.setQueryData<OnboardingProgressData>(queryKey, {
          ...previousData,
          milestones: updatedMilestones,
          completionPercentage: nextCompletion,
        });
      }

      return { previousData };
    },

    onError: (_error: ApiError, _vars, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(
          ONBOARDING_QUERY_KEY(studentId),
          context.previousData
        );
      }
    },

    onSuccess: (data, { taskId }) => {
      clearDraft(studentId, taskId);
      if (data.onboardingCompleted) {
        setCompletionModalOpen(true);
      }
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ONBOARDING_QUERY_KEY(studentId),
      });
    },
  });
}
