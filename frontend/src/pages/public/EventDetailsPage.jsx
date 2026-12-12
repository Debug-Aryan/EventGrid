import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import BookingPanel from '../../components/bookings/BookingPanel';
import AlertBanner from '../../components/common/AlertBanner';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import eventService from '../../services/eventService';
import { getEventCategoryMeta } from '../../utils/categoryAssets';
import { parseApiError } from '../../utils/errorParser';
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

function LifecycleBanner({ derivedState, event }) {
  if (derivedState === EVENT_STATES.CANCELLED) {
    return (
      <AlertBanner
        variant="error"
        title="Event Cancelled"
        message={
          event?.cancellationReason ||
          'This event has been cancelled by the organizer. Ticket booking is closed.'
        }
      />
    );
  }

  if (derivedState === EVENT_STATES.COMPLETED) {
    return (
      <AlertBanner
        variant="info"
        title="Event Completed"
        message="This event has already ended. Ticket booking is no longer available."
      />
    );
  }

  if (derivedState === EVENT_STATES.ONGOING) {
    return (
      <AlertBanner
        variant="warning"
        title="Event In Progress"
        message="This event is currently ongoing. The ticket booking window has closed."
      />
    );
  }

  if (derivedState === EVENT_STATES.SOLD_OUT) {
    return (
      <AlertBanner
        variant="error"
        title="Sold Out"
        message="All seats for this event have been booked. Check back later for any cancellations."
      />
    );
  }

  return null;
}

function RoleSidebar({ event, derivedState, eventId, onEventRefresh }) {
  const { isAuthenticated, isAdmin, isUser } = useAuth();
  const priceDisplay = formatCurrency(event?.ticketPrice);
  const safePath = `/events/${encodeURIComponent(String(eventId || ''))}`;
  const loginRedirectUrl = `/login?redirect=${encodeURIComponent(safePath)}`;

  if (isAdmin) {
    return (
      <aside className="eg-card rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--color-text-primary)]">Admin Preview</h2>
          <StatusBadge label="ADMIN" variant="info" />
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          Admin Preview — Ticket booking is for User accounts.
        </p>

        <div className="mt-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-xs text-[var(--color-text-secondary)]">
          <p className="font-semibold text-[var(--color-text-primary)]">Event Snapshot</p>
          <p className="mt-1">Ticket Price: {priceDisplay}</p>
          <p className="mt-0.5">Status: {STATUS_BADGE_MAP[derivedState]?.label || 'Unavailable'}</p>
        </div>

        <div className="mt-5 space-y-2.5">
          <Link
            to={`/admin/events/${encodeURIComponent(String(eventId || ''))}`}
            className="eg-btn-primary w-full py-2.5"
          >
            Manage Event
          </Link>
          <Link
            to={`/admin/events/${encodeURIComponent(String(eventId || ''))}/bookings`}
            className="eg-btn-secondary w-full py-2.5"
          >
            View Bookings
          </Link>
        </div>
      </aside>
    );
  }

  if (isUser) {
    return (
      <BookingPanel key={event?.id || eventId} event={event} onEventRefresh={onEventRefresh} />
    );
  }

  return (
    <aside className="eg-card rounded-2xl p-6 shadow-sm">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-[var(--color-text-primary)]">
          Sign in to Book Tickets
        </h2>
        <span className="text-lg font-bold text-[var(--color-text-primary)]">{priceDisplay}</span>
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-[var(--color-text-secondary)]">
        {isAuthenticated
          ? 'Sign in with a User account to book tickets.'
          : 'Sign in with your EventGrid account to reserve seats and manage your bookings.'}
      </p>

      <div className="mt-5 space-y-2.5">
        <Link to={loginRedirectUrl} className="eg-btn-primary w-full py-2.5">
          Sign In to Book
        </Link>
        <Link to="/register" className="eg-btn-secondary w-full py-2.5">
          Create an Account
        </Link>
      </div>
    </aside>
  );
}

