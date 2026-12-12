import axios from 'axios';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import BookingCard from '../../components/bookings/BookingCard';
import AlertBanner from '../../components/common/AlertBanner';
import ConfirmModal from '../../components/common/ConfirmModal';
import Spinner from '../../components/common/Spinner';
import { useToast } from '../../hooks/useToast';
import bookingService from '../../services/bookingService';
import { parseApiError } from '../../utils/errorParser';
import { canUserCancelBooking } from '../../utils/eventStatus';

const BOOKING_TABS = Object.freeze([
  { id: 'ALL', label: 'All' },
  { id: 'CONFIRMED', label: 'Confirmed' },
  { id: 'CANCELLED', label: 'Cancelled' },
  { id: 'UPCOMING', label: 'Upcoming' },
  { id: 'PAST', label: 'Past' },
]);

function getEventStartMs(booking) {
  const startTime = booking?.event?.startTime;
  if (!startTime) {
    return null;
  }
  const ms = new Date(startTime).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function matchesTab(booking, tabId, referenceNowMs) {
  if (!booking || typeof booking !== 'object') {
    return false;
  }

  switch (tabId) {
    case 'CONFIRMED':
      return booking.status === 'CONFIRMED';
    case 'CANCELLED':
      return booking.status === 'CANCELLED';
    case 'UPCOMING': {
      const startMs = getEventStartMs(booking);
      return startMs !== null && startMs > referenceNowMs;
    }
    case 'PAST': {
      const startMs = getEventStartMs(booking);
      return startMs !== null && startMs <= referenceNowMs;
    }
    case 'ALL':
    default:
      return true;
  }
}

export default function MyBookingsPage() {
  const { success: showSuccessToast, error: showErrorToast } = useToast();

  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL');
  const [referenceNowMs, setReferenceNowMs] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [bookingToCancel, setBookingToCancel] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const fetchIdRef = useRef(0);
  const cancellingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const triggerReload = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchIdRef.current += 1;
    const currentFetchId = fetchIdRef.current;

    async function loadBookings() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const result = await bookingService.getMyBookings({ signal: controller.signal });
        if (!isMountedRef.current || currentFetchId !== fetchIdRef.current) {
          return;
        }

        setBookings(result);
        setReferenceNowMs(Date.now());
      } catch (err) {
        if (
          axios.isCancel(err) ||
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError' ||
          err?.code === 'ERR_CANCELED' ||
          !isMountedRef.current ||
          currentFetchId !== fetchIdRef.current
        ) {
          return;
        }

        setLoadError(parseApiError(err));
      } finally {
        if (isMountedRef.current && currentFetchId === fetchIdRef.current) {
          setIsLoading(false);
        }
      }
    }

    loadBookings();

    return () => {
      controller.abort();
    };
  }, [reloadToken]);

  const tabCounts = useMemo(() => {
    const counts = {};
    for (const tab of BOOKING_TABS) {
      counts[tab.id] = bookings.filter((booking) =>
        matchesTab(booking, tab.id, referenceNowMs)
      ).length;
    }
    return counts;
  }, [bookings, referenceNowMs]);

  const filteredBookings = useMemo(
    () => bookings.filter((booking) => matchesTab(booking, activeTab, referenceNowMs)),
    [bookings, activeTab, referenceNowMs]
  );

  const handleRequestCancel = useCallback((booking) => {
    setActionError(null);
    setBookingToCancel(booking);
  }, []);

  const handleCloseCancelModal = useCallback(() => {
    if (!cancellingRef.current && !isCancelling) {
      setBookingToCancel(null);
    }
  }, [isCancelling]);

  const handleConfirmCancel = useCallback(async () => {
    if (!bookingToCancel || cancellingRef.current || isCancelling) {
      return;
    }

    // Re-check eligibility immediately before issuing cancellation request
    const checkNowMs = Date.now();
    if (!canUserCancelBooking(bookingToCancel, bookingToCancel.event, checkNowMs)) {
      setReferenceNowMs(checkNowMs);
      setBookingToCancel(null);
      const closedMessage = 'Bookings cannot be cancelled at or after event start time.';
      setActionError({ variant: 'error', message: closedMessage });
      showErrorToast(closedMessage);
      return;
    }

    cancellingRef.current = true;
    setIsCancelling(true);
    setActionError(null);

    try {
      const updatedBooking = await bookingService.cancelBooking(bookingToCancel.id);
      if (!updatedBooking) {
        throw new Error('Unexpected cancellation response');
      }

      if (isMountedRef.current) {
        setBookings((prev) =>
          prev.map((item) =>
            item.id === updatedBooking.id
              ? {
                  ...item,
                  ...updatedBooking,
                  event: item.event,
                }
              : item
          )
        );
        setReferenceNowMs(Date.now());
        setBookingToCancel(null);
        showSuccessToast('Booking cancelled and marked as refunded.');
      }
    } catch (err) {
      const parsed = parseApiError(err);

      if (isMountedRef.current) {
        setBookingToCancel(null);
        setActionError({
          variant: parsed.isRateLimited ? 'warning' : 'error',
          message: parsed.message,
        });
        showErrorToast(parsed.message);
      }

      // Sync list if backend state changed concurrently (e.g. 409 or 404)
      if ((parsed.statusCode === 409 || parsed.statusCode === 404) && isMountedRef.current) {
        triggerReload();
      }
    } finally {
      cancellingRef.current = false;
      if (isMountedRef.current) {
        setIsCancelling(false);
      }
    }
  }, [bookingToCancel, isCancelling, showErrorToast, showSuccessToast, triggerReload]);

  const cancelEventName = bookingToCancel?.event?.name || 'this event';
  const cancelTicketLabel =
    bookingToCancel?.ticketCount === 1
      ? '1 ticket'
      : `${bookingToCancel?.ticketCount || 0} tickets`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
            View your reserved tickets, check refund updates, or cancel eligible upcoming bookings.
          </p>
        </div>

        {!isLoading && !loadError && (
          <p className="text-sm font-medium text-[var(--color-text-secondary)]">
            {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'} total
          </p>
        )}
      </header>

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label="Filter bookings"
        className="mt-6 flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-4"
      >
        {BOOKING_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                isActive
                  ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                  : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <span>{tab.label}</span>
              {!isLoading && !loadError && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--color-surface-muted)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {tabCounts[tab.id]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {actionError && (
        <div className="mt-6">
          <AlertBanner
            variant={actionError.variant}
            message={actionError.message}
            onDismiss={() => setActionError(null)}
          />
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="eg-card mt-6 flex min-h-[240px] items-center justify-center p-8">
          <Spinner size="lg" label="Loading your bookings..." />
        </div>
      )}

      {/* Error State */}
      {!isLoading && loadError && (
        <div className="eg-card mt-6 p-6 sm:p-8">
          <AlertBanner
            variant="error"
            title="Failed to load bookings"
            message={loadError.message}
          />
          <button type="button" onClick={triggerReload} className="eg-btn-primary mt-4">
            Retry
          </button>
        </div>
      )}

      {/* Empty State: zero lifetime bookings */}
      {!isLoading && !loadError && bookings.length === 0 && (
        <div className="eg-card mt-6 px-6 py-14 text-center">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            You haven&apos;t booked any events yet.
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--color-text-secondary)]">
            Explore concerts, conferences, sports, and theatre events to book your first tickets.
          </p>
          <Link to="/" className="eg-btn-primary mt-5">
            Explore Events
          </Link>
        </div>
      )}

      {/* Empty State: current tab has no matches */}
      {!isLoading && !loadError && bookings.length > 0 && filteredBookings.length === 0 && (
        <div className="eg-card mt-6 px-6 py-12 text-center">
          <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
            No bookings found in this category.
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--color-text-secondary)]">
            Try switching tabs or explore more upcoming events.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => setActiveTab('ALL')} className="eg-btn-secondary">
              View All Bookings
            </button>
            <Link to="/" className="eg-btn-primary">
              Explore Events
            </Link>
          </div>
        </div>
      )}

      {/* Bookings List */}
      {!isLoading && !loadError && filteredBookings.length > 0 && (
        <div className="mt-6 space-y-4">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking.id}
              booking={booking}
              referenceNowMs={referenceNowMs}
              onRequestCancel={handleRequestCancel}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(bookingToCancel)}
        title="Cancel Booking"
        description={`Are you sure you want to cancel ${cancelTicketLabel} for ${cancelEventName}? This action is irreversible; your seats will be released and the backend will record the cancellation and refund status.`}
        confirmLabel={isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
        cancelLabel="Keep Booking"
        variant="danger"
        isLoading={isCancelling}
        onConfirm={handleConfirmCancel}
        onCancel={handleCloseCancelModal}
      />
    </div>
  );
}
