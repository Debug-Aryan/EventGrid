import fs from 'node:fs';
import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import app from '../../app.js';
import { EVENT_ADMIN_STATUS, EVENT_CATEGORIES } from '../../constants/events.js';
import { ROLES } from '../../constants/roles.js';
import Booking from '../../models/Booking.js';
import Event from '../../models/Event.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

let mongoServer;
let mongoUri;
let sequence = 0;

function buildEventPayload(overrides = {}) {
  const now = Date.now();
  sequence += 1;

  return {
    eventCode: `EVT-CAN-${sequence}`,
    name: `Cancelable Event ${sequence}`,
    description: 'Event cancellation test fixture',
    venue: 'Central Arena',
    category: EVENT_CATEGORIES.CONCERT,
    startTime: new Date(now + 3 * DAY_MS),
    endTime: new Date(now + 3 * DAY_MS + 3 * HOUR_MS),
    ticketPrice: 600,
    totalSeats: 100,
    availableSeats: 90,
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
    ...overrides,
  };
}

async function seedEvent(overrides = {}) {
  return Event.create(buildEventPayload(overrides));
}

async function seedBooking({
  userId,
  eventId,
  ticketCount = 2,
  unitPrice = 600,
  status = 'CONFIRMED',
  cancelledAt = status === 'CANCELLED' ? new Date() : null,
  refundStatus = status === 'CANCELLED' ? 'REFUNDED' : null,
  bookedAt = new Date(),
} = {}) {
  return Booking.create({
    userId: userId || new mongoose.Types.ObjectId(),
    eventId,
    ticketCount,
    unitPrice,
    totalPrice: ticketCount * unitPrice,
    bookedAt,
    status,
    cancelledAt,
    refundStatus,
  });
}

async function registerAndLoginUser({
  name = 'Test User',
  email = 'user@example.com',
  password = 'StrongPassword123',
  role = ROLES.USER,
} = {}) {
  await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
  });

  if (role !== ROLES.USER) {
    await mongoose.connection
      .collection('users')
      .updateOne({ email: email.trim().toLowerCase() }, { $set: { role } });
  }

  const loginResponse = await request(app).post('/api/auth/login').send({
    email,
    password,
  });

  return {
    token: loginResponse.body.data.token,
    user: loginResponse.body.data.user,
  };
}

