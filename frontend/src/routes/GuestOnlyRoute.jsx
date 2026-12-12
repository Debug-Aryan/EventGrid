import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * Restricts routes such as login and registration to unauthenticated guests.
 * Redirects authenticated ADMIN users to /admin/events and USER users to /.
 */
export default function GuestOnlyRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();

  if (isAuthenticated) {
    return <Navigate to={isAdmin ? '/admin/events' : '/'} replace />;
  }

  return children ?? <Outlet />;
}