export default function EventDetailsPage() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    requestIdRef.current += 1;
    const currentRequestId = requestIdRef.current;

    async function loadEvent() {
      setEvent(null);
      setIsLoading(true);
      setError(null);

      try {
        const fetchedEvent = await eventService.getEventById(id, { signal: controller.signal });
        if (currentRequestId !== requestIdRef.current) {
          return;
        }

        if (!fetchedEvent) {
          setError({ message: 'Event not found.', statusCode: 404 });
          return;
        }

        setEvent(fetchedEvent);
      } catch (err) {
        if (
          axios.isCancel(err) ||
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError' ||
          err?.code === 'ERR_CANCELED' ||
          currentRequestId !== requestIdRef.current
        ) {
          return;
        }

        setError(parseApiError(err));
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      controller.abort();
    };
  }, [id, retryCount]);

  const handleRetry = useCallback(() => {
    setRetryCount((prev) => prev + 1);
  }, []);

  const refreshEvent = useCallback(async () => {
    const activeRequestId = requestIdRef.current;
    try {
      const updated = await eventService.getEventById(id);
      if (updated && activeRequestId === requestIdRef.current) {
        setEvent(updated);
      }
    } catch {
      // Keep current view stable if background refresh fails
    }
  }, [id]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="eg-card flex min-h-[320px] items-center justify-center p-8">
          <Spinner size="lg" label="Loading event details..." />
        </div>
      </div>
    );
  }

  if (error || !event) {
    const isNotFound = error?.statusCode === 404 || error?.statusCode === 400;

    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="eg-card p-6 sm:p-8">
          <AlertBanner
            variant="error"
            title={isNotFound ? 'Event Unavailable' : 'Failed to Load Event'}
            message={error?.message || 'Unable to retrieve event details.'}
          />
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/" className="eg-btn-primary">
              Back to Explore Events
            </Link>
            {!isNotFound && (
              <button type="button" onClick={handleRetry} className="eg-btn-secondary">
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const categoryMeta = getEventCategoryMeta(event);
  const derivedState = getDerivedEventState(event);
  const statusConfig = STATUS_BADGE_MAP[derivedState] || {
    label: 'Unavailable',
    variant: 'neutral',
    dot: false,
  };

  const hasValidSeats =
    typeof event.totalSeats === 'number' &&
    Number.isFinite(event.totalSeats) &&
    event.totalSeats > 0 &&
    typeof event.availableSeats === 'number' &&
    Number.isFinite(event.availableSeats);

  const safeTotalSeats = hasValidSeats ? event.totalSeats : null;
  const safeAvailableSeats = hasValidSeats
    ? Math.max(0, Math.min(event.availableSeats, event.totalSeats))
    : null;
  const bookedSeats = hasValidSeats ? Math.max(0, safeTotalSeats - safeAvailableSeats) : null;
  const availabilityPct = calculateSeatAvailabilityPercentage(
    event.availableSeats,
    event.totalSeats
  );
  const priceDisplay = formatCurrency(event.ticketPrice);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)] sm:text-sm"
      >
        <Link to="/" className="font-medium transition-colors hover:text-[var(--color-primary)]">
          Explore Events
        </Link>
        <span aria-hidden="true">/</span>
        <span>{categoryMeta.label}</span>
        {event.eventCode && (
          <>
            <span aria-hidden="true">/</span>
            <span className="font-mono text-[var(--color-text-secondary)]">{event.eventCode}</span>
          </>
        )}
      </nav>

      {/* Information-focused Event Header */}
      <header className="eg-card rounded-2xl p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryMeta.badgeColor}`}
              >
                {categoryMeta.label}
              </span>
              {event.eventCode && (
                <span className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-0.5 font-mono text-xs font-medium text-[var(--color-text-secondary)]">
                  {event.eventCode}
                </span>
              )}
              <StatusBadge
                label={statusConfig.label}
                variant={statusConfig.variant}
                dot={statusConfig.dot}
                size="md"
              />
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-3xl lg:text-4xl">
              {event.name || 'Untitled Event'}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--color-text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <svg
                  className="h-4 w-4 text-[var(--color-primary)]"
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
                <span>{formatDate(event.startTime)}</span>
              </span>

              <span className="inline-flex items-center gap-1.5">
                <svg
                  className="h-4 w-4 text-[var(--color-primary)]"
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
                <span>{event.venue || 'Venue TBA'}</span>
              </span>

              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text-primary)]">
                <span>{priceDisplay}</span>
                {priceDisplay !== 'Free' && priceDisplay !== '—' && (
                  <span className="font-normal text-[var(--color-text-muted)]">per ticket</span>
                )}
              </span>
            </div>
          </div>

          <div className="hidden h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)] sm:block">
            <img
              src={categoryMeta.image}
              alt={`${categoryMeta.label} category thumbnail`}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </header>

      {/* Lifecycle status banner when not OPEN */}
      <div className="mt-6">
        <LifecycleBanner derivedState={derivedState} event={event} />
      </div>

      {/* Main Content + Role-Aware Sidebar */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
        <div className="space-y-6 lg:col-span-2">
          {/* About This Event */}
          <section className="eg-card rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">About This Event</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--color-text-secondary)]">
              {event.description?.trim()
                ? event.description
                : 'No additional description has been provided for this event.'}
            </p>
          </section>

          {/* Event Schedule */}
          <section className="eg-card rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">Event Schedule</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  Starts
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--color-text-primary)]">
                  {formatDate(event.startTime)}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {formatTime(event.startTime)}
                </p>
              </div>

              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                  Ends
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--color-text-primary)]">
                  {formatDate(event.endTime)}
                </p>
                <p className="text-xs text-[var(--color-text-secondary)]">
                  {formatTime(event.endTime)}
                </p>
              </div>
            </div>
          </section>

          {/* Venue & Location (Text Only) */}
          <section className="eg-card rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
              Venue &amp; Location
            </h2>
            <p className="mt-3 text-sm font-medium text-[var(--color-text-primary)]">
              {event.venue || 'Venue to be announced'}
            </p>
          </section>

          {/* Ticket & Seat Availability */}
          <section className="eg-card rounded-2xl p-6">
            <h2 className="text-lg font-bold text-[var(--color-text-primary)]">
              Ticket &amp; Seat Availability
            </h2>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Ticket Price</p>
                <p className="mt-1 text-base font-bold text-[var(--color-text-primary)]">
                  {priceDisplay}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Total Seats</p>
                <p className="mt-1 text-base font-bold text-[var(--color-text-primary)]">
                  {safeTotalSeats !== null ? safeTotalSeats.toLocaleString() : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Booked Seats</p>
                <p className="mt-1 text-base font-bold text-[var(--color-text-primary)]">
                  {bookedSeats !== null ? bookedSeats.toLocaleString() : '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">Available Seats</p>
                <p className="mt-1 text-base font-bold text-[var(--color-primary)]">
                  {safeAvailableSeats !== null ? safeAvailableSeats.toLocaleString() : '—'}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
                <span>Remaining Capacity</span>
                <span className="font-semibold">{availabilityPct}% available</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                <div
                  style={{ width: `${availabilityPct}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    availabilityPct === 0
                      ? 'bg-red-500'
                      : availabilityPct <= 20
                        ? 'bg-amber-500'
                        : 'bg-[var(--color-primary)]'
                  }`}
                />
              </div>
            </div>
          </section>
        </div>

        {/* Role-Aware Sidebar */}
        <div className="lg:col-span-1">
          <div className="lg:sticky lg:top-24">
            <RoleSidebar
              event={event}
              derivedState={derivedState}
              eventId={event.id || id}
              onEventRefresh={refreshEvent}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
