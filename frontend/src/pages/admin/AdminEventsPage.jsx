import axios from 'axios';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AddSeatsModal from '../../components/admin/AddSeatsModal';
import CancelEventModal from '../../components/admin/CancelEventModal';
import DeleteEventModal from '../../components/admin/DeleteEventModal';
import AlertBanner from '../../components/common/AlertBanner';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../hooks/useToast';
import eventService from '../../services/eventService';
import { EVENT_CATEGORIES, getCategoryMeta } from '../../utils/categoryAssets';
import { parseApiError } from '../../utils/errorParser';
import { canAdminModifyEvent, EVENT_STATES, getDerivedEventState } from '../../utils/eventStatus';
import {
  calculateSeatAvailabilityPercentage,
  formatCurrency,
  formatDateTime,
} from '../../utils/formatters';

const CATEGORY_LIST = Object.values(EVENT_CATEGORIES);
const MONGO_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

const STATUS_BADGE_MAP = Object.freeze({
  [EVENT_STATES.OPEN]: { label: 'Upcoming', variant: 'success', dot: false },
  [EVENT_STATES.ONGOING]: { label: 'Ongoing', variant: 'info', dot: true },
  [EVENT_STATES.SOLD_OUT]: { label: 'Sold Out', variant: 'warning', dot: false },
  [EVENT_STATES.CANCELLED]: { label: 'Cancelled', variant: 'error', dot: false },
  [EVENT_STATES.COMPLETED]: { label: 'Completed', variant: 'neutral', dot: false },
});

const FILTERABLE_STATUSES = Object.freeze([
  { value: EVENT_STATES.OPEN, label: 'Upcoming' },
  { value: EVENT_STATES.ONGOING, label: 'Ongoing' },
  { value: EVENT_STATES.SOLD_OUT, label: 'Sold Out' },
]);

