import mongoose from 'mongoose';
import Booking from '../models/Booking.js';

const BOOKING_EVENT_SUMMARY_FIELDS = 'eventCode name venue category startTime endTime adminStatus';
const BOOKING_USER_SUMMARY_FIELDS = 'name email';

/**
 * Sums confirmed ticket counts for a given event.
 * @param {string | mongoose.Types.ObjectId} eventId
 */
export async function countConfirmedTicketsByEventId(eventId) {
  const objectId = typeof eventId === 'string' ? new mongoose.Types.ObjectId(eventId) : eventId;

  const [result] = await Booking.aggregate([
    {
      $match: {
        eventId: objectId,
        status: 'CONFIRMED',
      },
    },
    {
      $group: {
        _id: null,
        totalTickets: { $sum: '$ticketCount' },
      },
    },
  ]);

  return result ? result.totalTickets : 0;
}

/**
 * Transitions all confirmed bookings for an event to CANCELLED with simulated REFUNDED status.
 * @param {string | mongoose.Types.ObjectId} eventId
 * @param {Date} cancelledAt
 * @param {mongoose.ClientSession | null} [session]
 */
export async function cancelConfirmedBookingsByEventId(eventId, cancelledAt, session = null) {
  const options = session ? { session } : {};

  return Booking.updateMany(
    {
      eventId,
      status: 'CONFIRMED',
    },
    {
      $set: {
        status: 'CANCELLED',
        cancelledAt,
        refundStatus: 'REFUNDED',
      },
    },
    options
  );
}

/**
 * Checks whether any lifetime booking (confirmed or cancelled) exists for an event.
 * @param {string | mongoose.Types.ObjectId} eventId
 * @param {mongoose.ClientSession | null} [session]
 */
export async function hasBookingsForEvent(eventId, session = null) {
  const query = Booking.exists({ eventId });
  if (session) {
    query.session(session);
  }

  const booking = await query;
  return Boolean(booking);
}

/**
 * Persists a new booking document within an optional transaction session.
 * @param {object} bookingData
 * @param {mongoose.ClientSession | null} [session]
 */
export async function create(bookingData, session = null) {
  const booking = new Booking(bookingData);
  return session ? booking.save({ session }) : booking.save();
}

async function findSortedBookingsWithPopulate(filter, populatePath, populateFields) {
  return Booking.find(filter).sort({ bookedAt: -1 }).populate(populatePath, populateFields).lean();
}

/**
 * Retrieves all bookings for a user ordered newest first with public event summary fields.
 * @param {string | mongoose.Types.ObjectId} userId
 */
export async function findByUserIdWithEvent(userId) {
  return findSortedBookingsWithPopulate({ userId }, 'eventId', BOOKING_EVENT_SUMMARY_FIELDS);
}

/**
 * Finds a single booking by ID with an optional transaction session.
 * @param {string} bookingId
 * @param {mongoose.ClientSession | null} [session]
 */
export async function findById(bookingId, session = null) {
  const query = Booking.findById(bookingId);
  if (session) {
    query.session(session);
  }
  return query.lean();
}

/**
 * Atomically transitions an owner's CONFIRMED booking to CANCELLED with REFUNDED status.
 * @param {{ bookingId: string, userId: string, cancelledAt: Date }} params
 * @param {mongoose.ClientSession} session
 */
export async function cancelConfirmedBookingById({ bookingId, userId, cancelledAt }, session) {
  return Booking.findOneAndUpdate(
    {
      _id: bookingId,
      userId,
      status: 'CONFIRMED',
    },
    {
      $set: {
        status: 'CANCELLED',
        cancelledAt,
        refundStatus: 'REFUNDED',
      },
    },
    { new: true, session }
  ).lean();
}

/**
 * Retrieves all bookings for an event ordered newest first with permitted user summary fields.
 * @param {string | mongoose.Types.ObjectId} eventId
 */
export async function findByEventIdWithUser(eventId) {
  return findSortedBookingsWithPopulate({ eventId }, 'userId', BOOKING_USER_SUMMARY_FIELDS);
}

export default {
  countConfirmedTicketsByEventId,
  cancelConfirmedBookingsByEventId,
  hasBookingsForEvent,
  create,
  findByUserIdWithEvent,
  findById,
  cancelConfirmedBookingById,
  findByEventIdWithUser,
};
