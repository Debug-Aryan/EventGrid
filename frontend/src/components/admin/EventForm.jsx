import { useId, useMemo, useRef, useState } from 'react';
import AlertBanner from '../common/AlertBanner';
import CustomSelect from '../common/CustomSelect';
import Spinner from '../common/Spinner';
import { EVENT_CATEGORIES, getCategoryMeta } from '../../utils/categoryAssets';
import { parseApiError } from '../../utils/errorParser';
import {
  formatCurrency,
  fromLocalDateTimeInputToISO,
  toLocalDateTimeInput,
} from '../../utils/formatters';

const CATEGORY_LIST = Object.values(EVENT_CATEGORIES);

function buildInitialValues(mode, event) {
  if (mode === 'edit' && event) {
    return {
      eventCode: event.eventCode || '',
      category: event.category || EVENT_CATEGORIES.CONFERENCE,
      name: event.name || '',
      venue: event.venue || '',
      description: event.description || '',
      startTime: toLocalDateTimeInput(event.startTime),
      endTime: toLocalDateTimeInput(event.endTime),
      ticketPrice:
        event.ticketPrice !== undefined && event.ticketPrice !== null
          ? String(event.ticketPrice)
          : '0',
      totalSeats:
        event.totalSeats !== undefined && event.totalSeats !== null ? String(event.totalSeats) : '',
    };
  }

  return {
    eventCode: '',
    category: EVENT_CATEGORIES.CONFERENCE,
    name: '',
    venue: '',
    description: '',
    startTime: '',
    endTime: '',
    ticketPrice: '0',
    totalSeats: '',
  };
}

function getDirtyEditPayload(values, initialValues) {
  const payload = {};

  if (values.name.trim() !== initialValues.name.trim()) {
    payload.name = values.name.trim();
  }
  if (values.description.trim() !== initialValues.description.trim()) {
    payload.description = values.description.trim();
  }
  if (values.venue.trim() !== initialValues.venue.trim()) {
    payload.venue = values.venue.trim();
  }
  if (values.category !== initialValues.category) {
    payload.category = values.category;
  }
  if (values.startTime !== initialValues.startTime) {
    const startIso = fromLocalDateTimeInputToISO(values.startTime);
    if (startIso) {
      payload.startTime = startIso;
    }
  }
  if (values.endTime !== initialValues.endTime) {
    const endIso = fromLocalDateTimeInputToISO(values.endTime);
    if (endIso) {
      payload.endTime = endIso;
    }
  }
  if (values.ticketPrice !== initialValues.ticketPrice) {
    const priceNum = Number(values.ticketPrice);
    if (Number.isFinite(priceNum)) {
      payload.ticketPrice = priceNum;
    }
  }
  if (values.totalSeats !== initialValues.totalSeats) {
    const seatsNum = Number(values.totalSeats);
    if (Number.isInteger(seatsNum)) {
      payload.totalSeats = seatsNum;
    }
  }

  return payload;
}

function validateForm({ mode, values, initialValues, bookedSeats }) {
  const errors = {};
  const isEdit = mode === 'edit';

  if (!isEdit) {
    const trimmedCode = values.eventCode.trim();
    if (!trimmedCode) {
      errors.eventCode = 'eventCode is required';
    }
  }

  if (!values.name.trim()) {
    errors.name = 'name is required';
  }

  if (!values.venue.trim()) {
    errors.venue = 'venue is required';
  }

  if (!CATEGORY_LIST.includes(values.category)) {
    errors.category = 'Invalid event category';
  }

  const startIso = fromLocalDateTimeInputToISO(values.startTime);
  const endIso = fromLocalDateTimeInputToISO(values.endTime);
  const startTimeChanged = !isEdit || values.startTime !== initialValues.startTime;

  if (!startIso) {
    errors.startTime = 'startTime must be a valid date and time';
  } else if (startTimeChanged && new Date(startIso) <= new Date()) {
    errors.startTime = 'startTime must be in the future';
  }

  if (!endIso) {
    errors.endTime = 'endTime must be a valid date and time';
  } else if (startIso && new Date(endIso) <= new Date(startIso)) {
    errors.endTime = 'endTime must be after startTime';
  }

  const priceStr = String(values.ticketPrice).trim();
  const priceNum = Number(priceStr);
  if (priceStr === '' || !Number.isFinite(priceNum) || priceNum < 0) {
    errors.ticketPrice = 'ticketPrice must be a non-negative number';
  }

  const seatsStr = String(values.totalSeats).trim();
  const seatsNum = Number(seatsStr);
  if (
    seatsStr === '' ||
    !Number.isFinite(seatsNum) ||
    !Number.isInteger(seatsNum) ||
    seatsNum < 1
  ) {
    errors.totalSeats = 'totalSeats must be an integer greater than or equal to 1';
  } else if (isEdit && seatsNum < bookedSeats) {
    errors.totalSeats = `totalSeats cannot be less than confirmed booked tickets (${bookedSeats})`;
  }

  return errors;
}

