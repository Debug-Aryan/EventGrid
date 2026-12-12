import axios from 'axios';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AlertBanner from '../../components/common/AlertBanner';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/common/StatusBadge';
import adminService from '../../services/adminService';
import eventService from '../../services/eventService';
import { getCategoryMeta } from '../../utils/categoryAssets';
import { parseApiError } from '../../utils/errorParser';
import { EVENT_STATES, getDerivedEventState } from '../../utils/eventStatus';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

const EVENT_STATUS_BADGE_MAP = Object.freeze({
  [EVENT_STATES.OPEN]: { label: 'Upcoming', variant: 'success', dot: false },
  [EVENT_STATES.ONGOING]: { label: 'Ongoing', variant: 'info', dot: true },
  [EVENT_STATES.SOLD_OUT]: { label: 'Sold Out', variant: 'warning', dot: false },
  [EVENT_STATES.CANCELLED]: { label: 'Cancelled', variant: 'error', dot: false },
  [EVENT_STATES.COMPLETED]: { label: 'Completed', variant: 'neutral', dot: false },
});

const BOOKING_STATUS_FILTERS = Object.freeze([
  { value: 'ALL', label: 'All Statuses' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]);

export default function AdminEventBookingsPage() {
  const { id } = useParams();

  const [event, setEvent] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [referenceNowMs, setReferenceNowMs] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const requestIdRef = useRef(0);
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
    requestIdRef.current += 1;
    const currentRequestId = requestIdRef.current;

    async function loadAuditData() {
      setEvent(null);
      setBookings([]);
      setIsLoading(true);
      setLoadError(null);

      try {
        const [auditBookings, eventDetails] = await Promise.all([
          adminService.getEventBookings(id, { signal: controller.signal }),
          eventService.getEventById(id, { signal: controller.signal }),
        ]);

        if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
          return;
        }

        setBookings(auditBookings);
        setEvent(eventDetails);
        setReferenceNowMs(Date.now());
      } catch (err) {
        if (
          axios.isCancel(err) ||
          err?.name === 'CanceledError' ||
          err?.name === 'AbortError' ||
          err?.code === 'ERR_CANCELED' ||
          !isMountedRef.current ||
          currentRequestId !== requestIdRef.current
        ) {
          return;
        }
        setLoadError(parseApiError(err));
      } finally {
        if (isMountedRef.current && currentRequestId === requestIdRef.current) {
          setIsLoading(false);
        }
      }
    }

    loadAuditData();

    return () => {
      controller.abort();
    };
  }, [id, reloadToken]);

  const kpis = useMemo(() => {
    let confirmedTickets = 0;
    let cancelledTickets = 0;
    let netConfirmedRevenue = 0;

    for (const booking of bookings) {
      const tickets = Number(booking?.ticketCount) || 0;
      const total = Number(booking?.totalPrice) || 0;

      if (booking?.status === 'CONFIRMED') {
        confirmedTickets += tickets;
        netConfirmedRevenue += total;
      } else if (booking?.status === 'CANCELLED') {
        cancelledTickets += tickets;
      }
    }

    return {
      totalBookings: bookings.length,
      confirmedTickets,
      cancelledTickets,
      netConfirmedRevenue: Math.round(netConfirmedRevenue * 100) / 100,
    };
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return bookings.filter((booking) => {
      if (statusFilter !== 'ALL' && booking?.status !== statusFilter) {
        return false;
      }

      if (query) {
        const attendeeName = String(booking?.user?.name || '').toLowerCase();
        const attendeeEmail = String(booking?.user?.email || '').toLowerCase();
        const bookingId = String(booking?.id || '').toLowerCase();
        if (
          !attendeeName.includes(query) &&
          !attendeeEmail.includes(query) &&
          !bookingId.includes(query)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [bookings, statusFilter, searchQuery]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl">
        <div className="eg-card flex min-h-[320px] items-center justify-center p-8">
          <Spinner size="lg" label="Loading event bookings audit..." />
        </div>
      </div>
    );
  }

  if (loadError) {
    const isNotFound = loadError.statusCode === 404 || loadError.statusCode === 400;
    return (
      <div className="mx-auto max-w-3xl">
        <div className="eg-card p-6 sm:p-8">
          <AlertBanner
            variant={loadError.isRateLimited ? 'warning' : 'error'}
            title={isNotFound ? 'Event Unavailable' : 'Failed to Load Bookings Audit'}
            message={loadError.message}
          />
          <div className="mt-5 flex flex-wrap gap-3">
            <Link to="/admin/events" className="eg-btn-primary">
              Back to Events
            </Link>
            {!isNotFound && (
              <button type="button" onClick={triggerReload} className="eg-btn-secondary">
                Retry
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const categoryMeta = getCategoryMeta(event?.category);
  const derivedState = getDerivedEventState(event, referenceNowMs);
  const statusBadge = EVENT_STATUS_BADGE_MAP[derivedState] || {
    label: 'Unavailable',
    variant: 'neutral',
    dot: false,
  };
  const revenueDisplay =
    kpis.netConfirmedRevenue > 0 ? formatCurrency(kpis.netConfirmedRevenue) : '₹0';

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)]">
            Event Bookings Audit
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Review attendee reservations, ticket counts, cancellations, and confirmed revenue.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to={`/admin/events/${encodeURIComponent(id)}`} className="eg-btn-secondary">
            &larr; Back to Event
          </Link>
          <Link to="/admin/events" className="eg-btn-ghost">
            All Events
          </Link>
        </div>
      </div>

      {/* Event Summary Header */}
      {event && (
        <section className="eg-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <img
                src={categoryMeta.image}
                alt={categoryMeta.label}
                className="h-16 w-24 shrink-0 rounded-xl object-cover"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-[var(--color-text-primary)]">
                    {event.name}
                  </h3>
                  <StatusBadge
                    label={statusBadge.label}
                    variant={statusBadge.variant}
                    dot={statusBadge.dot}
                  />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-[var(--color-text-muted)]">
                    {event.eventCode}
                  </span>
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${categoryMeta.badgeColor}`}
                  >
                    {categoryMeta.label}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[var(--color-text-secondary)]">
                  {event.venue} &middot; {formatDateTime(event.startTime)} &middot;{' '}
                  {formatCurrency(event.ticketPrice)} per ticket
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-3 text-xs text-[var(--color-text-secondary)]">
              <p>
                Total Capacity:{' '}
                <strong className="text-[var(--color-text-primary)]">
                  {(event.totalSeats ?? 0).toLocaleString()}
                </strong>
              </p>
              <p className="mt-1">
                Remaining Seats:{' '}
                <strong className="text-[var(--color-primary)]">
                  {(event.availableSeats ?? 0).toLocaleString()}
                </strong>
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Audit KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="eg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            Total Bookings
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--color-text-primary)]">
            {kpis.totalBookings.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">All booking records</p>
        </div>

        <div className="eg-card border-emerald-200 bg-emerald-50/40 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
            Confirmed Tickets
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700">
            {kpis.confirmedTickets.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-emerald-700/80">Active confirmed reservations</p>
        </div>

        <div className="eg-card border-red-200 bg-red-50/40 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-800">
            Cancelled Tickets
          </p>
          <p className="mt-2 text-3xl font-extrabold text-red-700">
            {kpis.cancelledTickets.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-red-700/80">Cancelled / refunded tickets</p>
        </div>

        <div className="eg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            Net Confirmed Revenue
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--color-primary)]">
            {revenueDisplay}
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">Confirmed bookings only</p>
        </div>
      </div>

      {/* Audit Records Table */}
      <section className="eg-card overflow-hidden">
        <div className="border-b border-[var(--color-border)] p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-base font-bold text-[var(--color-text-primary)]">
                Booking Records
              </h3>
              <p className="text-xs text-[var(--color-text-muted)]">
                Showing {filteredBookings.length} of {bookings.length} bookings (read-only audit)
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div>
                <label htmlFor="audit-attendee-search" className="sr-only">
                  Search by attendee name, email, or booking ID
                </label>
                <input
                  id="audit-attendee-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search attendee name, email, or ID..."
                  className="eg-input py-2 text-xs sm:w-64"
                />
              </div>

              <div>
                <label htmlFor="audit-status-filter" className="sr-only">
                  Filter by booking status
                </label>
                <select
                  id="audit-status-filter"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="eg-input py-2 text-xs"
                >
                  {BOOKING_STATUS_FILTERS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {filteredBookings.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">
              {bookings.length === 0 ? 'No bookings yet' : 'No matching bookings found'}
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              {bookings.length === 0
                ? 'Bookings for this event will appear here once attendees reserve tickets.'
                : 'Try adjusting your attendee search or status filter.'}
            </p>
            {bookings.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                }}
                className="eg-btn-secondary mt-4 text-xs"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] divide-y divide-[var(--color-border)] text-left text-sm">
              <thead className="bg-[var(--color-bg)] text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                <tr>
                  <th scope="col" className="px-5 py-3.5">
                    Booking ID
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Attendee
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Tickets
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Unit Price
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Total Price
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Booked Date
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Cancelled Date
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Refund Status
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--color-border)] bg-[var(--color-surface)]">
                {filteredBookings.map((booking) => {
                  const isConfirmed = booking.status === 'CONFIRMED';
                  const attendeeName = booking.user?.name || 'Attendee unavailable';
                  const attendeeEmail = booking.user?.email || '—';

                  return (
                    <tr key={booking.id} className="hover:bg-[var(--color-bg)]/70">
                      <td className="whitespace-nowrap px-5 py-4 font-mono text-xs font-medium text-[var(--color-text-primary)]">
                        {booking.id}
                      </td>

                      <td className="px-4 py-4">
                        <p className="text-xs font-semibold text-[var(--color-text-primary)]">
                          {attendeeName}
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)]">{attendeeEmail}</p>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-[var(--color-text-primary)]">
                        {booking.ticketCount}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-[var(--color-text-secondary)]">
                        {formatCurrency(booking.unitPrice)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-[var(--color-text-primary)]">
                        {formatCurrency(booking.totalPrice)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-[var(--color-text-secondary)]">
                        {formatDateTime(booking.bookedAt)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <StatusBadge
                          label={booking.status}
                          variant={isConfirmed ? 'success' : 'error'}
                        />
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-[var(--color-text-secondary)]">
                        {booking.cancelledAt ? formatDateTime(booking.cancelledAt) : '—'}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4">
                        {booking.refundStatus ? (
                          <StatusBadge label={booking.refundStatus} variant="info" />
                        ) : (
                          <span className="text-xs text-[var(--color-text-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
