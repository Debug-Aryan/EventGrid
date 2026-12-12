import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getSafeRedirectPath } from '../utils/redirect';

/**
 * Restricts routes such as login and registration to unauthenticated guests.
 * Redirects authenticated ADMIN users to /admin/events and USER users to their safe redirect target or /.
 */
export default function GuestOnlyRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    const target = isAdmin ? '/admin/events' : getSafeRedirectPath(location.search);
    return <Navigate to={target} replace />;
  }

  return children ?? <Outlet />;
}