/**
 * Reusable event creation and editing form aligned with backend Event validators.
 */
export default function EventForm({
  mode = 'create',
  initialEvent = null,
  disabled = false,
  onSubmit,
  onCancel,
}) {
  const isEdit = mode === 'edit';
  const initialValues = useMemo(() => buildInitialValues(mode, initialEvent), [mode, initialEvent]);

  const bookedSeats = useMemo(() => {
    if (!isEdit || !initialEvent) {
      return 0;
    }
    const total = Number(initialEvent.totalSeats);
    const available = Number(initialEvent.availableSeats);
    if (!Number.isFinite(total) || !Number.isFinite(available)) {
      return 0;
    }
    return Math.max(0, total - available);
  }, [isEdit, initialEvent]);

  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const idPrefix = useId();
  const dirtyPayload = useMemo(
    () => (isEdit ? getDirtyEditPayload(values, initialValues) : null),
    [isEdit, values, initialValues]
  );
  const isDirty = isEdit ? Object.keys(dirtyPayload).length > 0 : true;

  const isLocked = disabled || isSubmitting;

  const handleFieldChange = (field, nextValue) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    setFormError(null);
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleDiscardChanges = () => {
    if (isLocked) {
      return;
    }
    setValues(initialValues);
    setFieldErrors({});
    setFormError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current || isLocked) {
      return;
    }

    if (isEdit && !isDirty) {
      return;
    }

    const errors = validateForm({ mode, values, initialValues, bookedSeats });
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError(null);
      return;
    }

    const payload = isEdit
      ? getDirtyEditPayload(values, initialValues)
      : {
          eventCode: values.eventCode.trim().toUpperCase(),
          name: values.name.trim(),
          description: values.description.trim(),
          venue: values.venue.trim(),
          category: values.category,
          startTime: fromLocalDateTimeInputToISO(values.startTime),
          endTime: fromLocalDateTimeInputToISO(values.endTime),
          ticketPrice: Number(values.ticketPrice),
          totalSeats: Number(values.totalSeats),
        };

    if (isEdit && Object.keys(payload).length === 0) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setFieldErrors({});
    setFormError(null);

    try {
      await onSubmit(payload);
    } catch (err) {
      const parsed = parseApiError(err);

      if (parsed.statusCode === 409 && /event code/i.test(parsed.message || '')) {
        setFieldErrors((prev) => ({ ...prev, eventCode: parsed.message }));
      } else if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors(parsed.fieldErrors);
      }

      setFormError({
        variant: parsed.isRateLimited ? 'warning' : 'error',
        message: parsed.message,
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const categoryOptions = useMemo(
    () =>
      CATEGORY_LIST.map((cat) => ({
        value: cat,
        label: `${getCategoryMeta(cat).label} (${cat})`,
      })),
    []
  );

  const previewPrice = Number(values.ticketPrice);
  const previewSeats = Number(values.totalSeats);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {isEdit && isDirty && !disabled && (
        <AlertBanner
          variant="warning"
          message="Unsaved Changes — You have modified fields that have not yet been saved."
        />
      )}

      {formError && (
        <AlertBanner
          variant={formError.variant}
          message={formError.message}
          onDismiss={() => setFormError(null)}
        />
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Event Code */}
        <div>
          <label htmlFor={`${idPrefix}-eventCode`} className="eg-label">
            Event Code {!isEdit && <span className="text-[var(--color-error)]">*</span>}
            {isEdit && (
              <span className="ml-1.5 text-xs font-normal text-[var(--color-text-muted)]">
                (Read-only)
              </span>
            )}
          </label>
          <input
            id={`${idPrefix}-eventCode`}
            name="eventCode"
            type="text"
            disabled={isEdit || isLocked}
            readOnly={isEdit}
            value={isEdit ? values.eventCode : values.eventCode.toUpperCase()}
            onChange={(e) => handleFieldChange('eventCode', e.target.value.toUpperCase())}
            placeholder="e.g. EVT-CON-2027-001"
            aria-invalid={Boolean(fieldErrors.eventCode)}
            className={`eg-input font-mono uppercase ${
              fieldErrors.eventCode ? 'border-[var(--color-error)]' : ''
            }`.trim()}
          />
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            {isEdit
              ? 'Event code cannot be changed after creation.'
              : 'Unique uppercase identifier (automatically normalized to uppercase).'}
          </p>
          {fieldErrors.eventCode && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {fieldErrors.eventCode}
            </p>
          )}
        </div>

        {/* Category */}
        <div>
          <label htmlFor={`${idPrefix}-category`} className="eg-label">
            Category <span className="text-[var(--color-error)]">*</span>
          </label>
          <CustomSelect
            id={`${idPrefix}-category`}
            name="category"
            disabled={isLocked}
            invalid={Boolean(fieldErrors.category)}
            value={values.category}
            options={categoryOptions}
            onChange={(nextValue) => handleFieldChange('category', nextValue)}
            ariaLabel="Event category"
          />
          {fieldErrors.category && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {fieldErrors.category}
            </p>
          )}
        </div>

        {/* Event Name */}
        <div className="sm:col-span-2">
          <label htmlFor={`${idPrefix}-name`} className="eg-label">
            Event Name <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            id={`${idPrefix}-name`}
            name="name"
            type="text"
            disabled={isLocked}
            value={values.name}
            onChange={(e) => handleFieldChange('name', e.target.value)}
            placeholder="Enter event name (e.g. Future Tech Summit 2027)"
            aria-invalid={Boolean(fieldErrors.name)}
            className={`eg-input ${fieldErrors.name ? 'border-[var(--color-error)]' : ''}`.trim()}
          />
          {fieldErrors.name && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {fieldErrors.name}
            </p>
          )}
        </div>

        {/* Venue */}
        <div className="sm:col-span-2">
          <label htmlFor={`${idPrefix}-venue`} className="eg-label">
            Venue <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            id={`${idPrefix}-venue`}
            name="venue"
            type="text"
            disabled={isLocked}
            value={values.venue}
            onChange={(e) => handleFieldChange('venue', e.target.value)}
            placeholder="Enter event venue or location (e.g. Ahmedabad Convention Centre)"
            aria-invalid={Boolean(fieldErrors.venue)}
            className={`eg-input ${fieldErrors.venue ? 'border-[var(--color-error)]' : ''}`.trim()}
          />
          {fieldErrors.venue && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {fieldErrors.venue}
            </p>
          )}
        </div>

        {/* Description */}
        <div className="sm:col-span-2">
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor={`${idPrefix}-description`}
              className="text-sm font-medium text-[var(--color-text-primary)]"
            >
              Description
            </label>
            <span className="text-xs text-[var(--color-text-muted)]">Optional</span>
          </div>
          <textarea
            id={`${idPrefix}-description`}
            name="description"
            rows={4}
            disabled={isLocked}
            value={values.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            placeholder="Describe the event, highlights, and what attendees can expect..."
            aria-invalid={Boolean(fieldErrors.description)}
            className={`eg-input resize-y ${
              fieldErrors.description ? 'border-[var(--color-error)]' : ''
            }`.trim()}
          />
          {fieldErrors.description && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {fieldErrors.description}
            </p>
          )}
        </div>

        {/* Start Time */}
        <div>
          <label htmlFor={`${idPrefix}-startTime`} className="eg-label">
            Start Date &amp; Time <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            id={`${idPrefix}-startTime`}
            name="startTime"
            type="datetime-local"
            disabled={isLocked}
            value={values.startTime}
            onChange={(e) => handleFieldChange('startTime', e.target.value)}
            aria-invalid={Boolean(fieldErrors.startTime)}
            className={`eg-input ${fieldErrors.startTime ? 'border-[var(--color-error)]' : ''}`.trim()}
          />
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            {isEdit
              ? 'Leave unchanged if the event has already started.'
              : 'Must be scheduled in the future.'}
          </p>
          {fieldErrors.startTime && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {fieldErrors.startTime}
            </p>
          )}
        </div>

        {/* End Time */}
        <div>
          <label htmlFor={`${idPrefix}-endTime`} className="eg-label">
            End Date &amp; Time <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            id={`${idPrefix}-endTime`}
            name="endTime"
            type="datetime-local"
            disabled={isLocked}
            value={values.endTime}
            onChange={(e) => handleFieldChange('endTime', e.target.value)}
            aria-invalid={Boolean(fieldErrors.endTime)}
            className={`eg-input ${fieldErrors.endTime ? 'border-[var(--color-error)]' : ''}`.trim()}
          />
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            Must be later than start date &amp; time.
          </p>
          {fieldErrors.endTime && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {fieldErrors.endTime}
            </p>
          )}
        </div>

        {/* Ticket Price */}
        <div>
          <label htmlFor={`${idPrefix}-ticketPrice`} className="eg-label">
            Ticket Price (INR) <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            id={`${idPrefix}-ticketPrice`}
            name="ticketPrice"
            type="number"
            min="0"
            step="0.01"
            disabled={isLocked}
            value={values.ticketPrice}
            onChange={(e) => handleFieldChange('ticketPrice', e.target.value)}
            placeholder="0"
            aria-invalid={Boolean(fieldErrors.ticketPrice)}
            className={`eg-input ${fieldErrors.ticketPrice ? 'border-[var(--color-error)]' : ''}`.trim()}
          />
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">Enter 0 for a free event.</p>
          {fieldErrors.ticketPrice && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {fieldErrors.ticketPrice}
            </p>
          )}
        </div>

        {/* Total Seats */}
        <div>
          <label htmlFor={`${idPrefix}-totalSeats`} className="eg-label">
            Total Seats <span className="text-[var(--color-error)]">*</span>
          </label>
          <input
            id={`${idPrefix}-totalSeats`}
            name="totalSeats"
            type="number"
            min={isEdit ? Math.max(1, bookedSeats) : 1}
            step="1"
            disabled={isLocked}
            value={values.totalSeats}
            onChange={(e) => handleFieldChange('totalSeats', e.target.value)}
            placeholder="500"
            aria-invalid={Boolean(fieldErrors.totalSeats)}
            className={`eg-input ${fieldErrors.totalSeats ? 'border-[var(--color-error)]' : ''}`.trim()}
          />
          <p className="mt-1 text-xs text-[var(--color-text-muted)]">
            {isEdit
              ? `Minimum ${Math.max(1, bookedSeats)} (${bookedSeats} confirmed booked tickets).`
              : 'Whole number greater than or equal to 1.'}
          </p>
          {fieldErrors.totalSeats && (
            <p role="alert" className="mt-1 text-xs font-medium text-[var(--color-error)]">
              {fieldErrors.totalSeats}
            </p>
          )}
        </div>
      </div>

      {/* Preview summary */}
      {!isEdit && (
        <div className="rounded-xl border border-indigo-200 bg-[var(--color-primary-light)]/70 px-4 py-3 text-xs text-[var(--color-text-secondary)]">
          <span className="font-semibold text-[var(--color-text-primary)]">Capacity Preview:</span>{' '}
          Ticket Price:{' '}
          <strong className="text-[var(--color-text-primary)]">
            {Number.isFinite(previewPrice) && previewPrice >= 0
              ? formatCurrency(previewPrice)
              : '—'}
          </strong>{' '}
          &middot; Total Seats:{' '}
          <strong className="text-[var(--color-text-primary)]">
            {Number.isInteger(previewSeats) && previewSeats >= 1
              ? previewSeats.toLocaleString()
              : '—'}
          </strong>{' '}
          &middot; Initial Available Seats:{' '}
          <strong className="text-[var(--color-text-primary)]">
            {Number.isInteger(previewSeats) && previewSeats >= 1
              ? previewSeats.toLocaleString()
              : '—'}
          </strong>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-col-reverse gap-3 border-t border-[var(--color-border)] pt-5 sm:flex-row sm:items-center sm:justify-end">
        {isEdit ? (
          <button
            type="button"
            onClick={handleDiscardChanges}
            disabled={isLocked || !isDirty}
            className="eg-btn-secondary"
          >
            Discard Changes
          </button>
        ) : (
          onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={isSubmitting}
              className="eg-btn-secondary"
            >
              Cancel
            </button>
          )
        )}

        <button
          type="submit"
          disabled={isLocked || (isEdit && !isDirty)}
          className="eg-btn-primary"
        >
          {isSubmitting && <Spinner size="sm" />}
          <span>
            {isSubmitting
              ? isEdit
                ? 'Saving changes...'
                : 'Creating event...'
              : isEdit
                ? 'Save Changes'
                : 'Create Event'}
          </span>
        </button>
      </div>
    </form>
  );
}