export default function AdminEventsPage() {
  const navigate = useNavigate();
  const { success: showSuccessToast } = useToast();

  const [events, setEvents] = useState([]);
  const [referenceNowMs, setReferenceNowMs] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [lookupId, setLookupId] = useState('');
  const [lookupError, setLookupError] = useState('');

  const [activeModal, setActiveModal] = useState({ type: null, event: null });

  const fetchIdRef = useRef(0);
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

    async function loadEvents() {
      setIsLoading(true);
      setLoadError(null);

      try {
        const result = await eventService.listEvents({ signal: controller.signal });
        if (!isMountedRef.current || currentFetchId !== fetchIdRef.current) {
          return;
        }
        setEvents(result);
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

    loadEvents();

    return () => {
      controller.abort();
    };
  }, [reloadToken]);

  const kpis = useMemo(() => {
    let activeEvents = 0;
    let totalCapacity = 0;
    let bookedSeats = 0;
    let remainingSeats = 0;

    for (const evt of events) {
      const state = getDerivedEventState(evt, referenceNowMs);
      if (
        state === EVENT_STATES.OPEN ||
        state === EVENT_STATES.ONGOING ||
        state === EVENT_STATES.SOLD_OUT
      ) {
        activeEvents += 1;
      }

      const total = Number(evt.totalSeats);
      const available = Number(evt.availableSeats);
      if (Number.isFinite(total) && total > 0) {
        totalCapacity += total;
        if (Number.isFinite(available) && available >= 0) {
          const safeAvailable = Math.min(available, total);
          remainingSeats += safeAvailable;
          bookedSeats += Math.max(0, total - safeAvailable);
        }
      }
    }

    return { activeEvents, totalCapacity, bookedSeats, remainingSeats };
  }, [events, referenceNowMs]);

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return events.filter((evt) => {
      if (categoryFilter && evt.category !== categoryFilter) {
        return false;
      }

      if (statusFilter && getDerivedEventState(evt, referenceNowMs) !== statusFilter) {
        return false;
      }

      if (query) {
        const nameMatch = String(evt.name || '')
          .toLowerCase()
          .includes(query);
        const codeMatch = String(evt.eventCode || '')
          .toLowerCase()
          .includes(query);
        if (!nameMatch && !codeMatch) {
          return false;
        }
      }

      return true;
    });
  }, [events, searchQuery, categoryFilter, statusFilter, referenceNowMs]);

  const handleLookupNavigate = (targetSuffix = '') => {
    const trimmed = lookupId.trim();
    if (!trimmed) {
      setLookupError('Please enter an event ID.');
      return;
    }
    if (!MONGO_ID_PATTERN.test(trimmed)) {
      setLookupError('Invalid event ID format. Enter a 24-character MongoDB ObjectId.');
      return;
    }
    setLookupError('');
    navigate(`/admin/events/${encodeURIComponent(trimmed)}${targetSuffix}`);
  };

  const handleAddSeatsSuccess = (updatedEvent, addedCount) => {
    showSuccessToast(`Added ${addedCount} seats to ${updatedEvent?.name || 'event'}.`);
    triggerReload();
  };

  const handleCancelEventSuccess = (cancelledEvent) => {
    showSuccessToast(
      `Event "${cancelledEvent?.name || ''}" cancelled and confirmed bookings refunded.`
    );
    triggerReload();
  };

  const handleDeleteEventSuccess = (deletedEvent) => {
    showSuccessToast(`Event "${deletedEvent?.name || ''}" permanently deleted.`);
    triggerReload();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)]">
            Events Management
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Manage published events, ticket inventory, cancellations, and booking audits.
          </p>
        </div>

        <Link to="/admin/events/new" className="eg-btn-primary shrink-0">
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
          </svg>
          <span>Create New Event</span>
        </Link>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="eg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            Active Events
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--color-text-primary)]">
            {isLoading ? '—' : kpis.activeEvents.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">Published non-ended events</p>
        </div>

        <div className="eg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            Total Capacity
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--color-text-primary)]">
            {isLoading ? '—' : kpis.totalCapacity.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            Combined active seat capacity
          </p>
        </div>

        <div className="eg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            Booked Seats
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--color-primary)]">
            {isLoading ? '—' : kpis.bookedSeats.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">Tickets currently reserved</p>
        </div>

        <div className="eg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            Remaining Seats
          </p>
          <p className="mt-2 text-3xl font-extrabold text-[var(--color-success)]">
            {isLoading ? '—' : kpis.remainingSeats.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">Available inventory</p>
        </div>
      </div>

      {/* Direct Event ID Lookup (for Cancelled / Completed events excluded from GET /api/events) */}
      <section className="eg-card p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <h3 className="text-sm font-bold text-[var(--color-text-primary)]">
              Lookup Event by ID
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
              Public event listings exclude cancelled and completed events. Enter any event ID to
              open its management or booking audit page directly.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLookupNavigate('');
            }}
            className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-lg"
          >
            <div className="flex-1">
              <label htmlFor="admin-event-id-lookup" className="sr-only">
                Event ID
              </label>
              <input
                id="admin-event-id-lookup"
                type="text"
                value={lookupId}
                onChange={(e) => {
                  setLookupId(e.target.value);
                  if (lookupError) {
                    setLookupError('');
                  }
                }}
                placeholder="Enter 24-char Event ID..."
                aria-invalid={Boolean(lookupError)}
                className={`eg-input font-mono text-xs ${
                  lookupError ? 'border-[var(--color-error)]' : ''
                }`.trim()}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="eg-btn-primary shrink-0 py-2 text-xs">
                Manage Event
              </button>
              <button
                type="button"
                onClick={() => handleLookupNavigate('/bookings')}
                className="eg-btn-secondary shrink-0 py-2 text-xs"
              >
                View Bookings
              </button>
            </div>
          </form>
        </div>

        {lookupError && (
          <p role="alert" className="mt-2 text-xs font-medium text-[var(--color-error)]">
            {lookupError}
          </p>
        )}
      </section>

      {/* Events Table Section */}
      <section className="eg-card overflow-hidden">
        <div className="border-b border-[var(--color-border)] p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-base font-bold text-[var(--color-text-primary)]">
                Published Active Events
              </h3>
              <p className="text-xs text-[var(--color-text-muted)]">
                Showing {filteredEvents.length} of {events.length} active events
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:w-auto">
              <div>
                <label htmlFor="admin-events-search" className="sr-only">
                  Search by name or event code
                </label>
                <input
                  id="admin-events-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name or code..."
                  className="eg-input py-2 text-xs"
                />
              </div>

              <div>
                <label htmlFor="admin-events-category" className="sr-only">
                  Filter by category
                </label>
                <select
                  id="admin-events-category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="eg-input py-2 text-xs"
                >
                  <option value="">All Categories</option>
                  {CATEGORY_LIST.map((cat) => (
                    <option key={cat} value={cat}>
                      {getCategoryMeta(cat).label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="admin-events-status" className="sr-only">
                  Filter by status
                </label>
                <select
                  id="admin-events-status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="eg-input py-2 text-xs"
                >
                  <option value="">All Statuses</option>
                  {FILTERABLE_STATUSES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {isLoading && (
          <div className="flex min-h-[240px] items-center justify-center p-8">
            <Spinner size="lg" label="Loading admin events..." />
          </div>
        )}

        {!isLoading && loadError && (
          <div className="p-6">
            <AlertBanner
              variant="error"
              title="Failed to load events"
              message={loadError.message}
            />
            <button type="button" onClick={triggerReload} className="eg-btn-primary mt-4">
              Retry
            </button>
          </div>
        )}

        {!isLoading && !loadError && filteredEvents.length === 0 && (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-[var(--color-text-primary)]">
              {events.length === 0
                ? 'No active published events found.'
                : 'No matching events found.'}
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              {events.length === 0
                ? 'Create a new event or look up an existing event by ID above.'
                : 'Try adjusting your search or filter selections.'}
            </p>
            {events.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('');
                  setStatusFilter('');
                }}
                className="eg-btn-secondary mt-4 text-xs"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}

        {!isLoading && !loadError && filteredEvents.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] divide-y divide-[var(--color-border)] text-left text-sm">
              <thead className="bg-[var(--color-bg)] text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                <tr>
                  <th scope="col" className="px-5 py-3.5">
                    Event
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Venue
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Start Date
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Price
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Capacity
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Available
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--color-border)] bg-[var(--color-surface)]">
                {filteredEvents.map((evt) => {
                  const categoryMeta = getCategoryMeta(evt.category);
                  const derivedState = getDerivedEventState(evt, referenceNowMs);
                  const statusBadge = STATUS_BADGE_MAP[derivedState] || {
                    label: 'Unavailable',
                    variant: 'neutral',
                    dot: false,
                  };
                  const canModify = canAdminModifyEvent(evt, referenceNowMs);

                  const totalSeats = Number(evt.totalSeats) || 0;
                  const availableSeats = Math.max(
                    0,
                    Math.min(Number(evt.availableSeats) || 0, totalSeats)
                  );
                  const bookedSeats = Math.max(0, totalSeats - availableSeats);
                  const availPct = calculateSeatAvailabilityPercentage(availableSeats, totalSeats);
                  const bookedPct = totalSeats > 0 ? 100 - availPct : 0;

                  return (
                    <tr key={evt.id} className="transition-colors hover:bg-[var(--color-bg)]/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={categoryMeta.image}
                            alt={categoryMeta.label}
                            className="h-11 w-14 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/admin/events/${encodeURIComponent(evt.id)}`}
                              className="block truncate font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)]"
                            >
                              {evt.name}
                            </Link>
                            <div className="mt-1 flex items-center gap-2">
                              <span className="font-mono text-xs text-[var(--color-text-muted)]">
                                {evt.eventCode}
                              </span>
                              <span
                                className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${categoryMeta.badgeColor}`}
                              >
                                {categoryMeta.label}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="max-w-[180px] truncate px-4 py-4 text-xs text-[var(--color-text-secondary)]">
                        {evt.venue}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-xs text-[var(--color-text-secondary)]">
                        {formatDateTime(evt.startTime)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-[var(--color-text-primary)]">
                        {formatCurrency(evt.ticketPrice)}
                      </td>

                      <td className="px-4 py-4">
                        <div className="w-32">
                          <p className="text-xs font-medium text-[var(--color-text-primary)]">
                            {bookedSeats.toLocaleString()} / {totalSeats.toLocaleString()} booked
                          </p>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                            <div
                              style={{ width: `${bookedPct}%` }}
                              className="h-full rounded-full bg-[var(--color-primary)]"
                            />
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 font-semibold text-[var(--color-text-primary)]">
                        {availableSeats.toLocaleString()}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4">
                        <StatusBadge
                          label={statusBadge.label}
                          variant={statusBadge.variant}
                          dot={statusBadge.dot}
                        />
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            to={`/admin/events/${encodeURIComponent(evt.id)}`}
                            className="rounded-lg border border-[var(--color-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]"
                          >
                            Edit
                          </Link>

                          <button
                            type="button"
                            disabled={!canModify}
                            onClick={() => setActiveModal({ type: 'addSeats', event: evt })}
                            className="rounded-lg border border-[var(--color-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary-light)] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            Add Seats
                          </button>

                          <Link
                            to={`/admin/events/${encodeURIComponent(evt.id)}/bookings`}
                            className="rounded-lg border border-[var(--color-border)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)]"
                          >
                            Bookings
                          </Link>

                          <button
                            type="button"
                            disabled={!canModify}
                            onClick={() => setActiveModal({ type: 'cancel', event: evt })}
                            className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            Cancel
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveModal({ type: 'delete', event: evt })}
                            className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-medium text-[var(--color-error)] hover:bg-red-100"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AddSeatsModal
        key={`add-${activeModal.event?.id || 'none'}`}
        isOpen={activeModal.type === 'addSeats'}
        event={activeModal.event}
        onClose={() => setActiveModal({ type: null, event: null })}
        onSuccess={handleAddSeatsSuccess}
      />

      <CancelEventModal
        key={`cancel-${activeModal.event?.id || 'none'}`}
        isOpen={activeModal.type === 'cancel'}
        event={activeModal.event}
        onClose={() => setActiveModal({ type: null, event: null })}
        onSuccess={handleCancelEventSuccess}
      />

      <DeleteEventModal
        key={`delete-${activeModal.event?.id || 'none'}`}
        isOpen={activeModal.type === 'delete'}
        event={activeModal.event}
        onClose={() => setActiveModal({ type: null, event: null })}
        onSuccess={handleDeleteEventSuccess}
      />
    </div>
  );
}
