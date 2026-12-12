import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AlertBanner from '../common/AlertBanner';
import Spinner from '../common/Spinner';
import StatusBadge from '../common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import bookingService from '../../services/bookingService';
import { parseApiError } from '../../utils/errorParser';
import { canUserBook, EVENT_STATES, getDerivedEventState } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { generateIdempotencyKey } from '../../utils/idempotency';

const UNAVAILABLE_STATE_MESSAGES = Object.freeze({
  [EVENT_STATES.CANCELLED]: 'This event has been cancelled. Ticket booking is closed.',
  [EVENT_STATES.COMPLETED]: 'This event has ended. Ticket booking is closed.',
  [EVENT_STATES.ONGOING]: 'This event is already in progress. The booking window has closed.',
  [EVENT_STATES.SOLD_OUT]: 'All seats for this event have been sold out.',
});

/**
 * USER-only ticket checkout panel with idempotency-key lifecycle and duplicate submission lock.
 */
export default function BookingPanel({ event, onEventRefresh }) {
  const { isUser } = useAuth();
  const { success: showSuccessToast } = useToast();

  const eventId = event?.id || event?._id || '';
  const maxSeats =
    typeof event?.availableSeats === 'number' && Number.isFinite(event.availableSeats)
      ? Math.max(0, Math.floor(event.availableSeats))
      : 0;

  const derivedState = getDerivedEventState(event);
  const isBookable = canUserBook(event) && maxSeats >= 1;

  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const submittingRef = useRef(false);
  const isMountedRef = useRef(true);
  const attemptRef = useRef(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  if (!isUser || !event) {
    return null;
  }

  const safeQuantity =
    maxSeats >= 1 ? Math.min(Math.max(1, Math.floor(quantity || 1)), maxSeats) : 1;
  const hasValidPrice =
    typeof event.ticketPrice === 'number' &&
    Number.isFinite(event.ticketPrice) &&
    event.ticketPrice >= 0;
  const unitPrice = hasValidPrice ? event.ticketPrice : null;
  const estimatedTotal =
    unitPrice !== null ? Math.round(safeQuantity * unitPrice * 100) / 100 : null;

  const getOrCreateAttemptKey = (targetEventId, targetTickets) => {
    const current = attemptRef.current;
    if (
      current &&
      current.eventId === String(targetEventId) &&
      current.tickets === targetTickets &&
      current.key
    ) {
      return current.key;
    }

    const nextKey = generateIdempotencyKey();
    attemptRef.current = {
      eventId: String(targetEventId),
      tickets: targetTickets,
      key: nextKey,
    };
    return nextKey;
  };

  const updateQuantity = (nextValue) => {
    if (!isBookable || isSubmitting) {
      return;
    }
    const parsed = Number.parseInt(String(nextValue), 10);
    if (!Number.isFinite(parsed)) {
      return;
    }
    const clamped = Math.min(Math.max(1, parsed), maxSeats);
    setQuantity(clamped);
    setBookingError(null);
  };

  const handleBookTickets = async () => {
    if (submittingRef.current || isSubmitting || !isBookable || !eventId) {
      return;
    }

    const ticketsToBook = safeQuantity;
    if (!Number.isInteger(ticketsToBook) || ticketsToBook < 1 || ticketsToBook > maxSeats) {
      setBookingError({
        variant: 'error',
        message: 'Please select a valid ticket quantity within available seats.',
      });
      return;
    }

    let idempotencyKey;
    try {
      idempotencyKey = getOrCreateAttemptKey(eventId, ticketsToBook);
    } catch (err) {
      setBookingError({
        variant: 'error',
        message: err.message || 'Unable to generate a secure booking key.',
      });
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setBookingError(null);

    try {
      const booking = await bookingService.bookTickets(eventId, ticketsToBook, idempotencyKey);

      if (!booking || !booking.id) {
        throw new Error('Unexpected booking confirmation response');
      }

      // Attempt resolved cleanly — discard key so future bookings use a new key
      attemptRef.current = null;

      if (isMountedRef.current) {
        setConfirmedBooking(booking);
        showSuccessToast('Tickets booked successfully!');
      }

      if (typeof onEventRefresh === 'function') {
        await onEventRefresh();
      }
    } catch (err) {
      const parsed = parseApiError(err);

      // If key conflicted with a different payload, clear so user can retry cleanly
      if (parsed.statusCode === 409 && /idempotency key/i.test(parsed.message || '')) {
        attemptRef.current = null;
      }

      if (isMountedRef.current) {
        setBookingError({
          variant: parsed.isRateLimited ? 'warning' : 'error',
          message: parsed.message,
        });
      }

      if (parsed.statusCode === 409 && typeof onEventRefresh === 'function') {
        await onEventRefresh();
      }
    } finally {
      submittingRef.current = false;
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  };

  if (confirmedBooking) {
    return (
      <aside className="eg-card rounded-2xl p-6 shadow-sm">
        <div className="rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[var(--color-success)]">
              <svg
                className="h-5 w-5 shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
                  clipRule="evenodd"
                />
              </svg>
              <h2 className="text-base font-bold text-emerald-950">Booking Confirmed!</h2>
            </div>
            <StatusBadge label={confirmedBooking.status || 'CONFIRMED'} variant="success" />
          </div>

          <p className="mt-1.5 text-xs text-emerald-900">
            Your tickets for <span className="font-semibold">{event.name}</span> are reserved.
          </p>
        </div>

        <dl className="mt-5 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[var(--color-text-muted)]">Booking ID</dt>
            <dd className="truncate font-mono text-xs font-semibold text-[var(--color-text-primary)]">
              {confirmedBooking.id}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[var(--color-text-muted)]">Tickets</dt>
            <dd className="font-semibold text-[var(--color-text-primary)]">
              {confirmedBooking.ticketCount}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[var(--color-text-muted)]">Unit Price</dt>
            <dd className="font-medium text-[var(--color-text-primary)]">
              {formatCurrency(confirmedBooking.unitPrice)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-2.5">
            <dt className="font-semibold text-[var(--color-text-primary)]">Total Paid</dt>
            <dd className="text-lg font-extrabold text-[var(--color-text-primary)]">
              {formatCurrency(confirmedBooking.totalPrice)}
            </dd>
          </div>
          {confirmedBooking.bookedAt && (
            <div className="flex items-center justify-between gap-3 text-xs">
              <dt className="text-[var(--color-text-muted)]">Booked At</dt>
              <dd className="text-[var(--color-text-secondary)]">
                {formatDateTime(confirmedBooking.bookedAt)}
              </dd>
            </div>
          )}
        </dl>

        <Link to="/my-bookings" className="eg-btn-primary mt-6 w-full py-2.5">
          View My Bookings
        </Link>
      </aside>
    );
  }

  return (
    <aside className="eg-card rounded-2xl p-6 shadow-sm">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-[var(--color-text-primary)]">Book Tickets</h2>
        <span className="text-xl font-extrabold text-[var(--color-text-primary)]">
          {formatCurrency(unitPrice)}
          {unitPrice !== null && unitPrice > 0 && (
            <span className="ml-1 text-xs font-normal text-[var(--color-text-muted)]">
              / ticket
            </span>
          )}
        </span>
      </div>

      {!isBookable ? (
        <div className="mt-4 space-y-3">
          <AlertBanner
            variant={derivedState === EVENT_STATES.ONGOING ? 'warning' : 'error'}
            message={
              UNAVAILABLE_STATE_MESSAGES[derivedState] ||
              'Ticket booking is currently unavailable for this event.'
            }
          />
          <Link to="/" className="eg-btn-secondary w-full">
            Explore Other Events
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {bookingError && (
            <AlertBanner
              variant={bookingError.variant}
              message={bookingError.message}
              onDismiss={() => setBookingError(null)}
            />
          )}

          {/* Quantity Stepper */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="booking-ticket-quantity"
                className="text-sm font-medium text-[var(--color-text-primary)]"
              >
                Quantity
              </label>
              <span className="text-xs text-[var(--color-text-muted)]">
                {maxSeats.toLocaleString()} {maxSeats === 1 ? 'seat' : 'seats'} left
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateQuantity(safeQuantity - 1)}
                disabled={isSubmitting || safeQuantity <= 1}
                aria-label="Decrease ticket quantity"
                className="eg-btn-secondary h-10 w-10 shrink-0 p-0 text-base font-bold"
              >
                &minus;
              </button>

              <input
                id="booking-ticket-quantity"
                type="number"
                inputMode="numeric"
                min={1}
                max={maxSeats}
                step={1}
                disabled={isSubmitting}
                value={safeQuantity}
                onChange={(e) => updateQuantity(e.target.value)}
                aria-label="Ticket quantity"
                className="eg-input h-10 text-center font-semibold"
              />

              <button
                type="button"
                onClick={() => updateQuantity(safeQuantity + 1)}
                disabled={isSubmitting || safeQuantity >= maxSeats}
                aria-label="Increase ticket quantity"
                className="eg-btn-secondary h-10 w-10 shrink-0 p-0 text-base font-bold"
              >
                +
              </button>
            </div>
          </div>

          {/* Price Breakdown */}
          <div className="space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-4 text-sm">
            <div className="flex items-center justify-between text-[var(--color-text-secondary)]">
              <span>
                {safeQuantity} {safeQuantity === 1 ? 'Ticket' : 'Tickets'} &times;{' '}
                {formatCurrency(unitPrice)}
              </span>
              <span className="font-medium text-[var(--color-text-primary)]">
                {formatCurrency(estimatedTotal)}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-2">
              <span className="font-semibold text-[var(--color-text-primary)]">Total Amount</span>
              <span className="text-lg font-extrabold text-[var(--color-text-primary)]">
                {formatCurrency(estimatedTotal)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleBookTickets}
            disabled={isSubmitting || !isBookable}
            className="eg-btn-primary w-full py-2.5"
          >
            {isSubmitting && <Spinner size="sm" />}
            <span>{isSubmitting ? 'Booking tickets...' : 'Confirm Booking'}</span>
          </button>

          <p className="text-center text-xs text-[var(--color-text-muted)]">
            Free cancellation available before event start time.
          </p>
        </div>
      )}
    </aside>
  );
}
