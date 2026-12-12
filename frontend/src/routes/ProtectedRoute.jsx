import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * Guards routes requiring authentication and optional role-based authorization.
 * Redirects unauthenticated visitors to /login?redirect=<path> and unauthorized roles to /forbidden.
 */
export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    if (location.pathname === '/login') {
      return null;
    }

    const originalPath = `${location.pathname}${location.search}${location.hash}`;
    const redirectTarget = encodeURIComponent(originalPath || '/');
    return <Navigate to={`/login?redirect=${redirectTarget}`} replace />;
  }

  if (
    Array.isArray(allowedRoles) &&
    allowedRoles.length > 0 &&
    !allowedRoles.includes(user?.role)
  ) {
    return <Navigate to="/forbidden" replace />;
  }

  return children ?? <Outlet />;
}
