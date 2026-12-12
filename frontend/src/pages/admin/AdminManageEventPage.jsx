import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AddSeatsModal from '../../components/admin/AddSeatsModal';
import CancelEventModal from '../../components/admin/CancelEventModal';
import DeleteEventModal from '../../components/admin/DeleteEventModal';
import EventForm from '../../components/admin/EventForm';
import AlertBanner from '../../components/common/AlertBanner';
import Spinner from '../../components/common/Spinner';
import StatusBadge from '../../components/common/StatusBadge';
import { useToast } from '../../hooks/useToast';
import adminService from '../../services/adminService';
import eventService from '../../services/eventService';
import { getEventCategoryMeta } from '../../utils/categoryAssets';
import { parseApiError } from '../../utils/errorParser';
import { canAdminModifyEvent, EVENT_STATES, getDerivedEventState } from '../../utils/eventStatus';
import {
  calculateSeatAvailabilityPercentage,
  formatCurrency,
  formatDateTime,
} from '../../utils/formatters';

const STATUS_BADGE_MAP = Object.freeze({
  [EVENT_STATES.OPEN]: { label: 'Upcoming', variant: 'success', dot: false },
  [EVENT_STATES.ONGOING]: { label: 'Ongoing', variant: 'info', dot: true },
  [EVENT_STATES.SOLD_OUT]: { label: 'Sold Out', variant: 'warning', dot: false },
  [EVENT_STATES.CANCELLED]: { label: 'Cancelled', variant: 'error', dot: false },
  [EVENT_STATES.COMPLETED]: { label: 'Completed', variant: 'neutral', dot: false },
});

