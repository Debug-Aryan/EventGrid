import { randomInt } from 'node:crypto';
import { EVENT_ADMIN_STATUS } from '../constants/events.js';
import { ROLES } from '../constants/roles.js';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import idempotencyRepository from '../repositories/idempotencyRepository.js';
import bookingService from '../services/bookingService.js';
import { isDirectExecution, runWithDatabase } from './scriptRunner.js';

const DEFAULT_BOOKINGS_PER_USER = 4;
const DEFAULT_MIN_TICKETS = 5;
const DEFAULT_MAX_TICKETS = 10;
const DEFAULT_CANCEL_RATIO = 0.2;

function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildSeedIdempotencyKey(userId, slot) {
  return `seed-booking-${userId}-slot-${slot}`;
}

function selectRandomEventForUser(events, availableSeatsMap, userBookedEventIds, minTickets) {
  const eligible = events.filter(
    (event) => (availableSeatsMap.get(event._id.toString()) ?? 0) >= minTickets
  );
  if (eligible.length === 0) {
    return null;
  }

  const unbookedForUser = eligible.filter((event) => !userBookedEventIds.has(event._id.toString()));
  const pool = unbookedForUser.length > 0 ? unbookedForUser : eligible;
  return pool[randomInt(0, pool.length)];
}

async function cancelSubsetOfBookings(cancelRatio) {
  const totalBookings = await Booking.countDocuments();
  if (totalBookings === 0) {
    return 0;
  }

  const targetCancelled = Math.max(1, Math.floor(totalBookings * cancelRatio));
  const existingCancelled = await Booking.countDocuments({ status: 'CANCELLED' });
  const cancellationsNeeded = Math.max(0, targetCancelled - existingCancelled);

  if (cancellationsNeeded === 0) {
    return 0;
  }

  const confirmedBookings = shuffleArray(await Booking.find({ status: 'CONFIRMED' }).lean());
  const cancelledUserIds = new Set();
  const chosenBookings = [];

  for (const booking of confirmedBookings) {
    if (chosenBookings.length >= cancellationsNeeded) {
      break;
    }

    const userId = booking.userId.toString();
    if (!cancelledUserIds.has(userId)) {
      cancelledUserIds.add(userId);
      chosenBookings.push(booking);
    }
  }

  for (const booking of confirmedBookings) {
    if (chosenBookings.length >= cancellationsNeeded) {
      break;
    }
    if (!chosenBookings.some((picked) => picked._id.toString() === booking._id.toString())) {
      chosenBookings.push(booking);
    }
  }

  let cancelledCount = 0;
  for (const booking of chosenBookings) {
    await bookingService.cancelBooking({
      bookingId: booking._id.toString(),
      userId: booking.userId.toString(),
    });
    cancelledCount += 1;
  }

  return cancelledCount;
}

/**
 * Idempotently seeds bookings by randomly pairing seeded users with upcoming published events,
 * maintaining IdempotencyRecord entries and leaving most bookings CONFIRMED with fewer CANCELLED.
 */
export async function seedBookings({
  bookingsPerUser = DEFAULT_BOOKINGS_PER_USER,
  minTickets = DEFAULT_MIN_TICKETS,
  maxTickets = DEFAULT_MAX_TICKETS,
  cancelRatio = DEFAULT_CANCEL_RATIO,
} = {}) {
  const now = new Date();
  const users = await User.find({ role: ROLES.USER, isActive: true }).lean();
  if (users.length === 0) {
    throw new Error('No active USER accounts found. Seed users before seeding bookings.');
  }

  const events = await Event.find({
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
    startTime: { $gt: now },
  }).lean();
  if (events.length === 0) {
    throw new Error('No upcoming published events found. Seed events before seeding bookings.');
  }

  const availableSeatsMap = new Map(
    events.map((event) => [event._id.toString(), event.availableSeats])
  );

  const existingBookings = await Booking.find({}, 'userId eventId').lean();
  const bookedEventIdsByUserId = new Map();
  for (const booking of existingBookings) {
    const uid = booking.userId.toString();
    if (!bookedEventIdsByUserId.has(uid)) {
      bookedEventIdsByUserId.set(uid, new Set());
    }
    bookedEventIdsByUserId.get(uid).add(booking.eventId.toString());
  }

  let created = 0;
  let skipped = 0;
  const randomizedUsers = shuffleArray(users);

  for (const user of randomizedUsers) {
    const userId = user._id.toString();
    if (!bookedEventIdsByUserId.has(userId)) {
      bookedEventIdsByUserId.set(userId, new Set());
    }
    const userBookedSet = bookedEventIdsByUserId.get(userId);

    for (let slot = 1; slot <= bookingsPerUser; slot += 1) {
      const idempotencyKey = buildSeedIdempotencyKey(userId, slot);
      const existingRecord = await idempotencyRepository.findByUserAndKey(userId, idempotencyKey);
      if (existingRecord) {
        skipped += 1;
        continue;
      }

      const chosenEvent = selectRandomEventForUser(
        events,
        availableSeatsMap,
        userBookedSet,
        minTickets
      );
      if (!chosenEvent) {
        throw new Error(
          `Insufficient available seats across events to book at least ${minTickets} tickets for user ${user.email}.`
        );
      }

      const eventId = chosenEvent._id.toString();
      const seatsLeft = availableSeatsMap.get(eventId) ?? 0;
      const ticketCap = Math.min(maxTickets, seatsLeft);
      const tickets = randomInt(minTickets, ticketCap + 1);

      await bookingService.bookTickets({
        userId,
        eventId,
        tickets,
        idempotencyKey,
      });

      availableSeatsMap.set(eventId, seatsLeft - tickets);
      userBookedSet.add(eventId);
      created += 1;
    }
  }

  const cancelledNow = await cancelSubsetOfBookings(cancelRatio);
  const confirmedTotal = await Booking.countDocuments({ status: 'CONFIRMED' });
  const cancelledTotal = await Booking.countDocuments({ status: 'CANCELLED' });

  return {
    usersProcessed: users.length,
    created,
    skipped,
    cancelledNow,
    confirmedTotal,
    cancelledTotal,
    totalBookings: confirmedTotal + cancelledTotal,
  };
}

if (isDirectExecution(import.meta.url)) {
  runWithDatabase(async () => {
    const result = await seedBookings();
    console.log(
      `Bookings seed complete: created=${result.created}, skipped=${result.skipped}, cancelledNow=${result.cancelledNow}, confirmedTotal=${result.confirmedTotal}, cancelledTotal=${result.cancelledTotal}`
    );
  }).catch((error) => {
    console.error('Failed to seed bookings:', error.message);
    process.exitCode = 1;
  });
}
