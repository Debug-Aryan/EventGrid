import { createHash } from 'node:crypto';
import { EVENT_ADMIN_STATUS } from '../constants/events.js';
import bookingRepository from '../repositories/bookingRepository.js';
import eventRepository from '../repositories/eventRepository.js';
import idempotencyRepository from '../repositories/idempotencyRepository.js';
import { AppError } from '../utils/AppError.js';
import { runInTransaction } from '../utils/transaction.js';

const IDEMPOTENCY_CONFLICT_MESSAGE =
  'Idempotency key has already been used with a different request payload';
const CANCEL_WINDOW_CLOSED_MESSAGE = 'Bookings cannot be cancelled at or after event start time';
const BOOKING_CREATED_STATUS = 201;
const BOOKING_CREATED_MESSAGE = 'Tickets booked successfully';

function computeRequestHash({ eventId, tickets }) {
  return createHash('sha256')
    .update(JSON.stringify({ eventId: eventId.toString(), tickets }))
    .digest('hex');
}

function toIsoTimestamp(value) {
  return value instanceof Date ? value.toISOString() : value;
}

function sanitizeBooking(booking, eventId = booking.eventId.toString()) {
  return {
    id: booking._id.toString(),
    userId: booking.userId.toString(),
    eventId,
    ticketCount: booking.ticketCount,
    unitPrice: booking.unitPrice,
    totalPrice: booking.totalPrice,
    status: booking.status,
    bookedAt: toIsoTimestamp(booking.bookedAt),
    createdAt: toIsoTimestamp(booking.createdAt),
    updatedAt: toIsoTimestamp(booking.updatedAt),
  };
}

function sanitizeEventSummary(event) {
  if (!event) {
    return null;
  }

  return {
    id: event._id.toString(),
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startTime: toIsoTimestamp(event.startTime),
    endTime: toIsoTimestamp(event.endTime),
    adminStatus: event.adminStatus,
  };
}

function buildSuccessResponse(booking) {
  return {
    success: true,
    message: BOOKING_CREATED_MESSAGE,
    data: {
      booking: sanitizeBooking(booking),
    },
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

async function executeBookingTransaction(
  { userId, eventId, tickets, normalizedKey, requestHash },
  session
) {
  const txExisting = await idempotencyRepository.findByUserAndKey(userId, normalizedKey, session);
  if (txExisting) {
    return resolveIdempotentMatch(txExisting, requestHash);
  }

  const now = new Date();
  const reservedEvent = await eventRepository.reserveSeats(eventId, tickets, now, session);
  if (!reservedEvent) {
    await resolveReservationFailure(eventId, now, session);
  }

  const unitPrice = reservedEvent.ticketPrice;
  const createdBooking = await bookingRepository.create(
    {
      userId,
      eventId,
      ticketCount: tickets,
      unitPrice,
      totalPrice: unitPrice * tickets,
      bookedAt: now,
      status: 'CONFIRMED',
      cancelledAt: null,
      refundStatus: null,
    },
    session
  );

  const responseBody = buildSuccessResponse(createdBooking);

  await idempotencyRepository.create(
    {
      userId,
      key: normalizedKey,
      requestHash,
      bookingId: createdBooking._id,
      responseStatus: BOOKING_CREATED_STATUS,
      responseBody,
    },
    session
  );

  return {
    statusCode: BOOKING_CREATED_STATUS,
    body: responseBody,
  };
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
    return await runInTransaction((session) =>
      executeBookingTransaction({ userId, eventId, tickets, normalizedKey, requestHash }, session)
    );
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

function sanitizeBookingHistoryItem(booking) {
  const populatedEvent = booking.eventId?._id ? booking.eventId : null;
  const eventId = populatedEvent ? populatedEvent._id.toString() : booking.eventId.toString();

  return {
    ...sanitizeBooking(booking, eventId),
    cancelledAt: toIsoTimestamp(booking.cancelledAt ?? null),
    refundStatus: booking.refundStatus ?? null,
    event: sanitizeEventSummary(populatedEvent),
  };
}

/**
 * Retrieves the authenticated user's booking history ordered newest first.
 * @param {string} userId
 */
export async function getMyBookings(userId) {
  const bookings = await bookingRepository.findByUserIdWithEvent(userId);
  return bookings.map(sanitizeBookingHistoryItem);
}

function sanitizeCancelledBooking(booking) {
  return {
    ...sanitizeBooking(booking),
    cancelledAt: toIsoTimestamp(booking.cancelledAt ?? null),
    refundStatus: booking.refundStatus ?? null,
  };
}

function ensureBookingCanBeCancelled(existingBooking, userId, event, now) {
  if (existingBooking.userId.toString() !== userId) {
    throw new AppError('You do not have permission to cancel this booking', 403);
  }

  if (existingBooking.status !== 'CONFIRMED') {
    throw new AppError('Only confirmed bookings can be cancelled', 409);
  }

  if (!event) {
    throw new AppError('Event not found', 404);
  }

  if (new Date(event.startTime) <= now) {
    throw new AppError(CANCEL_WINDOW_CLOSED_MESSAGE, 409);
  }
}

async function executeBookingCancellation({ bookingId, userId }, session) {
  const existingBooking = await bookingRepository.findById(bookingId, session);
  if (!existingBooking) {
    throw new AppError('Booking not found', 404);
  }

  const now = new Date();
  const event = await eventRepository.findPublicEventById(existingBooking.eventId, session);
  ensureBookingCanBeCancelled(existingBooking, userId, event, now);

  const updatedBooking = await bookingRepository.cancelConfirmedBookingById(
    { bookingId, userId, cancelledAt: now },
    session
  );
  if (!updatedBooking) {
    throw new AppError('Booking could not be cancelled due to a state conflict', 409);
  }

  const updatedEvent = await eventRepository.restoreAvailableSeats(
    existingBooking.eventId,
    existingBooking.ticketCount,
    now,
    session
  );
  if (!updatedEvent) {
    throw new AppError(CANCEL_WINDOW_CLOSED_MESSAGE, 409);
  }

  return updatedBooking;
}

/**
 * Cancels an authenticated user's confirmed booking before event startTime and restores seats atomically.
 * @param {{ bookingId: string, userId: string }} input
 */
export async function cancelBooking({ bookingId, userId }) {
  const cancelledBooking = await runInTransaction((session) =>
    executeBookingCancellation({ bookingId, userId }, session)
  );

  return sanitizeCancelledBooking(cancelledBooking);
}

function sanitizeUserSummary(user) {
  if (!user) {
    return null;
  }

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

function sanitizeAdminBookingAuditItem(booking) {
  const populatedUser = booking.userId?._id ? booking.userId : null;
  const userId = populatedUser ? populatedUser._id.toString() : booking.userId.toString();

  return {
    ...sanitizeBooking({ ...booking, userId }),
    cancelledAt: toIsoTimestamp(booking.cancelledAt ?? null),
    refundStatus: booking.refundStatus ?? null,
    user: sanitizeUserSummary(populatedUser),
  };
}

/**
 * Retrieves all bookings for a target event (CONFIRMED and CANCELLED) for admin audit.
 * @param {string} eventId
 */
export async function getEventBookingsForAdmin(eventId) {
  const event = await eventRepository.findPublicEventById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  const bookings = await bookingRepository.findByEventIdWithUser(eventId);
  return bookings.map(sanitizeAdminBookingAuditItem);
}

export default {
  bookTickets,
  getMyBookings,
  cancelBooking,
  getEventBookingsForAdmin,
};
