export const EVENT_STATES = Object.freeze({
  CANCELLED: 'CANCELLED',
  COMPLETED: 'COMPLETED',
  ONGOING: 'ONGOING',
  SOLD_OUT: 'SOLD_OUT',
  OPEN: 'OPEN',
});

const ADMIN_STATUS = Object.freeze({
  PUBLISHED: 'PUBLISHED',
  CANCELLED: 'CANCELLED',
});

function toTimestamp(value) {
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  if (typeof value === 'string' || typeof value === 'number') {
    const ms = new Date(value).getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  return null;
}

function resolveNowTimestamp(now) {
  return toTimestamp(now) ?? Date.now();
}

/**
 * Derives the display lifecycle state for an event using backend fields and current time.
 * Precedence: CANCELLED > COMPLETED > ONGOING > SOLD_OUT > OPEN.
 * @param {object | null | undefined} event
 * @param {Date | string | number} [now]
 * @returns {'CANCELLED' | 'COMPLETED' | 'ONGOING' | 'SOLD_OUT' | 'OPEN' | null}
 */
export function getDerivedEventState(event, now = new Date()) {
  if (!event || typeof event !== 'object') {
    return null;
  }

  if (event.adminStatus === ADMIN_STATUS.CANCELLED) {
    return EVENT_STATES.CANCELLED;
  }

  const nowMs = resolveNowTimestamp(now);
  const startMs = toTimestamp(event.startTime);
  const endMs = toTimestamp(event.endTime);

  if (startMs === null || endMs === null) {
    return null;
  }

  if (endMs <= nowMs) {
    return EVENT_STATES.COMPLETED;
  }

  if (startMs <= nowMs && endMs > nowMs) {
    return EVENT_STATES.ONGOING;
  }

  if (typeof event.availableSeats === 'number' && event.availableSeats <= 0) {
    return EVENT_STATES.SOLD_OUT;
  }

  if (
    event.adminStatus === ADMIN_STATUS.PUBLISHED &&
    startMs > nowMs &&
    typeof event.availableSeats === 'number' &&
    event.availableSeats > 0
  ) {
    return EVENT_STATES.OPEN;
  }

  return null;
}

/**
 * Checks whether a user can currently book tickets for the given event.
 * @param {object | null | undefined} event
 * @param {Date | string | number} [now]
 * @returns {boolean}
 */
export function canUserBook(event, now = new Date()) {
  if (!event || typeof event !== 'object') {
    return false;
  }

  if (event.adminStatus !== ADMIN_STATUS.PUBLISHED) {
    return false;
  }

  const nowMs = resolveNowTimestamp(now);
  const startMs = toTimestamp(event.startTime);
  const endMs = toTimestamp(event.endTime);

  if (startMs === null || endMs === null) {
    return false;
  }

  return (
    startMs > nowMs &&
    endMs > nowMs &&
    typeof event.availableSeats === 'number' &&
    Number.isFinite(event.availableSeats) &&
    event.availableSeats > 0
  );
}

/**
 * Checks whether a user can cancel a confirmed booking before the event starts.
 * @param {object | null | undefined} booking
 * @param {object | null | undefined} event
 * @param {Date | string | number} [now]
 * @returns {boolean}
 */
export function canUserCancelBooking(booking, event, now = new Date()) {
  if (!booking || typeof booking !== 'object' || booking.status !== 'CONFIRMED') {
    return false;
  }

  const targetEvent = event || booking.event;
  if (!targetEvent || typeof targetEvent !== 'object') {
    return false;
  }

  const startMs = toTimestamp(targetEvent.startTime);
  if (startMs === null) {
    return false;
  }

  return resolveNowTimestamp(now) < startMs;
}

/**
 * Checks whether an admin can modify, add seats to, or cancel an event.
 * Matches backend restrictions: cancelled and completed events cannot be modified.
 * @param {object | null | undefined} event
 * @param {Date | string | number} [now]
 * @returns {boolean}
 */
export function canAdminModifyEvent(event, now = new Date()) {
  if (!event || typeof event !== 'object') {
    return false;
  }

  if (event.adminStatus !== ADMIN_STATUS.PUBLISHED) {
    return false;
  }

  const endMs = toTimestamp(event.endTime);
  if (endMs === null) {
    return false;
  }

  return endMs > resolveNowTimestamp(now);
}
