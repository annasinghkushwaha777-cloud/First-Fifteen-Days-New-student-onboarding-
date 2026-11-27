import { ArrowRight, PartyPopper } from 'lucide-react';

interface CompletionModalProps {
  isOpen: boolean;
  onProceed: () => void;
}

export function CompletionModal({ isOpen, onProceed }: CompletionModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="completion-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <PartyPopper className="h-8 w-8" />
        </div>

        <h2
          id="completion-modal-title"
          className="mt-5 text-2xl font-bold text-slate-900"
        >
          Onboarding Complete!
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          You have completed 100% of your mandatory First Fifteen Days setup.
          Your full student portal and course workspace are now unlocked.
        </p>

        <button
          type="button"
          onClick={onProceed}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <span>Go to Dashboard</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
