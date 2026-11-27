import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { CheckCircle2, GraduationCap, RotateCcw } from 'lucide-react';
import {
  AdvisorReviewPage,
  OnboardingPage,
  useOnboardingProgress,
  type StudentUser,
} from './features/first-fifteen-days';
import { resetMockOnboarding } from './features/first-fifteen-days/services/onboardingApi';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

interface OnboardingGuardProps {
  user: StudentUser;
  children: ReactNode;
}

function OnboardingGuard({ user, children }: OnboardingGuardProps) {
  const location = useLocation();
  const { data } = useOnboardingProgress(user.id);
  const isOnboardingRoute = location.pathname.startsWith(
    '/onboarding/first-fifteen-days'
  );

  if (user.role !== 'STUDENT') {
    return <Navigate to="/dashboard" replace />;
  }

  const isCompleted =
    user.onboardingCompleted || data?.completionPercentage === 100;

  if (isCompleted && isOnboardingRoute) {
    return <Navigate to="/dashboard" replace />;
  }

  if (!isCompleted && !isOnboardingRoute) {
    return <Navigate to="/onboarding/first-fifteen-days" replace />;
  }

  return <>{children}</>;
}

interface DashboardPageProps {
  user: StudentUser;
  onResetOnboarding: () => void;
}

function DashboardPage({ user, onResetOnboarding }: DashboardPageProps) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-base font-bold text-slate-900">
              Student Portal Dashboard
            </span>
          </div>
          <button
            type="button"
            onClick={onResetOnboarding}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Onboarding Demo
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1120px] px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome to Your Student Dashboard, {user.name}!
            </h1>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            Your First Fifteen Days onboarding is complete. All academic
            courses, LMS tools, and advising services are unlocked.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/onboarding/first-fifteen-days"
              onClick={onResetOnboarding}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Re-open Onboarding Demo
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

function AppRoutes() {
  const [user, setUser] = useState<StudentUser>({
    id: 'STU-2026-0055',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@university.edu',
    role: 'STUDENT',
    onboardingCompleted: false,
  });

  const handleResetOnboarding = () => {
    const fresh = resetMockOnboarding(user.id);
    queryClient.setQueryData(['onboarding-progress', user.id], fresh);
    setUser((prev) => ({ ...prev, onboardingCompleted: false }));
  };

  return (
    <Routes>
      <Route
        path="/onboarding/first-fifteen-days"
        element={
          <OnboardingGuard user={user}>
            <OnboardingPage
              studentId={user.id}
              studentName={user.name}
              onOnboardingComplete={() =>
                setUser((prev) => ({ ...prev, onboardingCompleted: true }))
              }
            />
          </OnboardingGuard>
        }
      />
      <Route
        path="/dashboard"
        element={
          <OnboardingGuard user={user}>
            <DashboardPage
              user={user}
              onResetOnboarding={handleResetOnboarding}
            />
          </OnboardingGuard>
        }
      />
      <Route path="/admin/review" element={<AdvisorReviewPage />} />
      <Route
        path="*"
        element={<Navigate to="/onboarding/first-fifteen-days" replace />}
      />
    </Routes>
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
