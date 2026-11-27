import { AlertTriangle, Calendar, Clock, ShieldAlert } from 'lucide-react';
import type { AdvisorContact } from '../types/onboarding.types';

interface ProgressHeaderProps {
  currentDay: number;
  daysRemaining: number;
  completionPercentage: number;
  isGracePeriodExpired: boolean;
  advisorContact: AdvisorContact;
}

export function ProgressHeader({
  currentDay,
  daysRemaining,
  completionPercentage,
  isGracePeriodExpired,
  advisorContact,
}: ProgressHeaderProps) {
  const showWarning =
    !isGracePeriodExpired &&
    (daysRemaining <= 3 || currentDay >= 12) &&
    completionPercentage < 100;

  return (
    <>
      {isGracePeriodExpired && (
        <div
          role="alert"
          className="sticky top-0 z-30 w-full bg-red-600 text-white shadow-md"
        >
          <div className="mx-auto flex max-w-[1120px] flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex items-start gap-2.5 sm:items-center">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 sm:mt-0" />
              <p className="text-sm font-medium">
                Your 15-day onboarding window has expired. Complete mandatory
                tasks below to restore full portal access.
              </p>
            </div>
            <a
              href={advisorContact.bookingUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
            >
              Contact Advisor
            </a>
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-wider text-blue-600 uppercase">
              New Student Onboarding
            </p>
            <h1 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
              First Fifteen Days
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                isGracePeriodExpired
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : showWarning
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-blue-200 bg-blue-50 text-blue-800'
              }`}
            >
              <Calendar className="h-4 w-4" />
              <span>Day {Math.min(currentDay, 15)} of 15</span>
              <span className="text-slate-300">|</span>
              <Clock className="h-4 w-4" />
              <span>
                {isGracePeriodExpired
                  ? 'Expired'
                  : `${daysRemaining}d remaining`}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-700">
              Mandatory Setup Progress
            </span>
            <span className="font-bold text-slate-900">
              {completionPercentage}% Complete
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Onboarding completion progress"
            aria-valuenow={completionPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className={`h-full rounded-full transition-all duration-500 ease-out ${
                completionPercentage === 100
                  ? 'bg-emerald-500'
                  : isGracePeriodExpired
                    ? 'bg-red-500'
                    : showWarning
                      ? 'bg-amber-500'
                      : 'bg-blue-600'
              }`}
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>

        {showWarning && (
          <div
            role="status"
            className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-center gap-2.5 text-amber-900">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
              <p className="text-sm font-medium">
                {daysRemaining === 0
                  ? 'Final day to finish mandatory setup before portal restrictions apply.'
                  : `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} left to finish mandatory setup.`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`mailto:${advisorContact.email}?subject=Onboarding%20Support`}
                className="inline-flex items-center justify-center rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
              >
                Email {advisorContact.name}
              </a>
              <a
                href={advisorContact.bookingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-700"
              >
                Contact Advisor
              </a>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