export default function AdminManageEventPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success: showSuccessToast } = useToast();

  const [event, setEvent] = useState(null);
  const [referenceNowMs, setReferenceNowMs] = useState(() => Date.now());
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [isAddSeatsOpen, setIsAddSeatsOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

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

    async function loadEvent() {
      setEvent(null);
      setIsLoading(true);
      setLoadError(null);

      try {
        const fetched = await eventService.getEventById(id, { signal: controller.signal });
        if (!isMountedRef.current || currentRequestId !== requestIdRef.current) {
          return;
        }
        if (!fetched) {
          setLoadError({ message: 'Event not found.', statusCode: 404 });
          return;
        }
        setEvent(fetched);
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

    loadEvent();

    return () => {
      controller.abort();
    };
  }, [id, reloadToken]);

  const refreshEventSilently = useCallback(async () => {
    const activeReq = requestIdRef.current;
    try {
      const updated = await eventService.getEventById(id);
      if (isMountedRef.current && updated && activeReq === requestIdRef.current) {
        setEvent(updated);
        setReferenceNowMs(Date.now());
      }
    } catch {
      // Keep current event state if background refresh fails
    }
  }, [id]);

  const handleUpdateEvent = async (dirtyPayload) => {
    const updated = await adminService.updateEvent(event.id, dirtyPayload);
    if (isMountedRef.current && updated) {
      setEvent(updated);
      setReferenceNowMs(Date.now());
    }
    showSuccessToast('Event updated successfully.');
    await refreshEventSilently();
  };

  const handleAddSeatsSuccess = (updatedEvent, addedCount) => {
    if (isMountedRef.current && updatedEvent) {
      setEvent(updatedEvent);
      setReferenceNowMs(Date.now());
    }
    showSuccessToast(
      `Added ${addedCount} seats. Total capacity is now ${updatedEvent?.totalSeats}.`
    );
  };

  const handleCancelEventSuccess = (cancelledEvent) => {
    if (isMountedRef.current && cancelledEvent) {
      setEvent(cancelledEvent);
      setReferenceNowMs(Date.now());
    }
    showSuccessToast('Event cancelled and confirmed bookings marked as refunded.');
  };

  const handleDeleteEventSuccess = () => {
    showSuccessToast('Event permanently deleted.');
    navigate('/admin/events', { replace: true });
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl">
        <div className="eg-card flex min-h-[320px] items-center justify-center p-8">
          <Spinner size="lg" label="Loading event management details..." />
        </div>
      </div>
    );
  }

  if (loadError || !event) {
    const isNotFound = loadError?.statusCode === 404 || loadError?.statusCode === 400;
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="eg-card p-6 sm:p-8">
          <AlertBanner
            variant="error"
            title={isNotFound ? 'Event Unavailable' : 'Failed to Load Event'}
            message={loadError?.message || 'Unable to load event.'}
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

  const categoryMeta = getEventCategoryMeta(event);
  const derivedState = getDerivedEventState(event, referenceNowMs);
  const statusBadge = STATUS_BADGE_MAP[derivedState] || {
    label: 'Unavailable',
    variant: 'neutral',
    dot: false,
  };
  const canModify = canAdminModifyEvent(event, referenceNowMs);

  const totalSeats = Number(event.totalSeats) || 0;
  const availableSeats = Math.max(0, Math.min(Number(event.availableSeats) || 0, totalSeats));
  const bookedSeats = Math.max(0, totalSeats - availableSeats);
  const availPct = calculateSeatAvailabilityPercentage(availableSeats, totalSeats);
  const occupancyPct = totalSeats > 0 ? 100 - availPct : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--color-text-primary)]">
            Manage Event
          </h2>
          <StatusBadge
            label={statusBadge.label}
            variant={statusBadge.variant}
            dot={statusBadge.dot}
            size="md"
          />
        </div>

        <Link to="/admin/events" className="eg-btn-secondary shrink-0">
          &larr; Back to Events
        </Link>
      </div>

      {/* Summary Banner Card */}
      <section className="eg-card rounded-2xl p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <img
              src={categoryMeta.image}
              alt={categoryMeta.label}
              className="h-16 w-24 shrink-0 rounded-xl object-cover"
            />
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-[var(--color-text-primary)]">{event.name}</h3>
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
                {formatCurrency(event.ticketPrice)}
              </p>
            </div>
          </div>

          <div className="w-full max-w-xs space-y-2">
            <div className="flex justify-between text-xs text-[var(--color-text-secondary)]">
              <span>
                Booked: <strong className="text-[var(--color-text-primary)]">{bookedSeats}</strong>
              </span>
              <span>
                Available: <strong className="text-[var(--color-primary)]">{availableSeats}</strong>{' '}
                / {totalSeats}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
              <div
                style={{ width: `${occupancyPct}%` }}
                className="h-full rounded-full bg-[var(--color-primary)]"
              />
            </div>
            <p className="text-right text-[11px] text-[var(--color-text-muted)]">
              {occupancyPct}% occupancy
            </p>
          </div>
        </div>
      </section>

      {/* Lifecycle Lock Banner */}
      {!canModify && (
        <AlertBanner
          variant={derivedState === EVENT_STATES.CANCELLED ? 'error' : 'info'}
          title={`Read-Only Lifecycle (${statusBadge.label})`}
          message={
            derivedState === EVENT_STATES.CANCELLED
              ? 'This event has been cancelled. Editing, seat additions, and cancellation actions are permanently disabled.'
              : 'This event has completed. Editing, seat additions, and cancellation actions are disabled.'
          }
        />
      )}

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Edit Details Form */}
        <section className="eg-card rounded-2xl p-6 lg:col-span-2">
          <div className="mb-5 border-b border-[var(--color-border)] pb-4">
            <h3 className="text-base font-bold text-[var(--color-text-primary)]">
              Event Information
            </h3>
            <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
              Only modified fields are transmitted to the backend when saving changes.
            </p>
          </div>

          <EventForm
            key={`${event.id}-${event.updatedAt || ''}-${event.totalSeats}-${event.availableSeats}`}
            mode="edit"
            initialEvent={event}
            disabled={!canModify}
            onSubmit={handleUpdateEvent}
          />
        </section>

        {/* Right Sidebar: Inventory + Actions */}
        <aside className="space-y-6 lg:col-span-1">
          {/* Ticket Inventory */}
          <div className="eg-card rounded-2xl p-6">
            <h3 className="text-base font-bold text-[var(--color-text-primary)]">
              Ticket Inventory
            </h3>

            <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-center">
              <div>
                <dt className="text-[11px] text-[var(--color-text-muted)]">Total</dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--color-text-primary)]">
                  {totalSeats.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--color-text-muted)]">Booked</dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--color-primary)]">
                  {bookedSeats.toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[var(--color-text-muted)]">Available</dt>
                <dd className="mt-0.5 text-base font-bold text-[var(--color-success)]">
                  {availableSeats.toLocaleString()}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              disabled={!canModify}
              onClick={() => setIsAddSeatsOpen(true)}
              className="eg-btn-primary mt-4 w-full"
            >
              Add More Seats
            </button>
            <p className="mt-2 text-xs text-[var(--color-text-muted)]">
              Total capacity cannot be reduced below {bookedSeats.toLocaleString()} confirmed booked
              tickets.
            </p>
          </div>

          {/* Event Actions & Danger Zone */}
          <div className="eg-card rounded-2xl p-6">
            <h3 className="text-base font-bold text-[var(--color-text-primary)]">Event Actions</h3>

            <div className="mt-4 space-y-3">
              <Link
                to={`/admin/events/${encodeURIComponent(event.id)}/bookings`}
                className="eg-btn-secondary w-full"
              >
                View Event Bookings
              </Link>

              <div className="border-t border-[var(--color-border)] pt-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-error)]">
                  Danger Zone
                </p>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={!canModify}
                    onClick={() => setIsCancelModalOpen(true)}
                    className="w-full rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel Event
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDeleteModalOpen(true)}
                    className="eg-btn-danger w-full"
                  >
                    Delete Event
                  </button>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    Permanent deletion is allowed only when lifetime bookings equal zero.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <AddSeatsModal
        key={`manage-add-${event.id}-${event.totalSeats}`}
        isOpen={isAddSeatsOpen}
        event={event}
        onClose={() => setIsAddSeatsOpen(false)}
        onSuccess={handleAddSeatsSuccess}
      />

      <CancelEventModal
        key={`manage-cancel-${event.id}`}
        isOpen={isCancelModalOpen}
        event={event}
        onClose={() => setIsCancelModalOpen(false)}
        onSuccess={handleCancelEventSuccess}
      />

      <DeleteEventModal
        key={`manage-delete-${event.id}`}
        isOpen={isDeleteModalOpen}
        event={event}
        onClose={() => setIsDeleteModalOpen(false)}
        onSuccess={handleDeleteEventSuccess}
      />
    </div>
  );
}
