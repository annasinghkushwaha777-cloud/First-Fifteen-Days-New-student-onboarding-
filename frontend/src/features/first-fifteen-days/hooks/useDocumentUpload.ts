import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { onboardingApi } from '../services/onboardingApi';
import { useOnboardingStore } from '../store/useOnboardingStore';
import type { ApiError, DocumentCategory } from '../types/onboarding.types';
import { ONBOARDING_QUERY_KEY } from './useOnboardingProgress';

interface UploadDocumentVariables {
  taskId: string;
  file: File;
  documentCategory: DocumentCategory;
}

export function useDocumentUpload(studentId: string) {
  const queryClient = useQueryClient();
  const [uploadProgress, setUploadProgress] = useState(0);
  const setCompletionModalOpen = useOnboardingStore(
    (s) => s.setCompletionModalOpen
  );

  const mutation = useMutation({
    mutationFn: ({
      taskId,
      file,
      documentCategory,
    }: UploadDocumentVariables) => {
      setUploadProgress(0);
      return onboardingApi.uploadDocument(
        studentId,
        taskId,
        file,
        documentCategory,
        setUploadProgress
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ONBOARDING_QUERY_KEY(studentId),
      });
      const updated = queryClient.getQueryData<{
        completionPercentage: number;
      }>(ONBOARDING_QUERY_KEY(studentId));
      if (updated && updated.completionPercentage === 100) {
        setCompletionModalOpen(true);
      }
    },
    onError: (_err: ApiError) => {
      setUploadProgress(0);
    },
  });

  return {
    ...mutation,
    uploadProgress,
  };
}
