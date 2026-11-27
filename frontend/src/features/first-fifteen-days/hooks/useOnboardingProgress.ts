import { useQuery } from '@tanstack/react-query';
import { onboardingApi } from '../services/onboardingApi';

export const ONBOARDING_QUERY_KEY = (studentId: string) =>
  ['onboarding-progress', studentId] as const;

export function useOnboardingProgress(studentId: string) {
  return useQuery({
    queryKey: ONBOARDING_QUERY_KEY(studentId),
    queryFn: () => onboardingApi.getOnboardingProgress(studentId),
    staleTime: 60_000,
    enabled: Boolean(studentId),
  });
}
