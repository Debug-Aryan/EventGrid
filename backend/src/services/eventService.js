import eventRepository from '../repositories/eventRepository.js';

function sanitizePublicEvent(event) {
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
 * Lists all publicly visible (published and not completed) events.
 */
export async function listEvents() {
  const now = new Date();
  const events = await eventRepository.findVisibleEvents(now);
  return events.map(sanitizePublicEvent);
}

export default {
  listEvents,
};
