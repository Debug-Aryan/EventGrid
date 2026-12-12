import { createHash } from 'node:crypto';
import { EVENT_ADMIN_STATUS } from '../constants/events.js';
import bookingRepository from '../repositories/bookingRepository.js';
import eventRepository from '../repositories/eventRepository.js';
import idempotencyRepository from '../repositories/idempotencyRepository.js';
import { AppError } from '../utils/AppError.js';
import { runInTransaction } from '../utils/transaction.js';

const IDEMPOTENCY_CONFLICT_MESSAGE =
  'Idempotency key has already been used with a different request payload';

function computeRequestHash({ eventId, tickets }) {
  return createHash('sha256')
    .update(JSON.stringify({ eventId: eventId.toString(), tickets }))
    .digest('hex');
}

function sanitizeBooking(booking) {
  return {
    id: booking._id.toString(),
    userId: booking.userId.toString(),
    eventId: booking.eventId.toString(),
    ticketCount: booking.ticketCount,
    unitPrice: booking.unitPrice,
    totalPrice: booking.totalPrice,
    status: booking.status,
    bookedAt: booking.bookedAt instanceof Date ? booking.bookedAt.toISOString() : booking.bookedAt,
    createdAt:
      booking.createdAt instanceof Date ? booking.createdAt.toISOString() : booking.createdAt,
    updatedAt:
      booking.updatedAt instanceof Date ? booking.updatedAt.toISOString() : booking.updatedAt,
  };
}

function resolveIdempotentMatch(existingRecord, requestHash) {
  if (existingRecord.requestHash !== requestHash) {
    throw new AppError(IDEMPOTENCY_CONFLICT_MESSAGE, 409);
  }

  return {
    statusCode: existingRecord.responseStatus,
    body: existingRecord.responseBody,
  };
}

async function resolveReservationFailure(eventId, now, session) {
  const existingEvent = await eventRepository.findPublicEventById(eventId, session);
  if (!existingEvent) {
    throw new AppError('Event not found', 404);
  }

  if (existingEvent.adminStatus !== EVENT_ADMIN_STATUS.PUBLISHED) {
    throw new AppError('Cancelled events cannot be booked', 409);
  }

  if (new Date(existingEvent.startTime) <= now) {
    throw new AppError('Event booking window has closed', 409);
  }

  throw new AppError('Not enough available seats', 409);
}

/**
 * Books tickets for an upcoming published event atomically with idempotency protection.
 * @param {{ userId: string, eventId: string, tickets: number, idempotencyKey: string }} input
 */
export async function bookTickets({ userId, eventId, tickets, idempotencyKey }) {
  await idempotencyRepository.ensureIndexes();

  const normalizedKey = idempotencyKey.trim();
  const requestHash = computeRequestHash({ eventId, tickets });

  const existingRecord = await idempotencyRepository.findByUserAndKey(userId, normalizedKey);
  if (existingRecord) {
    return resolveIdempotentMatch(existingRecord, requestHash);
  }

  try {
    return await runInTransaction(async (session) => {
      const txExisting = await idempotencyRepository.findByUserAndKey(
        userId,
        normalizedKey,
        session
      );
      if (txExisting) {
        return resolveIdempotentMatch(txExisting, requestHash);
      }

      const now = new Date();
      const reservedEvent = await eventRepository.reserveSeats(eventId, tickets, now, session);
      if (!reservedEvent) {
        await resolveReservationFailure(eventId, now, session);
      }

      const unitPrice = reservedEvent.ticketPrice;
      const totalPrice = unitPrice * tickets;

      const createdBooking = await bookingRepository.create(
        {
          userId,
          eventId,
          ticketCount: tickets,
          unitPrice,
          totalPrice,
          bookedAt: now,
          status: 'CONFIRMED',
          cancelledAt: null,
          refundStatus: null,
        },
        session
      );

      const responseStatus = 201;
      const responseBody = {
        success: true,
        message: 'Tickets booked successfully',
        data: {
          booking: sanitizeBooking(createdBooking),
        },
      };

      await idempotencyRepository.create(
        {
          userId,
          key: normalizedKey,
          requestHash,
          bookingId: createdBooking._id,
          responseStatus,
          responseBody,
        },
        session
      );

      return {
        statusCode: responseStatus,
        body: responseBody,
      };
    });
  } catch (error) {
    if (error.code === 11000) {
      const committedRecord = await idempotencyRepository.findByUserAndKey(userId, normalizedKey);
      if (committedRecord) {
        return resolveIdempotentMatch(committedRecord, requestHash);
      }
    }

    throw error;
  }
}

export default {
  bookTickets,
};
