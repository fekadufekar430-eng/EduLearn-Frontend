import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getPostAuthPath } from './GuestRoute';

export default function ProtectedRoute({ allowedRoles }) {
  const { user, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getPostAuthPath(user)} replace />;
  }

  return <Outlet />;
}