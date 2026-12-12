import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Navbar, { BrandLogo } from '../components/Navbar';

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Shared layout for public discovery and user-facing pages.
 */
export default function PublicLayout({ children }) {
  const { isAuthenticated, isUser, isAdmin } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg)] text-[var(--color-text-primary)]">
      <Navbar />

      <main className="flex-1">{children ?? <Outlet />}</main>

      <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div className="space-y-2">
            <BrandLogo to="/" />
            <p className="max-w-sm text-xs leading-relaxed text-[var(--color-text-muted)]">
              Discover concerts, conferences, sports, and theatre experiences with reliable ticket
              booking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-[var(--color-text-secondary)]">
            <Link to="/" className="transition-colors hover:text-[var(--color-primary)]">
              Explore Events
            </Link>
            {!isAuthenticated && (
              <>
                <Link to="/login" className="transition-colors hover:text-[var(--color-primary)]">
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="transition-colors hover:text-[var(--color-primary)]"
                >
                  Register
                </Link>
              </>
            )}
            {isUser && (
              <Link
                to="/my-bookings"
                className="transition-colors hover:text-[var(--color-primary)]"
              >
                My Bookings
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin/events"
                className="transition-colors hover:text-[var(--color-primary)]"
              >
                Admin Dashboard
              </Link>
            )}
          </div>
        </div>

        <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)]/60">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-[var(--color-text-muted)] sm:flex-row sm:px-6 lg:px-8">
            <p>&copy; {CURRENT_YEAR} EventGrid. All rights reserved.</p>
            <p>Verified Event Discovery &amp; Ticketing</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
