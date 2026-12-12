import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

/**
 * 403 Forbidden page displayed when an authenticated user lacks role permissions.
 * Preserves the active session without logging the user out.
 */
export default function ForbiddenPage() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <section className="mx-auto flex max-w-2xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="eg-card w-full rounded-2xl p-8 text-center shadow-sm sm:p-10">
        <span className="inline-flex items-center rounded-full border border-[var(--color-error-border)] bg-[var(--color-error-bg)] px-3 py-1 font-mono text-xs font-bold text-[var(--color-error)]">
          403 &middot; Forbidden
        </span>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
          Access Restricted
        </h1>

        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">
          {isAuthenticated
            ? 'Your current account does not have permission to access this page.'
            : 'You do not have permission to view this page. Sign in with an authorized account to continue.'}
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          {isAdmin ? (
            <Link to="/admin/events" className="eg-btn-primary">
              Go to Admin Dashboard
            </Link>
          ) : isAuthenticated ? (
            <Link to="/" className="eg-btn-primary">
              Explore Events
            </Link>
          ) : (
            <>
              <Link to="/login" className="eg-btn-primary">
                Sign In
              </Link>
              <Link to="/" className="eg-btn-secondary">
                Back to Events
              </Link>
            </>
          )}

          {isAdmin && (
            <Link to="/" className="eg-btn-secondary">
              Public Events
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
