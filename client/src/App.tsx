import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Routes, Route, useLocation, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
const Landing = lazy(() => import('@/pages/Landing').then((m) => ({ default: m.Landing })));
const Login = lazy(() => import('@/pages/Login').then((m) => ({ default: m.Login })));
const Register = lazy(() => import('@/pages/Register').then((m) => ({ default: m.Register })));
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword').then((m) => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('@/pages/ResetPassword').then((m) => ({ default: m.ResetPassword })));
const VerifyEmail = lazy(() => import('@/pages/VerifyEmail').then((m) => ({ default: m.VerifyEmail })));
const OAuthCallback = lazy(() => import('@/pages/OAuthCallback').then((m) => ({ default: m.OAuthCallback })));

const Overview = lazy(() => import('@/pages/dashboard/Overview').then((m) => ({ default: m.Overview })));
const AnalyticsPage = lazy(() => import('@/pages/dashboard/Analytics').then((m) => ({ default: m.Analytics })));
const Pipeline = lazy(() => import('@/pages/dashboard/Pipeline').then((m) => ({ default: m.Pipeline })));
const TasksPage = lazy(() => import('@/pages/dashboard/Tasks').then((m) => ({ default: m.Tasks })));
const Activity = lazy(() => import('@/pages/dashboard/Activity').then((m) => ({ default: m.Activity })));
const Profile = lazy(() => import('@/pages/dashboard/Profile').then((m) => ({ default: m.Profile })));
const SettingsPage = lazy(() => import('@/pages/dashboard/Settings').then((m) => ({ default: m.Settings })));
const Admin = lazy(() => import('@/pages/dashboard/Admin').then((m) => ({ default: m.Admin })));

const NotFound = lazy(() => import('@/pages/NotFound').then((m) => ({ default: m.NotFound })));
const ServerError = lazy(() => import('@/pages/ServerError').then((m) => ({ default: m.ServerError })));

function FullLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div
        className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"
        aria-label="Loading"
        role="status"
      />
    </div>
  );
}

function PageLoader() {
  return <FullLoader />;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    // `instant` bypasses the global CSS smooth-scroll (html.scroll-smooth):
    // page switches must jump to the top immediately, not animate a long scroll.
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

/** Redirects unauthenticated visitors to /login. */
function RequireAuth() {
  const { user, initializing } = useAuth();
  if (initializing) return <FullLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

/** Redirects visitors who are already logged in away from auth pages. */
function RedirectIfAuthed() {
  const { user, initializing } = useAuth();
  if (initializing) return <FullLoader />;
  if (user) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

function AdminGuard() {
  const { user } = useAuth();
  if (user?.role !== 'admin') return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}

function SuspenseWrap({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

/** Soft fade/slide when a public page mounts (pure CSS, GPU-only). */
function PageFade({ children }: { children: ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <SuspenseWrap>
        <Routes>
          {/* Public marketing site */}
          <Route path="/" element={<PageFade><Landing /></PageFade>} />
          <Route path="/pricing" element={<PageFade><Landing /></PageFade>} />

          {/* Auth pages (redirect away if already signed in) */}
          <Route element={<RedirectIfAuthed />}>
            <Route path="/login" element={<PageFade><Login /></PageFade>} />
            <Route path="/register" element={<PageFade><Register /></PageFade>} />
            <Route path="/forgot-password" element={<PageFade><ForgotPassword /></PageFade>} />
            <Route path="/reset-password" element={<PageFade><ResetPassword /></PageFade>} />
          </Route>
          <Route path="/verify-email" element={<PageFade><VerifyEmail /></PageFade>} />
          <Route path="/auth/callback" element={<OAuthCallback />} />

          {/* Protected dashboard */}
          <Route element={<RequireAuth />}>
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<Overview />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="pipeline" element={<Pipeline />} />
              <Route path="tasks" element={<TasksPage />} />
              <Route path="activity" element={<Activity />} />
              <Route path="profile" element={<Profile />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route element={<AdminGuard />}>
                <Route path="admin" element={<Admin />} />
              </Route>
            </Route>
          </Route>

          <Route path="/500" element={<PageFade><ServerError /></PageFade>} />
          <Route path="*" element={<PageFade><NotFound /></PageFade>} />
        </Routes>
      </SuspenseWrap>
    </>
  );
}