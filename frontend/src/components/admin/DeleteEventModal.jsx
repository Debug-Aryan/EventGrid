import { useRef, useState } from 'react';
import AlertBanner from '../common/AlertBanner';
import Spinner from '../common/Spinner';
import adminService from '../../services/adminService';
import { parseApiError } from '../../utils/errorParser';
import AdminModalShell from './AdminModalShell';

/**
 * Modal confirming permanent event deletion and surfacing backend 409 booking-history blocks.
 */
export default function DeleteEventModal({ isOpen, event, onClose, onSuccess }) {
  const cancelBtnRef = useRef(null);
  const submittingRef = useRef(false);

  const [errorState, setErrorState] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClose = () => {
    if (submittingRef.current || isSubmitting) {
      return;
    }
    setErrorState(null);
    onClose?.();
  };

  const handleDelete = async () => {
    if (submittingRef.current || isSubmitting || !event) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setErrorState(null);

    try {
      await adminService.deleteEvent(event.id);
      onSuccess?.(event);
      onClose?.();
    } catch (err) {
      const parsed = parseApiError(err);
      setErrorState({
        variant: parsed.isRateLimited ? 'warning' : 'error',
        title: parsed.isRateLimited ? 'Rate Limit Reached' : 'Cannot delete event',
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
      title="Delete Event?"
      onClose={handleClose}
      isLoading={isSubmitting}
      initialFocusRef={cancelBtnRef}
    >
      {event && (
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
            You are about to permanently delete{' '}
            <strong className="text-[var(--color-text-primary)]">{event.name}</strong>{' '}
            <span className="font-mono text-xs text-[var(--color-text-muted)]">
              ({event.eventCode})
            </span>
            . This action cannot be undone and is permitted only when the event has zero lifetime
            bookings (confirmed or cancelled).
          </p>

          {errorState && (
            <AlertBanner
              variant={errorState.variant}
              title={errorState.title}
              message={errorState.message}
              onDismiss={() => setErrorState(null)}
            />
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              ref={cancelBtnRef}
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="eg-btn-secondary"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSubmitting}
              className="eg-btn-danger"
            >
              {isSubmitting && <Spinner size="sm" />}
              <span>{isSubmitting ? 'Deleting...' : 'Delete Event'}</span>
            </button>
          </div>
        </div>
      )}
    </AdminModalShell>
  );
}
