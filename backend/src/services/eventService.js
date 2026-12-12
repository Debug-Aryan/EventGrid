import { EVENT_ADMIN_STATUS } from '../constants/events.js';
import bookingRepository from '../repositories/bookingRepository.js';
import eventRepository from '../repositories/eventRepository.js';
import { AppError } from '../utils/AppError.js';
import { runInTransaction } from '../utils/transaction.js';

const DUPLICATE_EVENT_CODE_MESSAGE = 'Event code already exists';

function buildPublicEventFilter(now) {
  return {
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
    endTime: { $gt: now },
  };
}

export function sanitizePublicEvent(event) {
  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    description: event.description,
    venue: event.venue,
    category: event.category,
    startTime: event.startTime,
    endTime: event.endTime,
    ticketPrice: event.ticketPrice,
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    adminStatus: event.adminStatus,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildCaseInsensitiveRegex(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return undefined;
  }

  return new RegExp(escapeRegex(value.trim()), 'i');
}

function buildRangeFilter(min, max, parseValue) {
  const hasMin = min !== undefined && min !== '';
  const hasMax = max !== undefined && max !== '';

  if (!hasMin && !hasMax) {
    return undefined;
  }

  const range = {};
  if (hasMin) {
    range.$gte = parseValue(min);
  }
  if (hasMax) {
    range.$lte = parseValue(max);
  }

  return range;
}

function buildSearchFilter(
  { name, venue, category, startDate, endDate, minPrice, maxPrice } = {},
  now = new Date()
) {
  const filter = buildPublicEventFilter(now);

  const nameRegex = buildCaseInsensitiveRegex(name);
  if (nameRegex) {
    filter.name = nameRegex;
  }

  const venueRegex = buildCaseInsensitiveRegex(venue);
  if (venueRegex) {
    filter.venue = venueRegex;
  }

  if (category) {
    filter.category = category;
  }

  const startTimeRange = buildRangeFilter(startDate, endDate, (value) => new Date(value));
  if (startTimeRange) {
    filter.startTime = startTimeRange;
  }

  const ticketPriceRange = buildRangeFilter(minPrice, maxPrice, Number);
  if (ticketPriceRange) {
    filter.ticketPrice = ticketPriceRange;
  }

  return filter;
}

/**
 * Lists all publicly visible (published and not completed) events using server UTC time.
 */
export async function listEvents() {
  const now = new Date();
  const events = await eventRepository.findPublicEvents(buildPublicEventFilter(now));
  return events.map(sanitizePublicEvent);
}

/**
 * Lists all events across all lifecycle states (including completed and cancelled) for admins.
 */
export async function listAdminEvents() {
  const events = await eventRepository.findAllAdminEvents();
  return events.map(sanitizePublicEvent);
}

/**
 * Searches publicly visible events matching the supplied filter criteria using AND semantics.
 * @param {{
 *   name?: string,
 *   venue?: string,
 *   category?: string,
 *   startDate?: string,
 *   endDate?: string,
 *   minPrice?: string | number,
 *   maxPrice?: string | number
 * }} filters
 */
export async function searchEvents(filters = {}) {
  const filter = buildSearchFilter(filters, new Date());
  const events = await eventRepository.findPublicEvents(filter);
  return events.map(sanitizePublicEvent);
}

/**
 * Retrieves a single event by ID regardless of lifecycle state.
 * @param {string} id
 */
export async function getEventById(id) {
  const event = await eventRepository.findPublicEventById(id);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  return sanitizePublicEvent(event);
}

function validateEventSchedule(startTime, endTime) {
  const parsedStartTime = new Date(startTime);
  const parsedEndTime = new Date(endTime);

  if (parsedStartTime <= new Date()) {
    throw new AppError('startTime must be in the future', 400);
  }

  if (parsedEndTime <= parsedStartTime) {
    throw new AppError('endTime must be after startTime', 400);
  }

  return { parsedStartTime, parsedEndTime };
}

