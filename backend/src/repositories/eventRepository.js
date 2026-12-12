import Event from '../models/Event.js';

const PUBLIC_EVENT_FIELDS =
  'eventCode name description venue category startTime endTime ticketPrice totalSeats availableSeats adminStatus createdAt updatedAt';

/**
 * Retrieves events matching the given filter, selecting only public fields.
 * @param {object} filter
 */
export async function findPublicEvents(filter) {
  return Event.find(filter).select(PUBLIC_EVENT_FIELDS).lean();
}

export default {
  findPublicEvents,
};
