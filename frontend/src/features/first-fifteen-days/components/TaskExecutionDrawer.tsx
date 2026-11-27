import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  PlayCircle,
  RefreshCw,
  X,
} from 'lucide-react';
import { useOnboardingStore } from '../store/useOnboardingStore';
import type { ApiError, OnboardingTask } from '../types/onboarding.types';
import { DocumentUploader } from './DocumentUploader';

interface TaskExecutionDrawerProps {
  studentId: string;
  task: OnboardingTask | null;
  isOpen: boolean;
  isSubmitting: boolean;
  submitError: ApiError | null;
  onClose: () => void;
  onSubmit: (submissionData: Record<string, unknown>) => Promise<void>;
}

export function TaskExecutionDrawer({
  studentId,
  task,
  isOpen,
  isSubmitting,
  submitError,
  onClose,
  onSubmit,
}: TaskExecutionDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const { getDraft, saveDraft } = useOnboardingStore();

  // Form / Policy state
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [acknowledgedPolicy, setAcknowledgedPolicy] = useState(false);

  // Video / External state
  const [videoWatched, setVideoWatched] = useState(false);
  const [externalVisited, setExternalVisited] = useState(false);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [localError, setLocalError] = useState<string | null>(null);

  // Load persisted draft when task opens
  useEffect(() => {
    if (!isOpen || !task) return;
    setLocalError(null);
    const draft = getDraft(studentId, task.id);
    setPhone((draft?.phone as string) ?? '+91 98765 43210');
    setAddress((draft?.address as string) ?? '');
    setGuardianName((draft?.guardianName as string) ?? '');
    setAcknowledgedPolicy(Boolean(draft?.acknowledgedPolicy));
    setVideoWatched(Boolean(draft?.videoWatched));
    setExternalVisited(Boolean(draft?.externalVisited));
    setQuizAnswers((draft?.quizAnswers as Record<string, string>) ?? {});
  }, [isOpen, task, studentId, getDraft]);

  // Escape key & focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus first interactive element
    requestAnimationFrame(() => {
      drawerRef.current?.focus();
    });

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen || !task) return null;

  const persistDraft = (patch: Record<string, unknown>) => {
    saveDraft(studentId, task.id, {
      phone,
      address,
      guardianName,
      acknowledgedPolicy,
      videoWatched,
      externalVisited,
      quizAnswers,
      ...patch,
    });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (task.id === 'task_101') {
      if (!phone.trim() || !address.trim() || !guardianName.trim()) {
        setLocalError('Please fill in all required contact fields.');
        return;
      }
      await onSubmit({
        phone,
        address,
        guardianName,
        timestamp: new Date().toISOString(),
      });
    } else {
      if (!acknowledgedPolicy) {
        setLocalError('Please check the policy acknowledgement box.');
        return;
      }
      await onSubmit({
        acknowledgedPolicy: true,
        timestamp: new Date().toISOString(),
      });
    }
  };

  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (
      quizAnswers.q1 !== '15' ||
      quizAnswers.q2 !== 'advisor' ||
      quizAnswers.q3 !== 'lms'
    ) {
      setLocalError(
        'One or more answers are incorrect. Please review your selections and try again.'
      );
      return;
    }
    await onSubmit({
      quizScore: 100,
      quizAnswers,
      timestamp: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        className="flex h-[100vh] w-full flex-col bg-white shadow-2xl outline-none md:w-[480px] lg:w-[540px]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              {task.type.replace('_', ' ')} • Due Day {task.dueDay}
            </span>
            <h2
              id="drawer-title"
              className="mt-1.5 text-lg font-bold text-slate-900"
            >
              {task.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task drawer"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <p className="text-sm leading-relaxed text-slate-600">
            {task.description}
          </p>

          {task.status === 'REJECTED' && task.rejectionReason && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800"
            >
              <strong className="font-semibold">Previous Submission Rejected:</strong>{' '}
              {task.rejectionReason}
            </div>
          )}

          {task.status === 'COMPLETED' && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>This task has been completed. You may review or update it below.</span>
            </div>
          )}

          <div className="mt-6">
            {task.type === 'DOCUMENT_UPLOAD' && (
              <DocumentUploader
                studentId={studentId}
                taskId={task.id}
                acceptedMimeTypes={task.metadata?.acceptedMimeTypes}
                maxFileSizeMb={task.metadata?.maxFileSizeMb}
                defaultCategory={task.metadata?.documentCategory ?? 'TRANSCRIPT'}
                existingFileUrl={task.metadata?.uploadedFileUrl}
                onSuccess={onClose}
              />
            )}

            {task.type === 'FORM' && task.id === 'task_101' && (
              <form onSubmit={handleSubmitForm} className="space-y-4">
                <div>
                  <label
                    htmlFor="phone"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Mobile Phone Number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      persistDraft({ phone: e.target.value });
                    }}
                    placeholder="+91 98765 43210"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="address"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Permanent Address
                  </label>
                  <textarea
                    id="address"
                    rows={3}
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      persistDraft({ address: e.target.value });
                    }}
                    placeholder="Enter street, city, state, and postal code"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="guardian"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Emergency Guardian Contact Name
                  </label>
                  <input
                    id="guardian"
                    type="text"
                    value={guardianName}
                    onChange={(e) => {
                      setGuardianName(e.target.value);
                      persistDraft({ guardianName: e.target.value });
                    }}
                    placeholder="Full name of parent or guardian"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-slate-300"
                >
                  {isSubmitting ? 'Saving...' : 'Save & Complete Task'}
                </button>
              </form>
            )}

            {task.type === 'FORM' && task.id !== 'task_101' && (
              <form onSubmit={handleSubmitForm} className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  <p className="font-semibold text-slate-900">
                    University Academic Integrity & Honor Code Summary
                  </p>
                  <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-600">
                    <li>
                      All submitted coursework, exams, and lab reports must be
                      your own original work.
                    </li>
                    <li>
                      Proper citation is mandatory for all external references
                      and AI-assisted research tools.
                    </li>
                    <li>
                      Respect campus community standards and digital resource
                      acceptable-use policies.
                    </li>
                  </ul>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-sm text-slate-800 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={acknowledgedPolicy}
                    onChange={(e) => {
                      setAcknowledgedPolicy(e.target.checked);
                      persistDraft({ acknowledgedPolicy: e.target.checked });
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    I have read and agree to abide by the University Academic
                    Integrity & Code of Conduct Policy.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-slate-300"
                >
                  {isSubmitting ? 'Submitting...' : 'Sign & Complete Policy'}
                </button>
              </form>
            )}

            {task.type === 'VIDEO_ACK' && (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
                  {task.metadata?.videoUrl ? (
                    <video
                      controls
                      onEnded={() => {
                        setVideoWatched(true);
                        persistDraft({ videoWatched: true });
                      }}
                      className="aspect-video w-full"
                      src={task.metadata.videoUrl}
                    />
                  ) : (
                    <div className="flex aspect-video flex-col items-center justify-center text-slate-300">
                      <PlayCircle className="h-12 w-12" />
                      <p className="mt-2 text-sm">Campus Orientation Video</p>
                    </div>
                  )}
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-sm text-slate-800 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={videoWatched}
                    onChange={(e) => {
                      setVideoWatched(e.target.checked);
                      persistDraft({ videoWatched: e.target.checked });
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    I confirm I have watched the complete Campus Orientation &
                    Safety Briefing.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!videoWatched || isSubmitting}
                  onClick={() =>
                    onSubmit({
                      videoAcknowledged: true,
                      timestamp: new Date().toISOString(),
                    })
                  }
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {isSubmitting ? 'Confirming...' : 'Mark Briefing Complete'}
                </button>
              </div>
            )}

            {task.type === 'EXTERNAL_LINK' && (
              <div className="space-y-4">
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
                  <p className="text-sm font-semibold text-slate-900">
                    Activate Digital Credentials
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Open the university SSO portal in a new tab to set your
                    password and verify LMS access, then return here to confirm.
                  </p>
                  <a
                    href={task.metadata?.externalUrl ?? '#'}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => {
                      setExternalVisited(true);
                      persistDraft({ externalVisited: true });
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 shadow-sm ring-1 ring-blue-200 transition hover:bg-blue-50"
                  >
                    <span>Open LMS Activation Portal</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-sm text-slate-800 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={externalVisited}
                    onChange={(e) => {
                      setExternalVisited(e.target.checked);
                      persistDraft({ externalVisited: e.target.checked });
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    I have activated my university email and verified I can log
                    into the LMS.
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!externalVisited || isSubmitting}
                  onClick={() =>
                    onSubmit({
                      lmsActivated: true,
                      timestamp: new Date().toISOString(),
                    })
                  }
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {isSubmitting ? 'Saving...' : 'Confirm Activation'}
                </button>
              </div>
            )}

            {task.type === 'QUIZ' && (
              <form onSubmit={handleQuizSubmit} className="space-y-4">
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">
                    1. How many days is the mandatory new student onboarding
                    window?
                  </p>
                  {['7', '15', '30'].map((opt) => (
                    <label
                      key={opt}
                      className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                    >
                      <input
                        type="radio"
                        name="q1"
                        value={opt}
                        checked={quizAnswers.q1 === opt}
                        onChange={() => {
                          const next = { ...quizAnswers, q1: opt };
                          setQuizAnswers(next);
                          persistDraft({ quizAnswers: next });
                        }}
                      />
                      <span>{opt} days</span>
                    </label>
                  ))}
                </div>

                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">
                    2. Who should you contact if a mandatory task is overdue or
                    blocked?
                  </p>
                  {[
                    { val: 'advisor', label: 'My assigned Academic Advisor' },
                    { val: 'cafeteria', label: 'Campus Dining Services' },
                  ].map((opt) => (
                    <label
                      key={opt.val}
                      className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                    >
                      <input
                        type="radio"
                        name="q2"
                        value={opt.val}
                        checked={quizAnswers.q2 === opt.val}
                        onChange={() => {
                          const next = { ...quizAnswers, q2: opt.val };
                          setQuizAnswers(next);
                          persistDraft({ quizAnswers: next });
                        }}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>

                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">
                    3. Where do you access course materials after activation?
                  </p>
                  {[
                    { val: 'lms', label: 'University LMS Workspace' },
                    { val: 'fax', label: 'Campus Fax Machine' },
                  ].map((opt) => (
                    <label
                      key={opt.val}
                      className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                    >
                      <input
                        type="radio"
                        name="q3"
                        value={opt.val}
                        checked={quizAnswers.q3 === opt.val}
                        onChange={() => {
                          const next = { ...quizAnswers, q3: opt.val };
                          setQuizAnswers(next);
                          persistDraft({ quizAnswers: next });
                        }}
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-slate-300"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Readiness Quiz'}
                </button>
              </form>
            )}

            {(localError || submitError) && (
              <div
                role="alert"
                className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>
                    {localError ??
                      submitError?.message ??
                      'Something went wrong. Please retry.'}
                  </span>
                </div>
                {submitError && (
                  <button
                    type="button"
                    onClick={() =>
                      onSubmit({
                        retriedAt: new Date().toISOString(),
                      })
                    }
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
