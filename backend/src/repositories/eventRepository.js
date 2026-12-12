import { EVENT_ADMIN_STATUS } from '../constants/events.js';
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
 * Retrieves all events across all lifecycle states for admin management, newest startTime first.
 */
export async function findAllAdminEvents() {
  return Event.find({}).select(PUBLIC_EVENT_FIELDS).sort({ startTime: -1 }).lean();
}

/**
 * Retrieves a single event by ID, selecting only public fields.
 * @param {string} id
 */
export async function findPublicEventById(id, session = null) {
  const query = Event.findById(id).select(PUBLIC_EVENT_FIELDS);
  if (session) {
    query.session(session);
  }
  return query.lean();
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
  const options = {
    new: true,
    runValidators: true,
    lean: true,
    projection: PUBLIC_EVENT_FIELDS,
  };
  if (session) {
    options.session = session;
  }

  return Event.findOneAndUpdate(filter, update, options);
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

/**
 * Atomically reserves seats for an upcoming published event inside a transaction.
 * @param {string} eventId
 * @param {number} tickets
 * @param {Date} now
 * @param {import('mongoose').ClientSession} session
 */
export async function reserveSeats(eventId, tickets, now, session) {
  return findOneAndUpdatePublic(
    {
      _id: eventId,
      adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
      startTime: { $gt: now },
      availableSeats: { $gte: tickets },
    },
    { $inc: { availableSeats: -tickets } },
    session
  );
}

/**
 * Atomically restores availableSeats for an event whose startTime is still in the future.
 * @param {string | import('mongoose').Types.ObjectId} eventId
 * @param {number} ticketCount
 * @param {Date} now
 * @param {import('mongoose').ClientSession} session
 */
export async function restoreAvailableSeats(eventId, ticketCount, now, session) {
  return findOneAndUpdatePublic(
    {
      _id: eventId,
      startTime: { $gt: now },
    },
    { $inc: { availableSeats: ticketCount } },
    session
  );
}

export default {
  findPublicEvents,
  findAllAdminEvents,
  findPublicEventById,
  findByEventCode,
  create,
  updateByFilter,
  incrementSeatsByFilter,
  deleteById,
  reserveSeats,
  restoreAvailableSeats,
};
