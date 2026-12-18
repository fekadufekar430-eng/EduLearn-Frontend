import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AUTH_PATHS = [
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/signed-out',
  '/verify-email',
];

function extractSafeReturnPath(locationState, role) {
  const from = locationState?.from;
  if (!from) return null;

  const pathname = typeof from === 'string' ? from : from.pathname || '';
  const search = typeof from === 'string' ? '' : from.search || '';
  const hash = typeof from === 'string' ? '' : from.hash || '';

  // Allow only internal relative paths
  if (!pathname.startsWith('/') || pathname.startsWith('//')) {
    return null;
  }

  // Never bounce back to auth/guest pages
  if (AUTH_PATHS.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return null;
  }

  // Prevent redirecting into a dashboard route that the user's role cannot access
  if (pathname.startsWith('/admin') && role !== 'admin') return null;
  if (pathname.startsWith('/instructor') && role !== 'instructor' && role !== 'admin') return null;
  if (pathname.startsWith('/student') && role !== 'student') return null;

  return `${pathname}${search}${hash}`;
}

export function getPostAuthPath(user, locationState) {
  const role = user?.role || 'student';

  // 1. Honor the user's intent (e.g. came from a course page or protected URL)
  const returnPath = extractSafeReturnPath(locationState, role);
  if (returnPath) {
    return returnPath;
  }

  // 2. Role-based default landing:
  //    - Admin & Instructor -> Workspace dashboard
  //    - Student -> Public site ('/' — change to '/courses' if you prefer the catalog directly)
  if (role === 'admin') return '/admin';
  if (role === 'instructor') return '/instructor';
  return '/';
}

export default function GuestRoute() {
  const { user, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading && !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center bg-surface">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600" />
      </div>
    );
  }

  if (user) {
    return <Navigate to={getPostAuthPath(user, location.state)} replace />;
  }

  return <Outlet />;
}