import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge';
import { getCategoryMeta } from '../../utils/categoryAssets';
import { canUserCancelBooking } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

function getBookingStatusBadge(status) {
  if (status === 'CONFIRMED') {
    return { label: 'Confirmed', variant: 'success', dot: false };
  }
  if (status === 'CANCELLED') {
    return { label: 'Cancelled', variant: 'error', dot: false };
  }
  return { label: status || 'Unknown', variant: 'neutral', dot: false };
}

/**
 * Displays a single user booking with populated event summary, refund metadata, and cancellation control.
 */
export default function BookingCard({ booking, referenceNowMs, onRequestCancel }) {
  if (!booking || typeof booking !== 'object') {
    return null;
  }

  const event = booking.event && typeof booking.event === 'object' ? booking.event : null;
  const eventId = event?.id || booking.eventId || null;
  const categoryMeta = getCategoryMeta(event?.category);
  const statusBadge = getBookingStatusBadge(booking.status);
  const isConfirmed = booking.status === 'CONFIRMED';
  const isCancelled = booking.status === 'CANCELLED';
  const isEligibleToCancel = canUserCancelBooking(booking, event, referenceNowMs);

  const eventHref = eventId ? `/events/${encodeURIComponent(String(eventId))}` : null;

  return (
    <article className="eg-card overflow-hidden rounded-2xl transition-shadow duration-150 hover:shadow-sm">
      <div className="flex flex-col sm:flex-row">
        {/* Category visual */}
        <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden bg-[var(--color-surface-muted)] sm:aspect-auto sm:w-44">
          <img
            src={categoryMeta.image}
            alt={`${categoryMeta.label} event illustration`}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>

        {/* Main booking info */}
        <div className="flex min-w-0 flex-1 flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryMeta.badgeColor}`}
                >
                  {categoryMeta.label}
                </span>
                {event?.eventCode && (
                  <span className="font-mono text-xs font-medium text-[var(--color-text-muted)]">
                    {event.eventCode}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge
                  label={statusBadge.label}
                  variant={statusBadge.variant}
                  dot={statusBadge.dot}
                />
                {booking.refundStatus === 'REFUNDED' && (
                  <StatusBadge label="Refunded" variant="info" />
                )}
              </div>
            </div>

            <div className="mt-2.5">
              {event && eventHref ? (
                <Link
                  to={eventHref}
                  className="text-lg font-bold text-[var(--color-text-primary)] transition-colors hover:text-[var(--color-primary)]"
                >
                  {event.name || 'Untitled Event'}
                </Link>
              ) : (
                <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                  {event?.name || 'Event details unavailable'}
                </h3>
              )}

              <div className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--color-text-secondary)]">
                <span>Venue: {event?.venue || 'Unavailable'}</span>
                <span>
                  Starts: {event?.startTime ? formatDateTime(event.startTime) : 'Unavailable'}
                </span>
              </div>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-xs sm:grid-cols-4">
              <div>
                <dt className="text-[var(--color-text-muted)]">Booking ID</dt>
                <dd className="mt-0.5 truncate font-mono font-semibold text-[var(--color-text-primary)]">
                  {booking.id}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-text-muted)]">Tickets</dt>
                <dd className="mt-0.5 font-semibold text-[var(--color-text-primary)]">
                  {booking.ticketCount} &times; {formatCurrency(booking.unitPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-text-muted)]">Total Paid</dt>
                <dd className="mt-0.5 text-sm font-bold text-[var(--color-text-primary)]">
                  {formatCurrency(booking.totalPrice)}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--color-text-muted)]">Booked On</dt>
                <dd className="mt-0.5 font-medium text-[var(--color-text-secondary)]">
                  {formatDateTime(booking.bookedAt)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-[var(--color-border)] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-[var(--color-text-muted)]">
              {isCancelled && booking.cancelledAt ? (
                <span>Cancelled on {formatDateTime(booking.cancelledAt)}</span>
              ) : isConfirmed && !isEligibleToCancel ? (
                <span className="font-medium text-[var(--color-text-secondary)]">
                  Cancellation closed (event started)
                </span>
              ) : (
                <span>Eligible for cancellation before event start time</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {event && eventHref && (
                <Link to={eventHref} className="eg-btn-secondary py-2 text-xs">
                  View Event
                </Link>
              )}

              {isConfirmed && isEligibleToCancel && (
                <button
                  type="button"
                  onClick={() => onRequestCancel?.(booking)}
                  className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-[var(--color-error)] transition-colors hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-error)]"
                >
                  Cancel Booking
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
