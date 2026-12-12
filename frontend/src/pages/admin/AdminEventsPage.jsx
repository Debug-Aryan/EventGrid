import axios from 'axios';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import AddSeatsModal from '../../components/admin/AddSeatsModal';
import CancelEventModal from '../../components/admin/CancelEventModal';
import DeleteEventModal from '../../components/admin/DeleteEventModal';
import AlertBanner from '../../components/common/AlertBanner';
import CustomSelect from '../../components/common/CustomSelect';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../hooks/useToast';
import adminService from '../../services/adminService';
import { EVENT_CATEGORIES, getCategoryMeta, getEventCategoryMeta } from '../../utils/categoryAssets';
import { parseApiError } from '../../utils/errorParser';
import { canAdminModifyEvent, EVENT_STATES, getDerivedEventState } from '../../utils/eventStatus';
import {
  calculateSeatAvailabilityPercentage,
  formatCurrency,
  formatDateTime,
} from '../../utils/formatters';

const CATEGORY_LIST = Object.values(EVENT_CATEGORIES);
const MAX_EVENT_NAME_LENGTH = 28;

const STATUS_BADGE_MAP = Object.freeze({
  [EVENT_STATES.OPEN]: { label: 'Upcoming', variant: 'success', dot: false },
  [EVENT_STATES.ONGOING]: { label: 'Ongoing', variant: 'info', dot: true },
  [EVENT_STATES.SOLD_OUT]: { label: 'Sold Out', variant: 'warning', dot: false },
  [EVENT_STATES.CANCELLED]: { label: 'Cancelled', variant: 'error', dot: false },
  [EVENT_STATES.COMPLETED]: { label: 'Past', variant: 'neutral', dot: false },
});

const FILTERABLE_STATUSES = Object.freeze([
  { value: EVENT_STATES.OPEN, label: 'Upcoming' },
  { value: EVENT_STATES.ONGOING, label: 'Ongoing' },
  { value: EVENT_STATES.SOLD_OUT, label: 'Sold Out' },
  { value: EVENT_STATES.COMPLETED, label: 'Past' },
  { value: EVENT_STATES.CANCELLED, label: 'Cancelled' },
]);

const CATEGORY_FILTER_OPTIONS = Object.freeze([
  { value: '', label: 'All Categories' },
  ...CATEGORY_LIST.map((cat) => ({
    value: cat,
    label: getCategoryMeta(cat).label,
  })),
]);

const STATUS_FILTER_OPTIONS = Object.freeze([
  { value: '', label: 'All Statuses' },
  ...FILTERABLE_STATUSES,
]);

function formatTruncatedEventName(name) {
  const text = typeof name === 'string' ? name.trim() : '';
  if (!text) {
    return 'Untitled Event';
  }
  if (text.length <= MAX_EVENT_NAME_LENGTH) {
    return text;
  }
  return `${text.slice(0, MAX_EVENT_NAME_LENGTH).trimEnd()}...`;
}

