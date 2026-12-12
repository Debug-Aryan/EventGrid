import { useId, useRef, useState } from 'react';
import AlertBanner from '../common/AlertBanner';
import Spinner from '../common/Spinner';
import adminService from '../../services/adminService';
import { parseApiError } from '../../utils/errorParser';
import AdminModalShell from './AdminModalShell';

/**
 * Modal requiring a cancellation reason and confirming irreversible event cancellation.
 */
export default function CancelEventModal({ isOpen, event, onClose, onSuccess }) {
  const textareaId = useId();
  const textareaRef = useRef(null);
  const submittingRef = useRef(false);

  const [reason, setReason] = useState('');
  const [errorState, setErrorState] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const bookedSeats =
    event && typeof event.totalSeats === 'number' && typeof event.availableSeats === 'number'
      ? Math.max(0, event.totalSeats - event.availableSeats)
      : 0;

  const handleClose = () => {
    if (submittingRef.current || isSubmitting) {
      return;
    }
    setReason('');
    setErrorState(null);
    onClose?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || isSubmitting || !event) {
      return;
    }

    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setErrorState({ variant: 'error', message: 'Cancellation reason is required.' });
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorState(null);

    try {
      const cancelledEvent = await adminService.cancelEvent(event.id, trimmedReason);
      setReason('');
      onSuccess?.(cancelledEvent);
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
      title="Cancel Event?"
      onClose={handleClose}
      isLoading={isSubmitting}
      initialFocusRef={textareaRef}
    >
      {event && (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <AlertBanner
            variant="warning"
            message={`Cancelling ${event.name} (${event.eventCode}) is permanent. All confirmed bookings${
              bookedSeats > 0 ? ` (${bookedSeats.toLocaleString()} booked tickets)` : ''
            } will automatically be transitioned to CANCELLED and marked REFUNDED.`}
          />

          {errorState && (
            <AlertBanner
              variant={errorState.variant}
              message={errorState.message}
              onDismiss={() => setErrorState(null)}
            />
          )}

          <div>
            <label htmlFor={textareaId} className="eg-label">
              Cancellation Reason <span className="text-[var(--color-error)]">*</span>
            </label>
            <textarea
              ref={textareaRef}
              id={textareaId}
              rows={3}
              disabled={isSubmitting}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setErrorState(null);
              }}
              placeholder="e.g. Organizer request — venue scheduling conflict"
              className="eg-input resize-y"
            />
          </div>

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="eg-btn-secondary"
            >
              Keep Event
            </button>
            <button type="submit" disabled={isSubmitting} className="eg-btn-danger">
              {isSubmitting && <Spinner size="sm" />}
              <span>{isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}</span>
            </button>
          </div>
        </form>
      )}
    </AdminModalShell>
  );
}
