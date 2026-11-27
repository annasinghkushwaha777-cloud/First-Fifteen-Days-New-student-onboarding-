import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  GraduationCap,
  HelpCircle,
  RotateCcw,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { CompletionModal } from '../components/CompletionModal';
import { MilestoneStepper } from '../components/MilestoneStepper';
import { ProgressHeader } from '../components/ProgressHeader';
import { TaskCard } from '../components/TaskCard';
import { TaskExecutionDrawer } from '../components/TaskExecutionDrawer';
import { useCompleteTask } from '../hooks/useCompleteTask';
import {
  ONBOARDING_QUERY_KEY,
  useOnboardingProgress,
} from '../hooks/useOnboardingProgress';
import {
  resetMockOnboarding,
  setMockDayScenario,
} from '../services/onboardingApi';
import { useOnboardingStore } from '../store/useOnboardingStore';
import type { ApiError } from '../types/onboarding.types';

interface OnboardingPageProps {
  studentId: string;
  studentName: string;
  onOnboardingComplete?: () => void;
}

export function OnboardingPage({
  studentId,
  studentName,
  onOnboardingComplete,
}: OnboardingPageProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useOnboardingProgress(studentId);
  const completeTask = useCompleteTask(studentId);

  const {
    activeMilestoneId,
    selectedTaskId,
    isCompletionModalOpen,
    setActiveMilestoneId,
    setSelectedTaskId,
    setCompletionModalOpen,
  } = useOnboardingStore();

  useEffect(() => {
    if (data && !activeMilestoneId && data.milestones.length > 0) {
      setActiveMilestoneId(data.milestones[0].id);
    }
  }, [data, activeMilestoneId, setActiveMilestoneId]);

  const activeMilestone =
    data?.milestones.find((m) => m.id === activeMilestoneId) ??
    data?.milestones[0] ??
    null;

  const selectedTask =
    data?.milestones
      .flatMap((m) => m.tasks)
      .find((t) => t.id === selectedTaskId) ?? null;

  const handleDayScenario = (day: number) => {
    const updated = setMockDayScenario(studentId, day);
    queryClient.setQueryData(ONBOARDING_QUERY_KEY(studentId), updated);
  };

  const handleResetDemo = () => {
    const fresh = resetMockOnboarding(studentId);
    queryClient.setQueryData(ONBOARDING_QUERY_KEY(studentId), fresh);
    setActiveMilestoneId('ms_1');
    setSelectedTaskId(null);
    setCompletionModalOpen(false);
  };

  const handleProceedToDashboard = () => {
    setCompletionModalOpen(false);
    onOnboardingComplete?.();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-sm font-bold text-slate-900">
                University Portal
              </span>
              <span className="hidden text-xs text-slate-500 sm:block">
                Student Onboarding Workspace
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/admin/review"
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Advisor Review</span>
            </Link>
            {data && (
              <a
                href={data.advisorContact.bookingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <HelpCircle className="h-4 w-4 text-blue-600" />
                <span>Need Help?</span>
              </a>
            )}
            <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700">
              <UserCircle2 className="h-4 w-4 text-slate-500" />
              <span className="hidden sm:inline">{studentName}</span>
              <span className="text-slate-400">({studentId})</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1120px] space-y-6 px-4 py-6 sm:px-6">
        {isLoading && (
          <div className="space-y-6" aria-busy="true" aria-label="Loading onboarding">
            <div className="h-36 animate-pulse rounded-2xl bg-slate-200" />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-xl bg-slate-200"
                />
              ))}
            </div>
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-28 animate-pulse rounded-xl bg-slate-200"
                />
              ))}
            </div>
          </div>
        )}

        {isError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm"
          >
            <p className="text-base font-semibold text-red-700">
              Unable to load onboarding progress.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {data && (
          <>
            <ProgressHeader
              currentDay={data.currentDay}
              daysRemaining={data.daysRemaining}
              completionPercentage={data.completionPercentage}
              isGracePeriodExpired={data.isGracePeriodExpired}
              advisorContact={data.advisorContact}
            />

            <MilestoneStepper
              milestones={data.milestones}
              activeMilestoneId={activeMilestone?.id ?? ''}
              onSelectMilestone={setActiveMilestoneId}
            />

            {activeMilestone && (
              <section
                role="tabpanel"
                aria-label={activeMilestone.title}
                className="space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-slate-900">
                    Phase {activeMilestone.phaseNumber}:{' '}
                    {activeMilestone.title.replace(/^Days\s+\d+–\d+:\s*/i, '')}
                  </h2>
                  <span className="text-xs font-medium text-slate-500">
                    Days {activeMilestone.dayRange[0]}–
                    {activeMilestone.dayRange[1]}
                  </span>
                </div>

                {!activeMilestone.isUnlocked && (
                  <div className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-700">
                    Complete all mandatory tasks in Phases 1–3 to unlock this
                    final readiness check.
                  </div>
                )}

                <div className="space-y-3">
                  {activeMilestone.tasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      currentDay={data.currentDay}
                      onOpenTask={(t) => setSelectedTaskId(t.id)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Demo Day Simulator Bar */}
            <aside className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-white/70 px-4 py-3 text-xs text-slate-600">
              <span className="font-medium">
                Preview Timeline State (Mock Mode):
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDayScenario(4)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    data.currentDay === 4
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Day 4 (Normal)
                </button>
                <button
                  type="button"
                  onClick={() => handleDayScenario(13)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    data.currentDay === 13
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Day 13 (Warning)
                </button>
                <button
                  type="button"
                  onClick={() => handleDayScenario(16)}
                  className={`rounded-md px-2.5 py-1 font-semibold transition ${
                    data.currentDay === 16
                      ? 'bg-red-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  Day 16 (Expired)
                </button>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Tasks
                </button>
              </div>
            </aside>
          </>
        )}
      </main>

      <TaskExecutionDrawer
        studentId={studentId}
        task={selectedTask}
        isOpen={Boolean(selectedTask)}
        isSubmitting={completeTask.isPending}
        submitError={(completeTask.error as ApiError | null) ?? null}
        onClose={() => setSelectedTaskId(null)}
        onSubmit={async (submissionData) => {
          if (!selectedTask) return;
          await completeTask.mutateAsync({
            taskId: selectedTask.id,
            payload: {
              status: 'COMPLETED',
              submissionData,
            },
          });
          setSelectedTaskId(null);
        }}
      />

      <CompletionModal
        isOpen={isCompletionModalOpen}
        onProceed={handleProceedToDashboard}
      />
    </div>
  );
}