describe('POST /api/events/:id/cancel', () => {
  beforeAll(async () => {
    if (process.env.MONGODB_TEST_URI) {
      mongoUri = process.env.MONGODB_TEST_URI;
      await mongoose.connect(mongoUri);
    } else {
      const options = fs.existsSync(LOCAL_MONGOD_PATH)
        ? { binary: { systemBinary: LOCAL_MONGOD_PATH, version: '8.0.10' } }
        : {};
      mongoServer = await MongoMemoryReplSet.create({
        replSet: { count: 1 },
        ...options,
      });
      mongoUri = mongoServer.getUri();
      await mongoose.connect(mongoUri);
    }

    await Event.init();
    await Booking.init();
  }, 60000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }, 60000);

  beforeEach(async () => {
    sequence = 0;
    jest.restoreAllMocks();
    jest.useRealTimers();
    if (mongoose.connection.readyState === 0 && mongoUri) {
      await mongoose.connect(mongoUri);
    }
    const collections = mongoose.connection.collections;
    for (const collection of Object.values(collections)) {
      await collection.deleteMany({});
    }
  });

  describe('Authorization', () => {
    it('1. Rejects guest cancellation request with HTTP 401', async () => {
      // Arrange
      const event = await seedEvent();
      const booking = await seedBooking({ eventId: event._id, status: 'CONFIRMED' });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .send({ cancellationReason: 'Guest attempt' });

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      const persistedEvent = await Event.findById(event._id).lean();
      const persistedBooking = await Booking.findById(booking._id).lean();
      expect(persistedEvent.adminStatus).toBe(EVENT_ADMIN_STATUS.PUBLISHED);
      expect(persistedBooking.status).toBe('CONFIRMED');
    });

    it('2. Rejects authenticated USER cancellation request with HTTP 403', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent();
      const booking = await seedBooking({ eventId: event._id, status: 'CONFIRMED' });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Regular user attempt' });

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      const persistedEvent = await Event.findById(event._id).lean();
      const persistedBooking = await Booking.findById(booking._id).lean();
      expect(persistedEvent.adminStatus).toBe(EVENT_ADMIN_STATUS.PUBLISHED);
      expect(persistedBooking.status).toBe('CONFIRMED');
    });

    it('3. Allows authenticated ADMIN to cancel an eligible event and returns HTTP 200', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Venue maintenance' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Successful event cancellation', () => {
    it('4. Sets adminStatus to CANCELLED, records reason and server UTC cancelledAt, and returns public { success, message, data } envelope', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ eventCode: 'EVT-CAN-PUB' });
      const beforeCancel = new Date();

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: '  Artist unavailable due to illness  ' });

      const afterCancel = new Date();

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          event: expect.objectContaining({
            id: event._id.toString(),
            eventCode: 'EVT-CAN-PUB',
            name: event.name,
            totalSeats: event.totalSeats,
            availableSeats: event.availableSeats,
            adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
          }),
        },
      });
      expect(response.body.data.event._id).toBeUndefined();
      expect(response.body.data.event.__v).toBeUndefined();

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.adminStatus).toBe(EVENT_ADMIN_STATUS.CANCELLED);
      expect(persistedEvent.cancellationReason).toBe('Artist unavailable due to illness');
      expect(persistedEvent.cancelledAt).toBeInstanceOf(Date);
      expect(persistedEvent.cancelledAt.getTime()).toBeGreaterThanOrEqual(beforeCancel.getTime());
      expect(persistedEvent.cancelledAt.getTime()).toBeLessThanOrEqual(afterCancel.getTime());
    });

    it('5. Cancelled event immediately becomes non-bookable and is excluded from public listings and searches', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const targetEvent = await seedEvent({ name: 'Cancelled Rock Night' });
      const activeEvent = await seedEvent({ name: 'Active Rock Night' });

      // Act
      const cancelResponse = await request(app)
        .post(`/api/events/${targetEvent._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Safety advisory' });

      const listResponse = await request(app).get('/api/events');
      const searchResponse = await request(app).get('/api/events/search?name=Rock');
      const detailsResponse = await request(app).get(`/api/events/${targetEvent._id.toString()}`);

      // Assert
      expect(cancelResponse.status).toBe(200);
      expect(listResponse.status).toBe(200);
      expect(listResponse.body.data.events.map((e) => e.id)).toEqual([activeEvent._id.toString()]);
      expect(searchResponse.status).toBe(200);
      expect(searchResponse.body.data.events.map((e) => e.id)).toEqual([
        activeEvent._id.toString(),
      ]);
      expect(detailsResponse.status).toBe(200);
      expect(detailsResponse.body.data.event.adminStatus).toBe(EVENT_ADMIN_STATUS.CANCELLED);
    });
  });

  describe('Confirmed booking cancellation and simulated refunds', () => {
    it('6. Transitions all CONFIRMED bookings to CANCELLED with refundStatus REFUNDED while preserving ticket history', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ ticketPrice: 800, totalSeats: 100, availableSeats: 93 });
      const otherEvent = await seedEvent({ ticketPrice: 500, totalSeats: 50, availableSeats: 48 });

      const bookingOneBookedAt = new Date(Date.now() - 2 * DAY_MS);
      const bookingTwoBookedAt = new Date(Date.now() - DAY_MS);

      const bookingOne = await seedBooking({
        eventId: event._id,
        ticketCount: 3,
        unitPrice: 800,
        status: 'CONFIRMED',
        bookedAt: bookingOneBookedAt,
      });
      const bookingTwo = await seedBooking({
        eventId: event._id,
        ticketCount: 4,
        unitPrice: 700,
        status: 'CONFIRMED',
        bookedAt: bookingTwoBookedAt,
      });
      const unrelatedBooking = await seedBooking({
        eventId: otherEvent._id,
        ticketCount: 2,
        unitPrice: 500,
        status: 'CONFIRMED',
      });

      const beforeCancel = new Date();

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Severe weather' });

      const afterCancel = new Date();

      // Assert
      expect(response.status).toBe(200);

      const persistedOne = await Booking.findById(bookingOne._id).lean();
      expect(persistedOne.status).toBe('CANCELLED');
      expect(persistedOne.refundStatus).toBe('REFUNDED');
      expect(persistedOne.cancelledAt).toBeInstanceOf(Date);
      expect(persistedOne.cancelledAt.getTime()).toBeGreaterThanOrEqual(beforeCancel.getTime());
      expect(persistedOne.cancelledAt.getTime()).toBeLessThanOrEqual(afterCancel.getTime());
      expect(persistedOne.ticketCount).toBe(3);
      expect(persistedOne.unitPrice).toBe(800);
      expect(persistedOne.totalPrice).toBe(2400);
      expect(persistedOne.bookedAt.toISOString()).toBe(bookingOneBookedAt.toISOString());

      const persistedTwo = await Booking.findById(bookingTwo._id).lean();
      expect(persistedTwo.status).toBe('CANCELLED');
      expect(persistedTwo.refundStatus).toBe('REFUNDED');
      expect(persistedTwo.cancelledAt).toBeInstanceOf(Date);
      expect(persistedTwo.ticketCount).toBe(4);
      expect(persistedTwo.unitPrice).toBe(700);
      expect(persistedTwo.totalPrice).toBe(2800);
      expect(persistedTwo.bookedAt.toISOString()).toBe(bookingTwoBookedAt.toISOString());

      const persistedUnrelated = await Booking.findById(unrelatedBooking._id).lean();
      expect(persistedUnrelated.status).toBe('CONFIRMED');
      expect(persistedUnrelated.refundStatus).toBeNull();
      expect(persistedUnrelated.cancelledAt).toBeNull();
    });

    it('7. Leaves already CANCELLED bookings unchanged while refunding active CONFIRMED bookings', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();
      const priorCancelDate = new Date(Date.now() - DAY_MS);

      const alreadyCancelled = await seedBooking({
        eventId: event._id,
        ticketCount: 2,
        unitPrice: 600,
        status: 'CANCELLED',
        cancelledAt: priorCancelDate,
        refundStatus: null,
      });
      const confirmedBooking = await seedBooking({
        eventId: event._id,
        ticketCount: 5,
        unitPrice: 600,
        status: 'CONFIRMED',
      });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Scheduling conflict' });

      // Assert
      expect(response.status).toBe(200);

      const persistedPriorCancelled = await Booking.findById(alreadyCancelled._id).lean();
      expect(persistedPriorCancelled.status).toBe('CANCELLED');
      expect(persistedPriorCancelled.cancelledAt.toISOString()).toBe(priorCancelDate.toISOString());
      expect(persistedPriorCancelled.refundStatus).toBeNull();

      const persistedConfirmed = await Booking.findById(confirmedBooking._id).lean();
      expect(persistedConfirmed.status).toBe('CANCELLED');
      expect(persistedConfirmed.refundStatus).toBe('REFUNDED');
    });
  });

  describe('Cancellation eligibility and time boundaries', () => {
    it('8. Allows cancelling both an upcoming event and a currently LIVE event while now < endTime', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const now = Date.now();
      const upcomingEvent = await seedEvent({
        startTime: new Date(now + 2 * DAY_MS),
        endTime: new Date(now + 2 * DAY_MS + 3 * HOUR_MS),
      });
      const liveEvent = await seedEvent({
        startTime: new Date(now - HOUR_MS),
        endTime: new Date(now + 2 * HOUR_MS),
      });

      // Act
      const upcomingResponse = await request(app)
        .post(`/api/events/${upcomingEvent._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Pre-event cancellation' });

      const liveResponse = await request(app)
        .post(`/api/events/${liveEvent._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Emergency evacuation mid-event' });

      // Assert
      expect(upcomingResponse.status).toBe(200);
      expect(upcomingResponse.body.data.event.adminStatus).toBe(EVENT_ADMIN_STATUS.CANCELLED);
      expect(liveResponse.status).toBe(200);
      expect(liveResponse.body.data.event.adminStatus).toBe(EVENT_ADMIN_STATUS.CANCELLED);
    });

    it('9. Rejects cancelling an event at exact endTime and after endTime using controlled server time', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const baseNow = Date.now();
      const boundaryEnd = new Date(baseNow + 10 * MINUTE_MS);
      const exactBoundaryEvent = await seedEvent({
        startTime: new Date(baseNow + 2 * MINUTE_MS),
        endTime: boundaryEnd,
      });
      const pastEvent = await seedEvent({
        startTime: new Date(baseNow - 4 * HOUR_MS),
        endTime: new Date(baseNow - HOUR_MS),
      });
      const confirmedBooking = await seedBooking({
        eventId: exactBoundaryEvent._id,
        status: 'CONFIRMED',
      });

      // Act — test exact endTime boundary with controlled Date (no sleeps, real HTTP timers intact)
      let exactBoundaryResponse;
      jest.useFakeTimers({
        now: boundaryEnd.getTime(),
        doNotFake: [
          'hrtime',
          'nextTick',
          'performance',
          'queueMicrotask',
          'setImmediate',
          'clearImmediate',
          'setInterval',
          'clearInterval',
          'setTimeout',
          'clearTimeout',
        ],
      });
      try {
        exactBoundaryResponse = await request(app)
          .post(`/api/events/${exactBoundaryEvent._id.toString()}/cancel`)
          .set('Authorization', `Bearer ${token}`)
          .send({ cancellationReason: 'Too late exact boundary' });
      } finally {
        jest.useRealTimers();
      }

      const pastResponse = await request(app)
        .post(`/api/events/${pastEvent._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Too late after completion' });

      // Assert
      expect([400, 409]).toContain(exactBoundaryResponse.status);
      expect(exactBoundaryResponse.body.success).toBe(false);
      expect([400, 409]).toContain(pastResponse.status);
      expect(pastResponse.body.success).toBe(false);

      const persistedExact = await Event.findById(exactBoundaryEvent._id).lean();
      expect(persistedExact.adminStatus).toBe(EVENT_ADMIN_STATUS.PUBLISHED);
      expect(persistedExact.cancelledAt).toBeNull();
      const persistedBooking = await Booking.findById(confirmedBooking._id).lean();
      expect(persistedBooking.status).toBe('CONFIRMED');
      expect(persistedBooking.refundStatus).toBeNull();
    });

    it('10. Rejects cancelling an already CANCELLED event and preserves original metadata', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const originalCancelledAt = new Date(Date.now() - HOUR_MS);
      const cancelledEvent = await seedEvent({
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
        cancellationReason: 'Original cancellation reason',
        cancelledAt: originalCancelledAt,
      });

      // Act
      const response = await request(app)
        .post(`/api/events/${cancelledEvent._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Second attempt' });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(cancelledEvent._id).lean();
      expect(persisted.adminStatus).toBe(EVENT_ADMIN_STATUS.CANCELLED);
      expect(persisted.cancellationReason).toBe('Original cancellation reason');
      expect(persisted.cancelledAt.toISOString()).toBe(originalCancelledAt.toISOString());
    });
  });

  describe('Request validation', () => {
    it('11. Rejects invalid event ID format with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(app)
        .post('/api/events/not-a-valid-id/cancel')
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Valid reason' });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('12. Returns HTTP 404 when valid ObjectId does not correspond to any event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      // Act
      const response = await request(app)
        .post(`/api/events/${nonExistentId}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Valid reason' });

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('13. Rejects missing, blank, or non-string cancellationReason with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const emptyBodyResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({});

      const blankReasonResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: '    ' });

      const nonStringReasonResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 12345 });

      // Assert
      expect(emptyBodyResponse.status).toBe(400);
      expect(blankReasonResponse.status).toBe(400);
      expect(nonStringReasonResponse.status).toBe(400);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.adminStatus).toBe(EVENT_ADMIN_STATUS.PUBLISHED);
      expect(persisted.cancellationReason).toBeNull();
    });

    it('14. Prevents client-supplied status, cancelledAt, or other server-managed fields from overriding system values', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 90 });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          cancellationReason: 'Valid reason',
          adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
          cancelledAt: '2020-01-01T00:00:00.000Z',
          availableSeats: 500,
        });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.adminStatus).toBe(EVENT_ADMIN_STATUS.PUBLISHED);
      expect(persisted.cancelledAt).toBeNull();
      expect(persisted.availableSeats).toBe(90);
    });
  });

  describe('Transaction and data integrity', () => {
    it('15. Rolls back event cancellation and booking updates atomically when a transaction step fails', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();
      const bookingOne = await seedBooking({
        eventId: event._id,
        ticketCount: 2,
        status: 'CONFIRMED',
      });
      const bookingTwo = await seedBooking({
        eventId: event._id,
        ticketCount: 3,
        status: 'CONFIRMED',
      });

      jest.spyOn(Booking, 'updateMany').mockRejectedValueOnce(new Error('Simulated DB failure'));

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({ cancellationReason: 'Rollback test' });

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        success: false,
        message: 'Internal server error',
      });

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.adminStatus).toBe(EVENT_ADMIN_STATUS.PUBLISHED);
      expect(persistedEvent.cancellationReason).toBeNull();
      expect(persistedEvent.cancelledAt).toBeNull();

      const persistedOne = await Booking.findById(bookingOne._id).lean();
      const persistedTwo = await Booking.findById(bookingTwo._id).lean();
      expect(persistedOne.status).toBe('CONFIRMED');
      expect(persistedOne.refundStatus).toBeNull();
      expect(persistedTwo.status).toBe('CONFIRMED');
      expect(persistedTwo.refundStatus).toBeNull();
    });

    it('16. Handles concurrent cancellation requests safely so only one succeeds and bookings stay consistent', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();
      const booking = await seedBooking({
        eventId: event._id,
        ticketCount: 4,
        status: 'CONFIRMED',
      });

      // Act
      const [first, second] = await Promise.all([
        request(app)
          .post(`/api/events/${event._id.toString()}/cancel`)
          .set('Authorization', `Bearer ${token}`)
          .send({ cancellationReason: 'First cancellation' }),
        request(app)
          .post(`/api/events/${event._id.toString()}/cancel`)
          .set('Authorization', `Bearer ${token}`)
          .send({ cancellationReason: 'Second cancellation' }),
      ]);

      // Assert
      const statuses = [first.status, second.status].sort((a, b) => a - b);
      expect(statuses[0]).toBe(200);
      expect([400, 409]).toContain(statuses[1]);

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.adminStatus).toBe(EVENT_ADMIN_STATUS.CANCELLED);

      const persistedBooking = await Booking.findById(booking._id).lean();
      expect(persistedBooking.status).toBe('CANCELLED');
      expect(persistedBooking.refundStatus).toBe('REFUNDED');
    });
  });

  describe('Error handling', () => {
    it('17. Formats validation errors using the centralized { success, message, errors } structure', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`)
        .send({});

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        success: false,
        message: expect.any(String),
        errors: expect.arrayContaining([
          expect.objectContaining({
            field: 'cancellationReason',
            message: expect.any(String),
          }),
        ]),
      });
    });

    it('18. Handles unexpected database errors via centralized error handling without exposing internals', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();
      const eventId = event._id.toString();

      // Act
      let response;
      mongoose.set('bufferCommands', false);
      try {
        await mongoose.disconnect();
        response = await request(app)
          .post(`/api/events/${eventId}/cancel`)
          .set('Authorization', `Bearer ${token}`)
          .send({ cancellationReason: 'Trigger DB error' });
      } finally {
        mongoose.set('bufferCommands', true);
        await mongoose.connect(mongoUri);
      }

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        success: false,
        message: 'Internal server error',
      });
      expect(response.body.stack).toBeUndefined();
    });
  });
});
