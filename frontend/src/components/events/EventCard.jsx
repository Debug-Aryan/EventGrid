import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { getCategoryMeta } from '../../utils/categoryAssets';
import { EVENT_STATES, getDerivedEventState } from '../../utils/eventStatus';
import {
  calculateSeatAvailabilityPercentage,
  formatCurrency,
  formatDate,
  formatTime,
} from '../../utils/formatters';

const STATUS_BADGE_MAP = Object.freeze({
  [EVENT_STATES.OPEN]: { label: 'Upcoming', variant: 'success', dot: false },
  [EVENT_STATES.ONGOING]: { label: 'Ongoing', variant: 'info', dot: true },
  [EVENT_STATES.SOLD_OUT]: { label: 'Sold Out', variant: 'error', dot: false },
  [EVENT_STATES.CANCELLED]: { label: 'Cancelled', variant: 'error', dot: false },
  [EVENT_STATES.COMPLETED]: { label: 'Completed', variant: 'neutral', dot: false },
});

function formatSeatSummary(availableSeats, totalSeats) {
  const hasAvailable = typeof availableSeats === 'number' && Number.isFinite(availableSeats);
  const hasTotal = typeof totalSeats === 'number' && Number.isFinite(totalSeats) && totalSeats > 0;

  if (!hasAvailable && !hasTotal) {
    return 'Availability unavailable';
  }

  if (hasAvailable && hasTotal) {
    const safeAvailable = Math.max(0, Math.min(availableSeats, totalSeats));
    return `${safeAvailable.toLocaleString()} / ${totalSeats.toLocaleString()} seats left`;
  }

  if (hasAvailable) {
    return `${Math.max(0, availableSeats).toLocaleString()} seats left`;
  }

  return `${totalSeats.toLocaleString()} total seats`;
}

/**
 * Public discovery card displaying event summary, seat availability, and status.
 */
export default function EventCard({ event }) {
  if (!event || typeof event !== 'object') {
    return null;
  }

  const eventId = event.id || event._id || '';
  const categoryMeta = getCategoryMeta(event.category);
  const derivedState = getDerivedEventState(event);
  const statusConfig = STATUS_BADGE_MAP[derivedState] || {
    label: 'Unavailable',
    variant: 'neutral',
    dot: false,
  };

  const availabilityPct = calculateSeatAvailabilityPercentage(
    event.availableSeats,
    event.totalSeats
  );
  const priceDisplay = formatCurrency(event.ticketPrice);
  const dateDisplay = formatDate(event.startTime);
  const timeDisplay = formatTime(event.startTime);
  const seatSummary = formatSeatSummary(event.availableSeats, event.totalSeats);

  const isDisabledLook =
    derivedState === EVENT_STATES.SOLD_OUT ||
    derivedState === EVENT_STATES.CANCELLED ||
    derivedState === EVENT_STATES.COMPLETED;

  return (
    <Link
      to={`/events/${encodeURIComponent(String(eventId))}`}
      className="group eg-card flex h-full flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-primary)]/45 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--color-surface-muted)]">
        <img
          src={categoryMeta.image}
          alt={`${categoryMeta.label} event illustration`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryMeta.badgeColor}`}
          >
            {categoryMeta.label}
          </span>
          {event.eventCode && (
            <span className="truncate font-mono text-xs font-medium text-[var(--color-text-muted)]">
              {event.eventCode}
            </span>
          )}
        </div>

        <h3 className="mt-3 line-clamp-2 text-base font-bold leading-snug text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-primary)]">
          {event.name || 'Untitled Event'}
        </h3>

        <div className="mt-2.5 space-y-1.5 text-xs text-[var(--color-text-secondary)]">
          <p className="flex items-start gap-1.5">
            <svg
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M9.69 18.933l.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 00.281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 14.988 17 12.493 17 9A7 7 0 103 9c0 3.492 1.698 5.988 3.355 7.584a13.731 13.731 0 002.273 1.765 11.842 11.842 0 00.976.544l.062.029.018.008.006.003zM10 11.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z"
                clipRule="evenodd"
              />
            </svg>
            <span className="line-clamp-1">{event.venue || 'Venue TBA'}</span>
          </p>

          <p className="flex items-center gap-1.5">
            <svg
              className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-muted)]"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5.75 2a.75.75 0 01.75.75V4h7V2.75a.75.75 0 011.5 0V4h.25A2.75 2.75 0 0118 6.75v8.5A2.75 2.75 0 0115.25 18H4.75A2.75 2.75 0 012 15.25v-8.5A2.75 2.75 0 014.75 4H5V2.75A.75.75 0 015.75 2zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75z"
                clipRule="evenodd"
              />
            </svg>
            <span>
              {dateDisplay} &middot; {timeDisplay}
            </span>
          </p>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-lg font-bold text-[var(--color-text-primary)]">{priceDisplay}</p>
              <p className="text-xs text-[var(--color-text-muted)]">{seatSummary}</p>
            </div>
            <StatusBadge
              label={statusConfig.label}
              variant={statusConfig.variant}
              dot={statusConfig.dot}
            />
          </div>

          <div
            aria-label={`Seat availability ${availabilityPct}%`}
            className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]"
          >
            <div
              style={{ width: `${availabilityPct}%` }}
              className={`h-full rounded-full transition-all duration-300 ${
                availabilityPct === 0
                  ? 'bg-red-400'
                  : availabilityPct <= 20
                    ? 'bg-amber-500'
                    : 'bg-[var(--color-primary)]'
              }`}
            />
          </div>

          <div
            className={`mt-4 flex w-full items-center justify-center rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              isDisabledLook
                ? 'border-[var(--color-border)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)] group-hover:bg-slate-200/70'
                : 'border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-primary)] group-hover:border-[var(--color-primary)] group-hover:bg-[var(--color-primary-light)]'
            }`}
          >
            View Details
          </div>
        </div>
      </div>
    </Link>
  );
}
