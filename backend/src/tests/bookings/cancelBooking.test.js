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

const FAKE_TIMERS_OPTIONS = {
  doNotFake: [
    'hrtime',
    'nextTick',
    'performance',
    'queueMicrotask',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'setImmediate',
    'clearImmediate',
    'setInterval',
    'clearInterval',
    'setTimeout',
    'clearTimeout',
  ],
};

let mongoServer;
let mongoUri;
let sequence = 0;

function buildEventPayload(overrides = {}) {
  const now = Date.now();
  sequence += 1;

  return {
    eventCode: `EVT-BCAN-${sequence}`,
    name: `Cancel Booking Event ${sequence}`,
    description: 'Booking cancellation test fixture',
    venue: 'South Arena',
    category: EVENT_CATEGORIES.CONCERT,
    startTime: new Date(now + 3 * DAY_MS),
    endTime: new Date(now + 3 * DAY_MS + 3 * HOUR_MS),
    ticketPrice: 500,
    totalSeats: 100,
    availableSeats: 97,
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
  ticketCount = 3,
  unitPrice = 500,
  status = 'CONFIRMED',
  bookedAt = new Date(Date.now() - HOUR_MS),
  cancelledAt = status === 'CANCELLED' ? new Date() : null,
  refundStatus = status === 'CANCELLED' ? 'REFUNDED' : null,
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

describe('POST /api/bookings/:id/cancel', () => {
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

  describe('Authentication and authorization', () => {
    it('1. Rejects guest cancellation request with HTTP 401', async () => {
      // Arrange
      const event = await seedEvent({ availableSeats: 97 });
      const booking = await seedBooking({ eventId: event._id, ticketCount: 3 });

      // Act
      const response = await request(app).post(`/api/bookings/${booking._id.toString()}/cancel`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect((await Booking.findById(booking._id).lean()).status).toBe('CONFIRMED');
      expect((await Event.findById(event._id).lean()).availableSeats).toBe(97);
    });

    it('2. Rejects authenticated ADMIN cancellation request with HTTP 403', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ availableSeats: 97 });
      const booking = await seedBooking({ eventId: event._id, ticketCount: 3 });

      // Act
      const response = await request(app)
        .post(`/api/bookings/${booking._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect((await Booking.findById(booking._id).lean()).status).toBe('CONFIRMED');
      expect((await Event.findById(event._id).lean()).availableSeats).toBe(97);
    });

    it('3. Allows authenticated owning USER to cancel their eligible booking and returns HTTP 200', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ availableSeats: 97 });
      const booking = await seedBooking({ userId: user.id, eventId: event._id, ticketCount: 3 });

      // Act
      const response = await request(app)
        .post(`/api/bookings/${booking._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Booking ownership', () => {
    it('4. Rejects authenticated USER attempting to cancel another user booking with HTTP 403', async () => {
      // Arrange
      const { user: owner } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });
      const { token: intruderToken } = await registerAndLoginUser({
        email: 'intruder@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ availableSeats: 95 });
      const booking = await seedBooking({ userId: owner.id, eventId: event._id, ticketCount: 5 });

      // Act
      const response = await request(app)
        .post(`/api/bookings/${booking._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${intruderToken}`);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect((await Booking.findById(booking._id).lean()).status).toBe('CONFIRMED');
      expect((await Event.findById(event._id).lean()).availableSeats).toBe(95);
    });
  });

  describe('Cancellation eligibility and boundaries', () => {
    it('5. Rejects cancelling an already CANCELLED booking without restoring seats again', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });
      const priorCancelAt = new Date(Date.now() - 2 * HOUR_MS);
      const event = await seedEvent({ totalSeats: 100, availableSeats: 100 });
      const cancelledBooking = await seedBooking({
        userId: user.id,
        eventId: event._id,
        ticketCount: 4,
        status: 'CANCELLED',
        cancelledAt: priorCancelAt,
        refundStatus: 'REFUNDED',
      });

      // Act
      const response = await request(app)
        .post(`/api/bookings/${cancelledBooking._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(100);
      const persistedBooking = await Booking.findById(cancelledBooking._id).lean();
      expect(persistedBooking.cancelledAt.toISOString()).toBe(priorCancelAt.toISOString());
    });

    it('6. Rejects cancellation at exact event startTime and after event startTime using controlled server time', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });
      const baseNow = Date.now();
      const boundaryStart = new Date(baseNow + 10 * MINUTE_MS);
      const boundaryEvent = await seedEvent({
        startTime: boundaryStart,
        endTime: new Date(baseNow + 2 * HOUR_MS),
        availableSeats: 96,
      });
      const startedEvent = await seedEvent({
        startTime: new Date(baseNow - HOUR_MS),
        endTime: new Date(baseNow + HOUR_MS),
        availableSeats: 96,
      });
      const boundaryBooking = await seedBooking({
        userId: user.id,
        eventId: boundaryEvent._id,
        ticketCount: 4,
      });
      const startedBooking = await seedBooking({
        userId: user.id,
        eventId: startedEvent._id,
        ticketCount: 4,
      });

      // Act — exact startTime boundary
      let boundaryRes;
      jest.useFakeTimers({
        now: boundaryStart.getTime(),
        ...FAKE_TIMERS_OPTIONS,
      });
      try {
        boundaryRes = await request(app)
          .post(`/api/bookings/${boundaryBooking._id.toString()}/cancel`)
          .set('Authorization', `Bearer ${token}`);
      } finally {
        jest.useRealTimers();
      }

      const afterStartRes = await request(app)
        .post(`/api/bookings/${startedBooking._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect([400, 409]).toContain(boundaryRes.status);
      expect(boundaryRes.body.success).toBe(false);
      expect([400, 409]).toContain(afterStartRes.status);
      expect(afterStartRes.body.success).toBe(false);

      expect((await Booking.findById(boundaryBooking._id).lean()).status).toBe('CONFIRMED');
      expect((await Event.findById(boundaryEvent._id).lean()).availableSeats).toBe(96);
      expect((await Booking.findById(startedBooking._id).lean()).status).toBe('CONFIRMED');
      expect((await Event.findById(startedEvent._id).lean()).availableSeats).toBe(96);
    });

    it('7. Rejects invalid booking ID format with HTTP 400 and returns HTTP 404 for non-existent booking', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      // Act
      const invalidIdRes = await request(app)
        .post('/api/bookings/not-a-valid-id/cancel')
        .set('Authorization', `Bearer ${token}`);

      const notFoundRes = await request(app)
        .post(`/api/bookings/${nonExistentId}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(invalidIdRes.status).toBe(400);
      expect(invalidIdRes.body.success).toBe(false);
      expect(notFoundRes.status).toBe(404);
      expect(notFoundRes.body.success).toBe(false);
      expect(notFoundRes.body.message).toEqual(expect.any(String));
    });
  });

  describe('Booking updates, inventory restoration, and price snapshots', () => {
    it('8. Marks booking CANCELLED with server UTC cancelledAt and REFUNDED, restores exact ticketCount, and preserves totalSeats and price snapshots', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({
        ticketPrice: 700,
        totalSeats: 100,
        availableSeats: 94,
      });
      const booking = await seedBooking({
        userId: user.id,
        eventId: event._id,
        ticketCount: 6,
        unitPrice: 700,
        status: 'CONFIRMED',
      });
      await Event.findByIdAndUpdate(event._id, { ticketPrice: 1200 });
      const beforeCancel = new Date();

      // Act
      const response = await request(app)
        .post(`/api/bookings/${booking._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      const afterCancel = new Date();

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          booking: expect.objectContaining({
            id: booking._id.toString(),
            userId: user.id,
            eventId: event._id.toString(),
            ticketCount: 6,
            unitPrice: 700,
            totalPrice: 4200,
            status: 'CANCELLED',
            refundStatus: 'REFUNDED',
            cancelledAt: expect.any(String),
          }),
        },
      });
      expect(response.body.data.booking._id).toBeUndefined();
      expect(response.body.data.booking.__v).toBeUndefined();

      const persistedBooking = await Booking.findById(booking._id).lean();
      expect(persistedBooking.status).toBe('CANCELLED');
      expect(persistedBooking.refundStatus).toBe('REFUNDED');
      expect(persistedBooking.unitPrice).toBe(700);
      expect(persistedBooking.totalPrice).toBe(4200);
      expect(persistedBooking.cancelledAt).toBeInstanceOf(Date);
      expect(persistedBooking.cancelledAt.getTime()).toBeGreaterThanOrEqual(beforeCancel.getTime());
      expect(persistedBooking.cancelledAt.getTime()).toBeLessThanOrEqual(afterCancel.getTime());

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.totalSeats).toBe(100);
      expect(persistedEvent.availableSeats).toBe(100);
    });

    it('9. Restores seats for a sold-out event without affecting other users bookings', async () => {
      // Arrange
      const { token: userOneToken, user: userOne } = await registerAndLoginUser({
        email: 'user1@example.com',
        role: ROLES.USER,
      });
      const { user: userTwo } = await registerAndLoginUser({
        email: 'user2@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ totalSeats: 10, availableSeats: 0 });
      const userOneBooking = await seedBooking({
        userId: userOne.id,
        eventId: event._id,
        ticketCount: 4,
      });
      const userTwoBooking = await seedBooking({
        userId: userTwo.id,
        eventId: event._id,
        ticketCount: 6,
      });

      // Act
      const response = await request(app)
        .post(`/api/bookings/${userOneBooking._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      // Assert
      expect(response.status).toBe(200);
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.totalSeats).toBe(10);
      expect(persistedEvent.availableSeats).toBe(4);

      const persistedUserTwoBooking = await Booking.findById(userTwoBooking._id).lean();
      expect(persistedUserTwoBooking.status).toBe('CONFIRMED');
      expect(persistedUserTwoBooking.refundStatus).toBeNull();
    });
  });

  describe('Transactional consistency and concurrency', () => {
    it('10. Rolls back booking cancellation and seat restoration atomically when a transaction step fails', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 45 });
      const booking = await seedBooking({
        userId: user.id,
        eventId: event._id,
        ticketCount: 5,
      });

      jest.spyOn(Event, 'findOneAndUpdate').mockRejectedValueOnce(new Error('Simulated DB error'));

      // Act
      const response = await request(app)
        .post(`/api/bookings/${booking._id.toString()}/cancel`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        success: false,
        message: 'Internal server error',
      });

      const persistedBooking = await Booking.findById(booking._id).lean();
      expect(persistedBooking.status).toBe('CONFIRMED');
      expect(persistedBooking.cancelledAt).toBeNull();
      expect(persistedBooking.refundStatus).toBeNull();

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(45);
    });

    it('11. Handles concurrent cancellation attempts safely so inventory is restored only once', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 42 });
      const booking = await seedBooking({
        userId: user.id,
        eventId: event._id,
        ticketCount: 8,
      });
      const url = `/api/bookings/${booking._id.toString()}/cancel`;

      // Act
      const [first, second] = await Promise.all([
        request(app).post(url).set('Authorization', `Bearer ${token}`),
        request(app).post(url).set('Authorization', `Bearer ${token}`),
      ]);

      // Assert
      const statuses = [first.status, second.status].sort((a, b) => a - b);
      expect(statuses[0]).toBe(200);
      expect([400, 409]).toContain(statuses[1]);

      const persistedBooking = await Booking.findById(booking._id).lean();
      expect(persistedBooking.status).toBe('CANCELLED');
      expect(persistedBooking.refundStatus).toBe('REFUNDED');

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.totalSeats).toBe(50);
      expect(persistedEvent.availableSeats).toBe(50);
    });
  });

  describe('Error handling', () => {
    it('12. Formats validation errors using the centralized { success, message, errors } structure', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });

      // Act
      const response = await request(app)
        .post('/api/bookings/invalid-booking-id/cancel')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        success: false,
        message: expect.any(String),
        errors: expect.arrayContaining([
          expect.objectContaining({
            field: 'id',
            message: expect.any(String),
          }),
        ]),
      });
    });

    it('13. Handles unexpected database errors via centralized error handling without exposing internals', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'owner@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ availableSeats: 95 });
      const booking = await seedBooking({ userId: user.id, eventId: event._id, ticketCount: 5 });

      // Act
      let response;
      mongoose.set('bufferCommands', false);
      try {
        await mongoose.disconnect();
        response = await request(app)
          .post(`/api/bookings/${booking._id.toString()}/cancel`)
          .set('Authorization', `Bearer ${token}`);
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
