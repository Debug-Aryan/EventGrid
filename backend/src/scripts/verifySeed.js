import { EVENT_CATEGORIES } from '../constants/events.js';
import { ROLES } from '../constants/roles.js';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import IdempotencyRecord from '../models/IdempotencyRecord.js';
import User from '../models/User.js';
import { isDirectExecution, runWithDatabase } from './scriptRunner.js';

const EXPECTED_USER_COUNT = 5;
const EXPECTED_EVENT_COUNT = 12;
const EXPECTED_PER_CATEGORY = 3;
const MIN_EVENT_SEATS = 130;
const MAX_EVENT_SEATS = 150;
const MIN_TICKETS_PER_BOOKING = 5;
const MAX_TICKETS_PER_BOOKING = 10;

function assertCheck(failures, condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

/**
 * Fetches all seeded collections from MongoDB and evaluates data integrity and requirements.
 */
export async function verifySeed() {
  const [users, events, bookings, idempotencyRecords] = await Promise.all([
    User.find({}).lean(),
    Event.find({}).lean(),
    Booking.find({}).lean(),
    IdempotencyRecord.find({}).lean(),
  ]);

  const failures = [];
  const admins = users.filter((u) => u.role === ROLES.ADMIN);
  const regularUsers = users.filter((u) => u.role === ROLES.USER);

  // 1. Admin & User checks
  assertCheck(failures, admins.length === 1, `Expected 1 ADMIN user, found ${admins.length}`);
  assertCheck(
    failures,
    regularUsers.length === EXPECTED_USER_COUNT,
    `Expected ${EXPECTED_USER_COUNT} regular USERs, found ${regularUsers.length}`
  );

  const uniqueEmails = new Set(users.map((u) => u.email));
  assertCheck(
    failures,
    uniqueEmails.size === users.length,
    `Duplicate user emails detected (${users.length} docs vs ${uniqueEmails.size} unique)`
  );

  for (const user of regularUsers) {
    assertCheck(
      failures,
      /^[a-z]+@gmail\.com$/.test(user.email),
      `User ${user.name} has non-matching email format: ${user.email}`
    );
  }

  // 2. Event checks
  assertCheck(
    failures,
    events.length === EXPECTED_EVENT_COUNT,
    `Expected ${EXPECTED_EVENT_COUNT} events, found ${events.length}`
  );

  const uniqueEventCodes = new Set(events.map((e) => e.eventCode));
  assertCheck(
    failures,
    uniqueEventCodes.size === events.length,
    `Duplicate eventCodes detected (${events.length} docs vs ${uniqueEventCodes.size} unique)`
  );

  const categoryCounts = Object.fromEntries(
    Object.values(EVENT_CATEGORIES).map((category) => [category, 0])
  );

  const now = new Date();
  for (const event of events) {
    categoryCounts[event.category] = (categoryCounts[event.category] || 0) + 1;

    assertCheck(
      failures,
      event.venue.toLowerCase().includes('india'),
      `Event ${event.eventCode} venue must be in India: ${event.venue}`
    );
    assertCheck(
      failures,
      event.totalSeats >= MIN_EVENT_SEATS && event.totalSeats <= MAX_EVENT_SEATS,
      `Event ${event.eventCode} totalSeats (${event.totalSeats}) outside range ${MIN_EVENT_SEATS}-${MAX_EVENT_SEATS}`
    );
    assertCheck(
      failures,
      new Date(event.startTime) > now && new Date(event.endTime) > new Date(event.startTime),
      `Event ${event.eventCode} has invalid schedule`
    );
  }

  for (const [category, count] of Object.entries(categoryCounts)) {
    assertCheck(
      failures,
      count === EXPECTED_PER_CATEGORY,
      `Expected ${EXPECTED_PER_CATEGORY} events in category ${category}, found ${count}`
    );
  }

  // 3. Booking & Idempotency checks
  const confirmedBookings = bookings.filter((b) => b.status === 'CONFIRMED');
  const cancelledBookings = bookings.filter((b) => b.status === 'CANCELLED');

  assertCheck(failures, bookings.length > 0, 'Expected seeded bookings, found 0');
  assertCheck(
    failures,
    confirmedBookings.length > cancelledBookings.length && cancelledBookings.length > 0,
    `Expected mostly CONFIRMED and fewer CANCELLED bookings (confirmed=${confirmedBookings.length}, cancelled=${cancelledBookings.length})`
  );

  const bookingsByUser = new Map();
  const confirmedTicketsByEvent = new Map();

  for (const booking of bookings) {
    const uid = booking.userId.toString();
    const eid = booking.eventId.toString();

    bookingsByUser.set(uid, (bookingsByUser.get(uid) || 0) + 1);

    assertCheck(
      failures,
      booking.ticketCount >= MIN_TICKETS_PER_BOOKING &&
        booking.ticketCount <= MAX_TICKETS_PER_BOOKING,
      `Booking ${booking._id} ticketCount (${booking.ticketCount}) outside ${MIN_TICKETS_PER_BOOKING}-${MAX_TICKETS_PER_BOOKING}`
    );
    assertCheck(
      failures,
      booking.totalPrice === booking.ticketCount * booking.unitPrice,
      `Booking ${booking._id} totalPrice mismatch`
    );

    if (booking.status === 'CONFIRMED') {
      confirmedTicketsByEvent.set(
        eid,
        (confirmedTicketsByEvent.get(eid) || 0) + booking.ticketCount
      );
    } else if (booking.status === 'CANCELLED') {
      assertCheck(
        failures,
        Boolean(booking.cancelledAt) && booking.refundStatus === 'REFUNDED',
        `Cancelled booking ${booking._id} missing cancelledAt or REFUNDED status`
      );
    }
  }

  for (const user of regularUsers) {
    const count = bookingsByUser.get(user._id.toString()) || 0;
    assertCheck(failures, count >= 3, `User ${user.email} has insufficient bookings (${count})`);
  }

  for (const event of events) {
    const booked = confirmedTicketsByEvent.get(event._id.toString()) || 0;
    const expectedAvailable = event.totalSeats - booked;
    assertCheck(
      failures,
      event.availableSeats === expectedAvailable,
      `Event ${event.eventCode} availableSeats=${event.availableSeats}, expected=${expectedAvailable}`
    );
  }

  const bookingIds = new Set(bookings.map((b) => b._id.toString()));
  const idempotencyBookingIds = new Set(idempotencyRecords.map((r) => r.bookingId.toString()));
  const uniqueIdempotencyPairs = new Set(
    idempotencyRecords.map((r) => `${r.userId.toString()}::${r.key}`)
  );

  assertCheck(
    failures,
    idempotencyRecords.length === bookings.length,
    `IdempotencyRecord count (${idempotencyRecords.length}) does not match Booking count (${bookings.length})`
  );
  assertCheck(
    failures,
    uniqueIdempotencyPairs.size === idempotencyRecords.length,
    'Duplicate idempotency (userId, key) pairs detected'
  );
  for (const id of bookingIds) {
    assertCheck(
      failures,
      idempotencyBookingIds.has(id),
      `Booking ${id} is missing a corresponding IdempotencyRecord`
    );
  }

  const report = {
    passed: failures.length === 0,
    counts: {
      admins: admins.length,
      users: regularUsers.length,
      events: events.length,
      categoryCounts,
      bookings: bookings.length,
      confirmedBookings: confirmedBookings.length,
      cancelledBookings: cancelledBookings.length,
      idempotencyRecords: idempotencyRecords.length,
    },
    admins: admins.map((a) => ({ id: a._id.toString(), name: a.name, email: a.email })),
    users: regularUsers.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      bookingsCount: bookingsByUser.get(u._id.toString()) || 0,
    })),
    events: events.map((e) => ({
      id: e._id.toString(),
      eventCode: e.eventCode,
      category: e.category,
      name: e.name,
      venue: e.venue,
      totalSeats: e.totalSeats,
      availableSeats: e.availableSeats,
      confirmedBookedSeats: confirmedTicketsByEvent.get(e._id.toString()) || 0,
    })),
    failures,
  };

  return report;
}

if (isDirectExecution(import.meta.url)) {
  runWithDatabase(async () => {
    const report = await verifySeed();
    console.log(JSON.stringify(report, null, 2));
    if (!report.passed) {
      process.exitCode = 1;
    }
  }).catch((error) => {
    console.error('Verification failed:', error.message);
    process.exitCode = 1;
  });
}
