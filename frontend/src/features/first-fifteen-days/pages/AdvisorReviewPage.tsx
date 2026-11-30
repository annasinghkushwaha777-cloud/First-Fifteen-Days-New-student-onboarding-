import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  clearAdminSession,
  getAdminSession,
  onboardingApi,
  type AdminSession,
} from '../services/onboardingApi';
import type { AdminDocumentItem, ApiError } from '../types/onboarding.types';

export function AdvisorReviewPage() {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<AdminSession | null>(() =>
    getAdminSession()
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [selectedDoc, setSelectedDoc] = useState<AdminDocumentItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    data: documents = [],
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['admin-review-documents', session?.user.id],
    queryFn: () => onboardingApi.listReviewDocuments(),
    enabled: Boolean(session),
  });

  const reviewMutation = useMutation({
    mutationFn: ({
      documentId,
      decision,
      reason,
    }: {
      documentId: string;
      decision: 'APPROVED' | 'REJECTED';
      reason?: string;
    }) => onboardingApi.reviewDocument(documentId, decision, reason),
    onSuccess: () => {
      setRejectingId(null);
      setRejectionReason('');
      setActionError(null);
      queryClient.invalidateQueries({ queryKey: ['admin-review-documents'] });
      queryClient.invalidateQueries({ queryKey: ['onboarding-progress'] });
    },
    onError: (err: ApiError) => {
      setActionError(err?.message ?? 'Failed to submit review decision.');
    },
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);
    try {
      const nextSession = await onboardingApi.loginAdmin(email, password);
      setSession(nextSession);
    } catch (err) {
      const apiErr = err as ApiError;
      setLoginError(apiErr?.message ?? 'Invalid email or password.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    clearAdminSession();
    setSession(null);
    setSelectedDoc(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const handlePreview = async (doc: AdminDocumentItem) => {
    setSelectedDoc(doc);
    setPreviewError(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    if (!doc.hasFileBytes) {
      setPreviewError(
        'This seeded sample record has no uploaded file bytes. Upload a photo or PDF from the student page to preview it here.'
      );
      return;
    }

    try {
      const blobUrl = await onboardingApi.fetchDocumentBlobUrl(doc.downloadUrl);
      setPreviewUrl(blobUrl);
    } catch (err) {
      const apiErr = err as ApiError;
      setPreviewError(apiErr?.message ?? 'Unable to load file preview.');
    }
  };

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Admin / Advisor Sign In
              </h1>
              <p className="text-xs text-slate-500">
                First Fifteen Days Verification Portal
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email Address
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@university.edu"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {loginError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:bg-slate-300"
            >
              {isLoggingIn ? 'Signing in...' : 'Sign In to Review Portal'}
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <Link
              to="/onboarding/first-fifteen-days"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Student Onboarding
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="text-sm font-bold text-slate-900">
                Advisor & Backend Review Portal
              </span>
              <span className="block text-xs text-slate-500">
                Signed in as {session.user.name} ({session.user.role})
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
            <Link
              to="/onboarding/first-fifteen-days"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Student View
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-4 py-6 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Document Queue */}
          <section className="space-y-3 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h1 className="text-lg font-bold text-slate-900">
                Uploaded Documents ({documents.length})
              </h1>
              <span className="text-xs text-slate-500">
                {session.user.email}
              </span>
            </div>

            {actionError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700"
              >
                {actionError}
              </div>
            )}

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-xl bg-slate-200"
                  />
                ))}
              </div>
            ) : documents.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                No documents uploaded yet.
              </div>
            ) : (
              documents.map((doc) => (
                <article
                  key={doc.id}
                  className={`rounded-xl border bg-white p-4 shadow-sm transition ${
                    selectedDoc?.id === doc.id
                      ? 'border-indigo-500 ring-1 ring-indigo-500'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <FileText className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-bold text-slate-900">
                            {doc.originalFilename}
                          </h2>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              doc.reviewStatus === 'APPROVED'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : doc.reviewStatus === 'REJECTED'
                                  ? 'border-red-200 bg-red-50 text-red-700'
                                  : 'border-amber-200 bg-amber-50 text-amber-800'
                            }`}
                          >
                            {doc.reviewStatus === 'APPROVED' && (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            {doc.reviewStatus === 'REJECTED' && (
                              <XCircle className="h-3 w-3" />
                            )}
                            {doc.reviewStatus === 'UNDER_REVIEW' && (
                              <Clock className="h-3 w-3" />
                            )}
                            {doc.reviewStatus}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Student: <strong>{doc.studentId}</strong> • Category:{' '}
                          <strong>{doc.documentCategory}</strong> •{' '}
                          {(doc.fileSizeBytes / 1024).toFixed(1)} KB •{' '}
                          {new Date(doc.createdAt).toLocaleString()}
                        </p>
                        {doc.rejectionReason && (
                          <p className="mt-2 rounded-md bg-red-50 px-2.5 py-1.5 text-xs text-red-700">
                            <strong>Rejection Note:</strong>{' '}
                            {doc.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePreview(doc)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Preview
                    </button>
                  </div>

                  {doc.reviewStatus === 'UNDER_REVIEW' && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      {rejectingId === doc.id ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            placeholder="Enter rejection reason (min 10 characters)..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs focus:border-red-500 focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={
                                rejectionReason.trim().length < 10 ||
                                reviewMutation.isPending
                              }
                              onClick={() =>
                                reviewMutation.mutate({
                                  documentId: doc.id,
                                  decision: 'REJECTED',
                                  reason: rejectionReason.trim(),
                                })
                              }
                              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
                            >
                              Confirm Reject
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingId(null);
                                setRejectionReason('');
                              }}
                              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={reviewMutation.isPending}
                            onClick={() =>
                              reviewMutation.mutate({
                                documentId: doc.id,
                                decision: 'APPROVED',
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-300"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve Document
                          </button>
                          <button
                            type="button"
                            onClick={() => setRejectingId(doc.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              ))
            )}
          </section>

          {/* Live File Preview Pane */}
          <aside className="lg:col-span-5">
            <div className="sticky top-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">
                Document Preview
              </h2>
              {!selectedDoc ? (
                <p className="mt-4 text-xs text-slate-500">
                  Select <strong>Preview</strong> on any uploaded document to
                  inspect the image or PDF.
                </p>
              ) : previewError ? (
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  {previewError}
                </p>
              ) : previewUrl ? (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-medium text-slate-600">
                    {selectedDoc.originalFilename} ({selectedDoc.mimeType})
                  </p>
                  {selectedDoc.mimeType === 'application/pdf' ? (
                    <iframe
                      title={selectedDoc.originalFilename}
                      src={previewUrl}
                      className="h-[420px] w-full rounded-lg border border-slate-200"
                    />
                  ) : (
                    <img
                      src={previewUrl}
                      alt={selectedDoc.originalFilename}
                      className="max-h-[420px] w-full rounded-lg border border-slate-200 object-contain bg-slate-100"
                    />
                  )}
                </div>
              ) : (
                <p className="mt-4 text-xs text-slate-500">Loading preview...</p>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
