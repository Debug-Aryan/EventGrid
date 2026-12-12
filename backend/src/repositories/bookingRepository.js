import mongoose from 'mongoose';
import Booking from '../models/Booking.js';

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

export default {
  countConfirmedTicketsByEventId,
  cancelConfirmedBookingsByEventId,
};
