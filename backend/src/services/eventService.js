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

/**
 * Lists all publicly visible (published and not completed) events using server UTC time.
 */
export async function listEvents() {
  const now = new Date();
  const events = await eventRepository.findPublicEvents(buildPublicEventFilter(now));
  return events.map(sanitizePublicEvent);
}

export default {
  listEvents,
};
