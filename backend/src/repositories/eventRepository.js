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

/**
 * Retrieves a single event by ID, selecting only public fields.
 * @param {string} id
 */
export async function findPublicEventById(id) {
  return Event.findById(id).select(PUBLIC_EVENT_FIELDS).lean();
}

/**
 * Finds an event by its normalized eventCode.
 * @param {string} eventCode
 */
export async function findByEventCode(eventCode) {
  return Event.findOne({ eventCode: eventCode.trim().toUpperCase() })
    .select(PUBLIC_EVENT_FIELDS)
    .lean();
}

/**
 * Persists a new event document in MongoDB.
 * @param {object} eventData
 */
export async function create(eventData) {
  return Event.create(eventData);
}

/**
 * Atomically updates an event matching the filter and returns public fields.
 * @param {object} filter
 * @param {object} updateData
 */
export async function updateByFilter(filter, updateData) {
  return Event.findOneAndUpdate(filter, { $set: updateData }, { new: true, runValidators: true })
    .select(PUBLIC_EVENT_FIELDS)
    .lean();
}

/**
 * Atomically increments totalSeats and availableSeats for an event matching the filter.
 * @param {object} filter
 * @param {number} additionalSeats
 */
export async function incrementSeatsByFilter(filter, additionalSeats) {
  return Event.findOneAndUpdate(
    filter,
    { $inc: { totalSeats: additionalSeats, availableSeats: additionalSeats } },
    { new: true, runValidators: true }
  )
    .select(PUBLIC_EVENT_FIELDS)
    .lean();
}

export default {
  findPublicEvents,
  findPublicEventById,
  findByEventCode,
  create,
  updateByFilter,
  incrementSeatsByFilter,
};
