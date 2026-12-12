import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import StatusBadge from './common/StatusBadge';

export function BrandLogo({ to = '/' }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white shadow-xs">
        <svg
          className="h-5 w-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M4 9h16M4 15h16" />
        </svg>
      </span>
      <span className="text-lg font-bold tracking-tight text-[var(--color-text-primary)]">
        EventGrid
      </span>
    </Link>
  );
}

function getNavLinkClass({ isActive }) {
  return `relative inline-flex items-center px-1 py-2 text-sm font-medium transition-colors duration-150 ${
    isActive
      ? 'text-[var(--color-primary)] after:absolute after:inset-x-0 after:-bottom-[17px] after:h-0.5 after:bg-[var(--color-primary)]'
      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
  }`;
}

function getMobileNavLinkClass({ isActive }) {
  return `block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-[var(--color-primary-light)] text-[var(--color-primary)]'
      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]'
  }`;
}

/**
 * Responsive role-aware global navigation bar.
 */
export default function Navbar() {
  const { user, isAuthenticated, isUser, isAdmin, logout } = useAuth();
  const { info } = useToast();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMobileMenu();
    info('You have been signed out.');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <BrandLogo to="/" />

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
            <NavLink to="/" end className={getNavLinkClass}>
              {isAdmin ? 'Public Events' : 'Explore Events'}
            </NavLink>

            {isUser && (
              <NavLink to="/my-bookings" className={getNavLinkClass}>
                My Bookings
              </NavLink>
            )}

            {isAdmin && (
              <NavLink to="/admin/events" className={getNavLinkClass}>
                Admin Dashboard
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {!isAuthenticated ? (
            <>
              <Link to="/login" className="eg-btn-secondary py-2">
                Sign In
              </Link>
              <Link to="/register" className="eg-btn-primary py-2">
                Register
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-xs font-bold text-[var(--color-primary)]">
                  {(user?.name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
                </span>
                <div className="max-w-[160px] truncate text-left">
                  <p className="truncate text-xs font-semibold text-[var(--color-text-primary)]">
                    {user?.name || 'Account'}
                  </p>
                  <p className="truncate text-[11px] text-[var(--color-text-muted)]">
                    {user?.email}
                  </p>
                </div>
                <StatusBadge label={user?.role} variant={isAdmin ? 'info' : 'neutral'} size="sm" />
              </div>

              <button type="button" onClick={handleLogout} className="eg-btn-secondary py-2">
                Logout
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation-menu"
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] p-2 text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)] md:hidden"
        >
          {isMobileMenuOpen ? (
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {isMobileMenuOpen && (
        <div
          id="mobile-navigation-menu"
          className="border-t border-[var(--color-border)] bg-[var(--color-surface)] px-4 pt-3 pb-4 md:hidden"
        >
          <nav aria-label="Mobile navigation" className="space-y-1">
            <NavLink to="/" end onClick={closeMobileMenu} className={getMobileNavLinkClass}>
              {isAdmin ? 'Public Events' : 'Explore Events'}
            </NavLink>

            {isUser && (
              <NavLink
                to="/my-bookings"
                onClick={closeMobileMenu}
                className={getMobileNavLinkClass}
              >
                My Bookings
              </NavLink>
            )}

            {isAdmin && (
              <NavLink
                to="/admin/events"
                onClick={closeMobileMenu}
                className={getMobileNavLinkClass}
              >
                Admin Dashboard
              </NavLink>
            )}
          </nav>

          <div className="mt-4 border-t border-[var(--color-border)] pt-4">
            {!isAuthenticated ? (
              <div className="grid grid-cols-2 gap-2.5">
                <Link to="/login" onClick={closeMobileMenu} className="eg-btn-secondary w-full">
                  Sign In
                </Link>
                <Link to="/register" onClick={closeMobileMenu} className="eg-btn-primary w-full">
                  Register
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                      {user?.name || 'Account'}
                    </p>
                    <p className="truncate text-xs text-[var(--color-text-muted)]">{user?.email}</p>
                  </div>
                  <StatusBadge label={user?.role} variant={isAdmin ? 'info' : 'neutral'} />
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="eg-btn-secondary w-full justify-center"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
