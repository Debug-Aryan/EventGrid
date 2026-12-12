import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

/**
 * 404 Not Found page for unmatched frontend routes.
 */
export default function NotFoundPage() {
  const { isAdmin } = useAuth();

  return (
    <section className="mx-auto flex max-w-2xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
      <div className="eg-card w-full rounded-2xl p-8 text-center shadow-sm sm:p-10">
        <span className="inline-flex items-center rounded-full border border-indigo-200 bg-[var(--color-primary-light)] px-3 py-1 font-mono text-xs font-bold text-[var(--color-primary)]">
          404 &middot; Not Found
        </span>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
          Page Not Found
        </h1>

        <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">
          The page you are looking for does not exist or may have been moved. Return to EventGrid to
          explore upcoming events.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/" className="eg-btn-primary">
            Back to Events
          </Link>
          {isAdmin && (
            <Link to="/admin/events" className="eg-btn-secondary">
              Go to Admin Dashboard
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
