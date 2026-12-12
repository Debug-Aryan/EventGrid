import { EVENT_ADMIN_STATUS } from '../constants/events.js';
import eventRepository from '../repositories/eventRepository.js';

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
export async function searchEvents({
  name,
  venue,
  category,
  startDate,
  endDate,
  minPrice,
  maxPrice,
} = {}) {
  const filter = buildPublicEventFilter(new Date());

  if (typeof name === 'string' && name.trim()) {
    filter.name = new RegExp(escapeRegex(name.trim()), 'i');
  }

  if (typeof venue === 'string' && venue.trim()) {
    filter.venue = new RegExp(escapeRegex(venue.trim()), 'i');
  }

  if (category) {
    filter.category = category;
  }

  if (startDate || endDate) {
    filter.startTime = {};
    if (startDate) {
      filter.startTime.$gte = new Date(startDate);
    }
    if (endDate) {
      filter.startTime.$lte = new Date(endDate);
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.ticketPrice = {};
    if (minPrice !== undefined) {
      filter.ticketPrice.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined) {
      filter.ticketPrice.$lte = Number(maxPrice);
    }
  }

  const events = await eventRepository.findPublicEvents(filter);
  return events.map(sanitizePublicEvent);
}

export default {
  listEvents,
  searchEvents,
};