function buildNewEventPayload(
  { name, description, venue, category, ticketPrice, totalSeats },
  normalizedEventCode,
  { parsedStartTime, parsedEndTime }
) {
  return {
    eventCode: normalizedEventCode,
    name: name.trim(),
    description: typeof description === 'string' ? description.trim() : '',
    venue: venue.trim(),
    category,
    startTime: parsedStartTime,
    endTime: parsedEndTime,
    ticketPrice,
    totalSeats,
    availableSeats: totalSeats,
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
    cancellationReason: null,
    cancelledAt: null,
  };
}

/**
 * Creates a new published event with initial availableSeats equal to totalSeats.
 * @param {{
 *   eventCode: string,
 *   name: string,
 *   description?: string,
 *   venue: string,
 *   category: string,
 *   startTime: string,
 *   endTime: string,
 *   ticketPrice: number,
 *   totalSeats: number
 * }} input
 */
export async function createEvent(input) {
  const normalizedEventCode = input.eventCode.trim().toUpperCase();
  const schedule = validateEventSchedule(input.startTime, input.endTime);

  const existingEvent = await eventRepository.findByEventCode(normalizedEventCode);
  if (existingEvent) {
    throw new AppError(DUPLICATE_EVENT_CODE_MESSAGE, 409);
  }

  try {
    const createdEvent = await eventRepository.create(
      buildNewEventPayload(input, normalizedEventCode, schedule)
    );

    return sanitizePublicEvent(createdEvent);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(DUPLICATE_EVENT_CODE_MESSAGE, 409);
    }

    throw error;
  }
}

const UPDATABLE_TRIMMED_STRING_FIELDS = ['name', 'description', 'venue'];

function buildActiveEventFilter(id, now) {
  return {
    _id: id,
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
    endTime: { $gt: now },
  };
}

function ensureEventIsEditable(existingEvent, now) {
  if (existingEvent.adminStatus === EVENT_ADMIN_STATUS.CANCELLED) {
    throw new AppError('Cancelled events cannot be modified', 409);
  }

  if (new Date(existingEvent.endTime) <= now) {
    throw new AppError('Completed events cannot be modified', 409);
  }
}

function resolveUpdatedSchedule(existingEvent, { startTime, endTime }, now) {
  const effectiveStartTime =
    startTime !== undefined ? new Date(startTime) : new Date(existingEvent.startTime);
  const effectiveEndTime =
    endTime !== undefined ? new Date(endTime) : new Date(existingEvent.endTime);

  if (startTime !== undefined && effectiveStartTime <= now) {
    throw new AppError('startTime must be in the future', 400);
  }

  if (effectiveEndTime <= effectiveStartTime) {
    throw new AppError('endTime must be after startTime', 400);
  }

  return { effectiveStartTime, effectiveEndTime };
}

function buildEventUpdatePayload(input, { effectiveStartTime, effectiveEndTime }) {
  const updatePayload = {};

  for (const field of UPDATABLE_TRIMMED_STRING_FIELDS) {
    if (input[field] !== undefined) {
      updatePayload[field] = input[field].trim();
    }
  }

  if (input.category !== undefined) {
    updatePayload.category = input.category;
  }
  if (input.startTime !== undefined) {
    updatePayload.startTime = effectiveStartTime;
  }
  if (input.endTime !== undefined) {
    updatePayload.endTime = effectiveEndTime;
  }
  if (input.ticketPrice !== undefined) {
    updatePayload.ticketPrice = input.ticketPrice;
  }

  return updatePayload;
}

function resolveCapacityUpdate(existingEvent, totalSeats) {
  if (totalSeats === undefined) {
    return { capacityFields: {}, inventoryGuard: {} };
  }

  const bookedSeats = existingEvent.totalSeats - existingEvent.availableSeats;
  if (totalSeats < bookedSeats) {
    throw new AppError('totalSeats cannot be less than confirmed booked tickets', 409);
  }

  return {
    capacityFields: {
      totalSeats,
      availableSeats: totalSeats - bookedSeats,
    },
    // Guard against concurrent bookings, cancellations, or seat edits between read and update.
    inventoryGuard: {
      totalSeats: existingEvent.totalSeats,
      availableSeats: existingEvent.availableSeats,
    },
  };
}

