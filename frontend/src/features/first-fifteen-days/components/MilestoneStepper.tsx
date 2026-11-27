import { CheckCircle2, Lock } from 'lucide-react';
import type { OnboardingMilestone } from '../types/onboarding.types';

interface MilestoneStepperProps {
  milestones: OnboardingMilestone[];
  activeMilestoneId: string;
  onSelectMilestone: (milestoneId: string) => void;
}

export function MilestoneStepper({
  milestones,
  activeMilestoneId,
  onSelectMilestone,
}: MilestoneStepperProps) {
  return (
    <nav aria-label="Onboarding phases" className="w-full">
      <div
        role="tablist"
        aria-label="First Fifteen Days Phases"
        className="flex gap-2.5 overflow-x-auto pb-1 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0"
      >
        {milestones.map((milestone) => {
          const isActive = milestone.id === activeMilestoneId;
          const mandatoryTasks = milestone.tasks.filter((t) => t.isMandatory);
          const completedMandatory = mandatoryTasks.filter(
            (t) => t.status === 'COMPLETED' || t.status === 'UNDER_REVIEW'
          ).length;
          const isPhaseDone =
            mandatoryTasks.length > 0 &&
            completedMandatory === mandatoryTasks.length;

          return (
            <button
              key={milestone.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-current={isActive ? 'step' : undefined}
              onClick={() => onSelectMilestone(milestone.id)}
              className={`group flex min-w-[210px] shrink-0 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition lg:min-w-0 ${
                isActive
                  ? 'border-blue-600 bg-blue-50/70 shadow-sm ring-1 ring-blue-600'
                  : milestone.isUnlocked
                    ? 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    : 'border-slate-200 bg-slate-100/70 text-slate-500 hover:bg-slate-100'
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide">
                  <span
                    className={
                      isActive
                        ? 'text-blue-700'
                        : milestone.isUnlocked
                          ? 'text-slate-500'
                          : 'text-slate-400'
                    }
                  >
                    Phase {milestone.phaseNumber} • Days {milestone.dayRange[0]}–
                    {milestone.dayRange[1]}
                  </span>
                </div>
                <p
                  className={`mt-0.5 truncate text-sm font-semibold ${
                    isActive
                      ? 'text-slate-900'
                      : milestone.isUnlocked
                        ? 'text-slate-800'
                        : 'text-slate-500'
                  }`}
                >
                  {milestone.title.replace(/^Days\s+\d+–\d+:\s*/i, '')}
                </p>
              </div>

              <div className="shrink-0">
                {!milestone.isUnlocked ? (
                  <span
                    title="Locked until prior mandatory phases are completed"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-slate-500"
                  >
                    <Lock className="h-3.5 w-3.5" />
                  </span>
                ) : isPhaseDone ? (
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                ) : (
                  <span
                    className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {completedMandatory}/{mandatoryTasks.length}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