export default function AdminEventsPage() {
  const { success: showSuccessToast } = useToast();

  const [events, setEvents] = useState([]);
  const [referenceNowMs, setReferenceNowMs] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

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
        const result = await adminService.listAllEvents({ signal: controller.signal });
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
            Manage published events, ticket inventory, cancellations, and past event records.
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

      {/* Events Table Section */}
      <section className="eg-card">
        <div className="rounded-t-xl border-b border-[var(--color-border)] p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-base font-bold text-[var(--color-text-primary)]">
                Published &amp; Past Events
              </h3>
              <p className="text-xs text-[var(--color-text-muted)]">
                Showing {filteredEvents.length} of {events.length} events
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
                <CustomSelect
                  id="admin-events-category"
                  value={categoryFilter}
                  options={CATEGORY_FILTER_OPTIONS}
                  onChange={setCategoryFilter}
                  size="sm"
                  ariaLabel="Filter by category"
                  className="sm:min-w-[150px]"
                />
              </div>

              <div>
                <label htmlFor="admin-events-status" className="sr-only">
                  Filter by status
                </label>
                <CustomSelect
                  id="admin-events-status"
                  value={statusFilter}
                  options={STATUS_FILTER_OPTIONS}
                  onChange={setStatusFilter}
                  size="sm"
                  ariaLabel="Filter by status"
                  className="sm:min-w-[140px]"
                />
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
              {events.length === 0 ? 'No events found.' : 'No matching events found.'}
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
              {events.length === 0
                ? 'Create a new event to get started.'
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
          <div className="overflow-x-auto rounded-b-xl">
            <table className="w-full min-w-[920px] divide-y divide-[var(--color-border)] text-sm">
              <thead className="bg-[var(--color-bg)] text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                <tr>
                  <th scope="col" className="px-5 py-3.5 text-center">
                    Event
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    Start Date
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    End Date
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    Price
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    Capacity
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    Available
                  </th>
                  <th scope="col" className="px-4 py-3.5 text-center">
                    Status
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[var(--color-border)] bg-[var(--color-surface)]">
                {filteredEvents.map((evt) => {
                  const categoryMeta = getEventCategoryMeta(evt);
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
                      <td className="px-5 py-4 text-left">
                        <div className="flex items-center gap-3">
                          <img
                            src={categoryMeta.image}
                            alt={categoryMeta.label}
                            className="h-11 w-14 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/admin/events/${encodeURIComponent(evt.id)}`}
                              title={evt.name}
                              className="block font-semibold text-[var(--color-text-primary)] hover:text-[var(--color-primary)]"
                            >
                              {formatTruncatedEventName(evt.name)}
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

                      <td className="whitespace-nowrap px-4 py-4 text-center text-xs text-[var(--color-text-secondary)]">
                        {formatDateTime(evt.startTime)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-center text-xs text-[var(--color-text-secondary)]">
                        {formatDateTime(evt.endTime)}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-center font-semibold text-[var(--color-text-primary)]">
                        {formatCurrency(evt.ticketPrice)}
                      </td>

                      <td className="px-4 py-4">
                        <div className="mx-auto w-32 text-center">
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

                      <td className="whitespace-nowrap px-4 py-4 text-center font-semibold text-[var(--color-text-primary)]">
                        {availableSeats.toLocaleString()}
                      </td>

                      <td className="whitespace-nowrap px-4 py-4 text-center">
                        <StatusBadge
                          label={statusBadge.label}
                          variant={statusBadge.variant}
                          dot={statusBadge.dot}
                        />
                      </td>

                      <td className="px-5 py-4 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <Link
                            to={`/admin/events/${encodeURIComponent(evt.id)}`}
                            title="Edit event"
                            aria-label={`Edit ${evt.name || 'event'}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-primary)]"
                          >
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path d="M5.433 13.917l1.262-3.155A4 4 0 017.58 9.42l6.92-6.918a2.121 2.121 0 013 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 01-.65-.65z" />
                              <path d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0010 3H4.75A2.75 2.75 0 002 5.75v9.5A2.75 2.75 0 004.75 18h9.5A2.75 2.75 0 0017 15.25V10a.75.75 0 00-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5z" />
                            </svg>
                          </Link>

                          <button
                            type="button"
                            disabled={!canModify}
                            onClick={() => setActiveModal({ type: 'addSeats', event: evt })}
                            title="Add seats"
                            aria-label={`Add seats to ${evt.name || 'event'}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary-light)] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            disabled={!canModify}
                            onClick={() => setActiveModal({ type: 'cancel', event: evt })}
                            title="Cancel event"
                            aria-label={`Cancel ${evt.name || 'event'}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-700 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path
                                fillRule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </button>

                          <button
                            type="button"
                            onClick={() => setActiveModal({ type: 'delete', event: evt })}
                            title="Delete event"
                            aria-label={`Delete ${evt.name || 'event'}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[var(--color-error)] transition-colors hover:bg-red-100"
                          >
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 20 20"
                              fill="currentColor"
                              aria-hidden="true"
                            >
                              <path
                                fillRule="evenodd"
                                d="M8.75 1A2.75 2.75 0 006 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 10.23 1.482l.149-.022.841 10.518A2.75 2.75 0 007.596 19h4.807a2.75 2.75 0 002.742-2.53l.841-10.52.149.023a.75.75 0 00.23-1.482A41.03 41.03 0 0014 4.193V3.75A2.75 2.75 0 0011.25 1h-2.5zM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C8.327 4.025 9.16 4 10 4zM8.58 7.72a.75.75 0 00-1.5.06l.3 7.5a.75.75 0 101.5-.06l-.3-7.5zm4.34.06a.75.75 0 10-1.5-.06l-.3 7.5a.75.75 0 101.5.06l.3-7.5z"
                                clipRule="evenodd"
                              />
                            </svg>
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
