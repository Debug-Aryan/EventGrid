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

async function findOneAndUpdatePublic(filter, update, session = null) {
  const options = { new: true, runValidators: true };
  if (session) {
    options.session = session;
  }

  return Event.findOneAndUpdate(filter, update, options).select(PUBLIC_EVENT_FIELDS).lean();
}

/**
 * Atomically updates an event matching the filter and returns public fields.
 * @param {object} filter
 * @param {object} updateData
 * @param {import('mongoose').ClientSession | null} [session]
 */
export async function updateByFilter(filter, updateData, session = null) {
  return findOneAndUpdatePublic(filter, { $set: updateData }, session);
}

/**
 * Atomically increments totalSeats and availableSeats for an event matching the filter.
 * @param {object} filter
 * @param {number} additionalSeats
 */
export async function incrementSeatsByFilter(filter, additionalSeats) {
  return findOneAndUpdatePublic(filter, {
    $inc: { totalSeats: additionalSeats, availableSeats: additionalSeats },
  });
}

/**
 * Permanently deletes an event by ID and returns the deleted document or null.
 * @param {string} id
 * @param {import('mongoose').ClientSession | null} [session]
 */
export async function deleteById(id, session = null) {
  const options = session ? { session } : {};
  return Event.findByIdAndDelete(id, options).lean();
}

export default {
  findPublicEvents,
  findPublicEventById,
  findByEventCode,
  create,
  updateByFilter,
  incrementSeatsByFilter,
  deleteById,
};