/**
 * Updates an existing non-cancelled, non-completed event while preserving booking integrity.
 * @param {string} id
 * @param {{
 *   name?: string,
 *   description?: string,
 *   venue?: string,
 *   category?: string,
 *   startTime?: string,
 *   endTime?: string,
 *   ticketPrice?: number,
 *   totalSeats?: number
 * }} input
 */
export async function updateEvent(id, input) {
  const existingEvent = await eventRepository.findPublicEventById(id);
  if (!existingEvent) {
    throw new AppError('Event not found', 404);
  }

  const now = new Date();
  ensureEventIsEditable(existingEvent, now);

  const schedule = resolveUpdatedSchedule(existingEvent, input, now);
  const { capacityFields, inventoryGuard } = resolveCapacityUpdate(existingEvent, input.totalSeats);

  const updatePayload = {
    ...buildEventUpdatePayload(input, schedule),
    ...capacityFields,
  };
  const filter = {
    ...buildActiveEventFilter(id, now),
    ...inventoryGuard,
  };

  const updatedEvent = await eventRepository.updateByFilter(filter, updatePayload);
  if (!updatedEvent) {
    throw new AppError('Event could not be updated due to a state or inventory conflict', 409);
  }

  return sanitizePublicEvent(updatedEvent);
}

/**
 * Atomically increases totalSeats and availableSeats for an active event.
 * @param {string} id
 * @param {number} additionalSeats
 */
export async function addSeats(id, additionalSeats) {
  const existingEvent = await eventRepository.findPublicEventById(id);
  if (!existingEvent) {
    throw new AppError('Event not found', 404);
  }

  const now = new Date();
  ensureEventIsEditable(existingEvent, now);

  const updatedEvent = await eventRepository.incrementSeatsByFilter(
    buildActiveEventFilter(id, now),
    additionalSeats
  );

  if (!updatedEvent) {
    throw new AppError('Event could not be updated due to a state conflict', 409);
  }

  return sanitizePublicEvent(updatedEvent);
}

async function executeEventCancellation(id, cancellationReason, session) {
  const cancelledAt = new Date();
  const cancelledEvent = await eventRepository.updateByFilter(
    buildActiveEventFilter(id, cancelledAt),
    {
      adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
      cancellationReason,
      cancelledAt,
    },
    session
  );

  if (!cancelledEvent) {
    throw new AppError('Event could not be cancelled due to a state conflict', 409);
  }

  await bookingRepository.cancelConfirmedBookingsByEventId(id, cancelledAt, session);
  return cancelledEvent;
}

/**
 * Cancels an active event and refunds all its confirmed bookings atomically within a transaction.
 * @param {string} id
 * @param {string} cancellationReason
 */
export async function cancelEvent(id, cancellationReason) {
  const existingEvent = await eventRepository.findPublicEventById(id);
  if (!existingEvent) {
    throw new AppError('Event not found', 404);
  }

  ensureEventIsEditable(existingEvent, new Date());

  const trimmedReason = cancellationReason.trim();
  const cancelledEvent = await runInTransaction((session) =>
    executeEventCancellation(id, trimmedReason, session)
  );

  return sanitizePublicEvent(cancelledEvent);
}

async function executeEventDeletion(id, session) {
  const hasBookings = await bookingRepository.hasBookingsForEvent(id, session);
  if (hasBookings) {
    throw new AppError('Events with booking history cannot be deleted', 409);
  }

  const deletedEvent = await eventRepository.deleteById(id, session);
  if (!deletedEvent) {
    throw new AppError('Event not found', 404);
  }
}

/**
 * Permanently deletes an event only if it has zero lifetime bookings.
 * @param {string} id
 */
export async function deleteEvent(id) {
  await runInTransaction((session) => executeEventDeletion(id, session));
}

export default {
  listEvents,
  listAdminEvents,
  searchEvents,
  getEventById,
  createEvent,
  updateEvent,
  addSeats,
  cancelEvent,
  deleteEvent,
};
