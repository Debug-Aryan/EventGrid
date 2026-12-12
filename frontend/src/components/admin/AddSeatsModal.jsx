import { useId, useRef, useState } from 'react';
import AlertBanner from '../common/AlertBanner';
import Spinner from '../common/Spinner';
import adminService from '../../services/adminService';
import { parseApiError } from '../../utils/errorParser';
import AdminModalShell from './AdminModalShell';

/**
 * Modal allowing an admin to atomically add seats to an active event.
 */
export default function AddSeatsModal({ isOpen, event, onClose, onSuccess }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const submittingRef = useRef(false);

  const [seatsInput, setSeatsInput] = useState('10');
  const [errorState, setErrorState] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const currentTotal = Number(event?.totalSeats) || 0;
  const currentAvailable = Number(event?.availableSeats) || 0;

  const trimmed = String(seatsInput).trim();
  const parsedSeats = Number(trimmed);
  const isValidQuantity =
    trimmed !== '' &&
    Number.isFinite(parsedSeats) &&
    Number.isInteger(parsedSeats) &&
    parsedSeats >= 1;

  const handleClose = () => {
    if (submittingRef.current || isSubmitting) {
      return;
    }
    setErrorState(null);
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || isSubmitting || !event) {
      return;
    }

    if (!isValidQuantity) {
      setErrorState({
        variant: 'error',
        message: 'Additional seats must be a whole number greater than or equal to 1.',
      });
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorState(null);

    try {
      const updatedEvent = await adminService.addSeats(event.id, parsedSeats);
      onSuccess?.(updatedEvent, parsedSeats);
      onClose?.();
    } catch (err) {
      const parsed = parseApiError(err);
      setErrorState({
        variant: parsed.isRateLimited ? 'warning' : 'error',
        message: parsed.message,
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AdminModalShell
      isOpen={isOpen}
      title="Add Seats to Event"
      onClose={handleClose}
      isLoading={isSubmitting}
      initialFocusRef={inputRef}
    >
      {event && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <p className="text-sm text-[var(--color-text-secondary)]">
            Increase capacity for{' '}
            <strong className="text-[var(--color-text-primary)]">{event.name}</strong>{' '}
            <span className="font-mono text-xs text-[var(--color-text-muted)]">
              ({event.eventCode})
            </span>
            .
          </p>

          {errorState && (
            <AlertBanner
              variant={errorState.variant}
              message={errorState.message}
              onDismiss={() => setErrorState(null)}
            />
          )}

          <div>
            <label htmlFor={inputId} className="eg-label">
              Additional Seats <span className="text-[var(--color-error)]">*</span>
            </label>
            <input
              ref={inputRef}
              id={inputId}
              type="number"
              min="1"
              step="1"
              disabled={isSubmitting}
              value={seatsInput}
              onChange={(e) => {
                setSeatsInput(e.target.value);
                setErrorState(null);
              }}
              className="eg-input"
            />
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">Minimum 1 whole seat.</p>
          </div>

          <dl className="space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-[var(--color-text-muted)]">Current Total Seats</dt>
              <dd className="font-semibold text-[var(--color-text-primary)]">
                {currentTotal.toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-text-muted)]">Current Available Seats</dt>
              <dd className="font-semibold text-[var(--color-text-primary)]">
                {currentAvailable.toLocaleString()}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-text-muted)]">Additional Seats</dt>
              <dd className="font-semibold text-[var(--color-primary)]">
                {isValidQuantity ? `+${parsedSeats.toLocaleString()}` : '—'}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[var(--color-border)] pt-2">
              <dt className="font-semibold text-[var(--color-text-primary)]">New Total Capacity</dt>
              <dd className="font-bold text-[var(--color-text-primary)]">
                {isValidQuantity ? (currentTotal + parsedSeats).toLocaleString() : '—'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="font-semibold text-[var(--color-text-primary)]">
                New Available Capacity
              </dt>
              <dd className="font-bold text-[var(--color-success)]">
                {isValidQuantity ? (currentAvailable + parsedSeats).toLocaleString() : '—'}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="eg-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !isValidQuantity}
              className="eg-btn-primary"
            >
              {isSubmitting && <Spinner size="sm" />}
              <span>{isSubmitting ? 'Adding seats...' : 'Add Seats'}</span>
            </button>
          </div>
        </form>
      )}
    </AdminModalShell>
  );
}
