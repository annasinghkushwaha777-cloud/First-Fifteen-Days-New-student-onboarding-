import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  CircleDot,
  Clock,
  Lock,
} from 'lucide-react';
import type { OnboardingTask, TaskStatus } from '../types/onboarding.types';

interface TaskCardProps {
  task: OnboardingTask;
  currentDay: number;
  onOpenTask: (task: OnboardingTask) => void;
}

interface StatusVisualConfig {
  label: string;
  badgeClass: string;
  Icon: typeof Circle;
  iconClass: string;
  buttonLabel: string;
  buttonClass: string;
}

function getStatusConfig(task: OnboardingTask): StatusVisualConfig {
  const map: Record<TaskStatus, StatusVisualConfig> = {
    LOCKED: {
      label: 'LOCKED',
      badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
      Icon: Lock,
      iconClass: 'text-slate-400',
      buttonLabel: 'Locked',
      buttonClass:
        'cursor-not-allowed bg-slate-100 text-slate-400 border-slate-200',
    },
    PENDING: {
      label: 'PENDING',
      badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
      Icon: Circle,
      iconClass: 'text-blue-500',
      buttonLabel: 'Start Task',
      buttonClass: 'bg-blue-600 text-white hover:bg-blue-700 border-blue-600',
    },
    IN_PROGRESS: {
      label: 'IN PROGRESS',
      badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      Icon: CircleDot,
      iconClass: 'text-indigo-600',
      buttonLabel: 'Resume',
      buttonClass:
        'bg-indigo-600 text-white hover:bg-indigo-700 border-indigo-600',
    },
    UNDER_REVIEW: {
      label: 'UNDER REVIEW',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      Icon: Clock,
      iconClass: 'text-amber-600',
      buttonLabel: 'View Submission',
      buttonClass:
        'bg-white text-amber-800 hover:bg-amber-50 border-amber-300',
    },
    COMPLETED: {
      label: 'COMPLETED',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Icon: CheckCircle2,
      iconClass: 'text-emerald-600',
      buttonLabel: 'Review',
      buttonClass:
        'bg-white text-slate-700 hover:bg-slate-50 border-slate-300',
    },
    REJECTED: {
      label: 'REJECTED',
      badgeClass: 'bg-red-50 text-red-700 border-red-200',
      Icon: AlertTriangle,
      iconClass: 'text-red-600',
      buttonLabel: task.type === 'DOCUMENT_UPLOAD' ? 'Re-upload' : 'Fix Now',
      buttonClass: 'bg-red-600 text-white hover:bg-red-700 border-red-600',
    },
  };

  return map[task.status];
}

export function TaskCard({ task, currentDay, onOpenTask }: TaskCardProps) {
  const config = getStatusConfig(task);
  const { Icon } = config;
  const isLocked = task.status === 'LOCKED';
  const isOverdue =
    task.dueDay < currentDay &&
    task.status !== 'COMPLETED' &&
    task.status !== 'UNDER_REVIEW' &&
    task.status !== 'LOCKED';

  return (
    <article
      className={`rounded-xl border bg-white p-4 transition sm:p-5 ${
        task.status === 'REJECTED'
          ? 'border-red-300 shadow-sm'
          : isLocked
            ? 'border-slate-200 bg-slate-50/70 opacity-80'
            : 'border-slate-200 shadow-sm hover:border-slate-300'
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 shrink-0">
            <Icon className={`h-5 w-5 ${config.iconClass}`} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-slate-900">
                {task.title}
              </h3>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${config.badgeClass}`}
              >
                {config.label}
              </span>
            </div>

            <p className="mt-1 text-sm text-slate-600">{task.description}</p>

            {task.status === 'REJECTED' && task.rejectionReason && (
              <div
                role="alert"
                className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>
                  <strong className="font-semibold">Reviewer Note:</strong>{' '}
                  {task.rejectionReason}
                </span>
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span
                className={`rounded-md px-2 py-0.5 font-medium ${
                  task.isMandatory
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-slate-50 text-slate-500'
                }`}
              >
                {task.isMandatory ? 'Mandatory' : 'Optional'}
              </span>
              <span>•</span>
              <span>Due Day {task.dueDay}</span>
              {isOverdue && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-0.5 font-semibold text-red-700">
                    Overdue (Day {task.dueDay})
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end sm:self-center">
          <button
            type="button"
            disabled={isLocked}
            onClick={() => onOpenTask(task)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-semibold transition ${config.buttonClass}`}
          >
            <span>{config.buttonLabel}</span>
            {!isLocked && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </article>
  );
}
