import { EVENT_ADMIN_STATUS } from '../constants/events.js';
import bookingRepository from '../repositories/bookingRepository.js';
import eventRepository from '../repositories/eventRepository.js';
import { AppError } from '../utils/AppError.js';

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
  if (existingEvent.adminStatus === EVENT_ADMIN_STATUS.CANCELLED) {
    throw new AppError('Cancelled events cannot be updated', 409);
  }

  if (new Date(existingEvent.endTime) <= now) {
    throw new AppError('Completed events cannot be updated', 409);
  }

  const effectiveStartTime =
    input.startTime !== undefined ? new Date(input.startTime) : new Date(existingEvent.startTime);
  const effectiveEndTime =
    input.endTime !== undefined ? new Date(input.endTime) : new Date(existingEvent.endTime);

  if (input.startTime !== undefined && effectiveStartTime <= now) {
    throw new AppError('startTime must be in the future', 400);
  }

  if (effectiveEndTime <= effectiveStartTime) {
    throw new AppError('endTime must be after startTime', 400);
  }

  const updatePayload = {};
  if (input.name !== undefined) {
    updatePayload.name = input.name.trim();
  }
  if (input.description !== undefined) {
    updatePayload.description = input.description.trim();
  }
  if (input.venue !== undefined) {
    updatePayload.venue = input.venue.trim();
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

  const filter = {
    _id: id,
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
    endTime: { $gt: now },
  };

  if (input.totalSeats !== undefined) {
    const confirmedBookedSeats = await bookingRepository.countConfirmedTicketsByEventId(id);
    if (input.totalSeats < confirmedBookedSeats) {
      throw new AppError('totalSeats cannot be less than confirmed booked tickets', 409);
    }

    updatePayload.totalSeats = input.totalSeats;
    updatePayload.availableSeats = input.totalSeats - confirmedBookedSeats;
    filter.totalSeats = existingEvent.totalSeats;
    filter.availableSeats = existingEvent.availableSeats;
  }

  const updatedEvent = await eventRepository.updateByFilter(filter, updatePayload);
  if (!updatedEvent) {
    throw new AppError('Event could not be updated due to a state or inventory conflict', 409);
  }

  return sanitizePublicEvent(updatedEvent);
}

export default {
  listEvents,
  searchEvents,
  getEventById,
  createEvent,
  updateEvent,
};
