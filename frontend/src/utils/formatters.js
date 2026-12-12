const LOCAL_DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/;

function parseValidDate(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }

  if (typeof value === 'string') {
    if (!value.trim()) {
      return null;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      return null;
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function padTwo(value) {
  return String(value).padStart(2, '0');
}

/**
 * Formats a date value into a human-readable date string.
 * @param {Date | string | number | null | undefined} value
 * @param {Intl.DateTimeFormatOptions} [options]
 * @returns {string}
 */
export function formatDate(value, options = {}) {
  const date = parseValidDate(value);
  if (!date) {
    return '—';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  }).format(date);
}

/**
 * Formats a date value into a human-readable time string.
 * @param {Date | string | number | null | undefined} value
 * @param {Intl.DateTimeFormatOptions} [options]
 * @returns {string}
 */
export function formatTime(value, options = {}) {
  const date = parseValidDate(value);
  if (!date) {
    return '—';
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    ...options,
  }).format(date);
}

/**
 * Formats a date value into a combined human-readable date and time string.
 * @param {Date | string | number | null | undefined} value
 * @param {Intl.DateTimeFormatOptions} [options]
 * @returns {string}
 */
export function formatDateTime(value, options = {}) {
  const date = parseValidDate(value);
  if (!date) {
    return '—';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    ...options,
  }).format(date);
}

/**
 * Converts a Date or ISO string into a local `YYYY-MM-DDTHH:mm` value for datetime-local inputs.
 * @param {Date | string | number | null | undefined} value
 * @returns {string}
 */
export function toLocalDateTimeInput(value) {
  const date = parseValidDate(value);
  if (!date) {
    return '';
  }

  const year = date.getFullYear();
  const month = padTwo(date.getMonth() + 1);
  const day = padTwo(date.getDate());
  const hours = padTwo(date.getHours());
  const minutes = padTwo(date.getMinutes());

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * Converts a `datetime-local` input string (`YYYY-MM-DDTHH:mm`) to an ISO 8601 UTC string.
 * @param {string | null | undefined} localValue
 * @returns {string | null}
 */
export function fromLocalDateTimeInputToISO(localValue) {
  if (typeof localValue !== 'string') {
    return null;
  }

  const trimmed = localValue.trim();
  const match = LOCAL_DATETIME_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }

  const [, yearStr, monthStr, dayStr, hourStr, minuteStr, secondStr = '0'] = match;
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const hour = Number(hourStr);
  const minute = Number(minuteStr);
  const second = Number(secondStr);

  const localDate = new Date(year, month - 1, day, hour, minute, second, 0);
  if (
    Number.isNaN(localDate.getTime()) ||
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day ||
    localDate.getHours() !== hour ||
    localDate.getMinutes() !== minute
  ) {
    return null;
  }

  return localDate.toISOString();
}

/**
 * Formats a ticket price or monetary amount in INR, returning "Free" for zero.
 * @param {number | string | null | undefined} amount
 * @returns {string}
 */
export function formatCurrency(amount) {
  if (amount === null || amount === undefined || amount === '') {
    return '—';
  }

  const numericAmount = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount < 0) {
    return '—';
  }

  if (numericAmount === 0) {
    return 'Free';
  }

  const hasFraction = Math.round(numericAmount * 100) % 100 !== 0;

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(numericAmount);
}

/**
 * Calculates remaining seat availability percentage safely without division errors.
 * @param {number | null | undefined} availableSeats
 * @param {number | null | undefined} totalSeats
 * @returns {number} Integer percentage from 0 to 100
 */
export function calculateSeatAvailabilityPercentage(availableSeats, totalSeats) {
  const total = Number(totalSeats);
  const available = Number(availableSeats);

  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(available) || available <= 0) {
    return 0;
  }

  const clamped = Math.min(available, total);
  return Math.round((clamped / total) * 100);
}
