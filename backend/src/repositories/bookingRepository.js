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

export default {
  countConfirmedTicketsByEventId,
};
