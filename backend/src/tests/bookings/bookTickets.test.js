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
    eventCode: `EVT-BOOK-${sequence}`,
    name: `Bookable Event ${sequence}`,
    description: 'Ticket booking test fixture',
    venue: 'Grand Stadium',
    category: EVENT_CATEGORIES.CONCERT,
    startTime: new Date(now + 3 * DAY_MS),
    endTime: new Date(now + 3 * DAY_MS + 3 * HOUR_MS),
    ticketPrice: 500,
    totalSeats: 100,
    availableSeats: 100,
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
    ...overrides,
  };
}

async function seedEvent(overrides = {}) {
  return Event.create(buildEventPayload(overrides));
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

describe('POST /api/events/:id/book', () => {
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
    it('1. Rejects guest booking request with HTTP 401', async () => {
      // Arrange
      const event = await seedEvent({ availableSeats: 50 });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Idempotency-Key', 'guest-key-1')
        .send({ tickets: 2 });

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(50);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('2. Rejects authenticated ADMIN booking request with HTTP 403', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ availableSeats: 50 });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'admin-key-1')
        .send({ tickets: 2 });

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(50);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('3. Allows authenticated USER to book tickets and returns HTTP 201', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ availableSeats: 50 });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'user-key-1')
        .send({ tickets: 2 });

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Successful booking', () => {
    it('4. Persists CONFIRMED booking with server UTC bookedAt, deducts seats, and omits sensitive user fields', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({
        ticketPrice: 750,
        totalSeats: 100,
        availableSeats: 100,
      });
      const beforeBook = new Date();

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'book-success-1')
        .send({ tickets: 4 });

      const afterBook = new Date();

      // Assert
      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          booking: expect.objectContaining({
            id: expect.any(String),
            userId: user.id,
            eventId: event._id.toString(),
            ticketCount: 4,
            unitPrice: 750,
            totalPrice: 3000,
            status: 'CONFIRMED',
            bookedAt: expect.any(String),
          }),
        },
      });
      expect(response.body.data.booking._id).toBeUndefined();
      expect(response.body.data.booking.__v).toBeUndefined();
      expect(response.body.data.password).toBeUndefined();
      expect(response.body.data.passwordHash).toBeUndefined();

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.totalSeats).toBe(100);
      expect(persistedEvent.availableSeats).toBe(96);

      const persistedBooking = await Booking.findById(response.body.data.booking.id).lean();
      expect(persistedBooking).not.toBeNull();
      expect(persistedBooking.userId.toString()).toBe(user.id);
      expect(persistedBooking.eventId.toString()).toBe(event._id.toString());
      expect(persistedBooking.ticketCount).toBe(4);
      expect(persistedBooking.unitPrice).toBe(750);
      expect(persistedBooking.totalPrice).toBe(3000);
      expect(persistedBooking.status).toBe('CONFIRMED');
      expect(persistedBooking.cancelledAt).toBeNull();
      expect(persistedBooking.refundStatus).toBeNull();
      expect(persistedBooking.bookedAt).toBeInstanceOf(Date);
      expect(persistedBooking.bookedAt.getTime()).toBeGreaterThanOrEqual(beforeBook.getTime());
      expect(persistedBooking.bookedAt.getTime()).toBeLessThanOrEqual(afterBook.getTime());
    });
  });

  describe('Ticket count validation', () => {
    it('5. Rejects missing, zero, negative, decimal, and non-numeric ticket quantities with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ availableSeats: 40 });
      const url = `/api/events/${event._id.toString()}/book`;

      // Act
      const missingRes = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'val-1')
        .send({});

      const zeroRes = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'val-2')
        .send({ tickets: 0 });

      const negativeRes = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'val-3')
        .send({ tickets: -2 });

      const floatRes = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'val-4')
        .send({ tickets: 2.5 });

      const stringRes = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'val-5')
        .send({ tickets: '2' });

      // Assert
      for (const res of [missingRes, zeroRes, negativeRes, floatRes, stringRes]) {
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
      }
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(40);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('6. Rejects booking when requested tickets exceed availableSeats and preserves inventory', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 3 });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'exceed-1')
        .send({ tickets: 4 });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(3);
      expect(await Booking.countDocuments()).toBe(0);
    });
  });

  describe('Event booking eligibility', () => {
    it('7. Rejects booking for a CANCELLED event and leaves seats unchanged', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const cancelledEvent = await seedEvent({
        availableSeats: 50,
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
        cancellationReason: 'Event cancelled',
        cancelledAt: new Date(),
      });

      // Act
      const response = await request(app)
        .post(`/api/events/${cancelledEvent._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'cancelled-evt-1')
        .send({ tickets: 2 });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      const persistedEvent = await Event.findById(cancelledEvent._id).lean();
      expect(persistedEvent.availableSeats).toBe(50);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('8. Rejects booking at exact startTime, while live, and after completion using controlled server time', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const baseNow = Date.now();
      const boundaryStart = new Date(baseNow + 10 * MINUTE_MS);
      const boundaryEvent = await seedEvent({
        startTime: boundaryStart,
        endTime: new Date(baseNow + 2 * HOUR_MS),
        availableSeats: 50,
      });
      const liveEvent = await seedEvent({
        startTime: new Date(baseNow - HOUR_MS),
        endTime: new Date(baseNow + 2 * HOUR_MS),
        availableSeats: 50,
      });
      const completedEvent = await seedEvent({
        startTime: new Date(baseNow - 4 * HOUR_MS),
        endTime: new Date(baseNow - HOUR_MS),
        availableSeats: 50,
      });

      // Act — exact startTime boundary
      let exactStartRes;
      jest.useFakeTimers({
        now: boundaryStart.getTime(),
        ...FAKE_TIMERS_OPTIONS,
      });
      try {
        exactStartRes = await request(app)
          .post(`/api/events/${boundaryEvent._id.toString()}/book`)
          .set('Authorization', `Bearer ${token}`)
          .set('Idempotency-Key', 'boundary-start-1')
          .send({ tickets: 1 });
      } finally {
        jest.useRealTimers();
      }

      const liveRes = await request(app)
        .post(`/api/events/${liveEvent._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'live-evt-1')
        .send({ tickets: 1 });

      const completedRes = await request(app)
        .post(`/api/events/${completedEvent._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'completed-evt-1')
        .send({ tickets: 1 });

      // Assert
      expect([400, 409]).toContain(exactStartRes.status);
      expect([400, 409]).toContain(liveRes.status);
      expect([400, 409]).toContain(completedRes.status);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('9. Rejects booking when availableSeats is zero (sold out)', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const soldOutEvent = await seedEvent({ totalSeats: 50, availableSeats: 0 });

      // Act
      const response = await request(app)
        .post(`/api/events/${soldOutEvent._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'soldout-1')
        .send({ tickets: 1 });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(await Booking.countDocuments()).toBe(0);
    });
  });

  describe('Price snapshot', () => {
    it('10. Rejects client-supplied unitPrice, totalPrice, status, or userId overrides with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ ticketPrice: 900, availableSeats: 50 });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'override-price-1')
        .send({
          tickets: 2,
          unitPrice: 1,
          totalPrice: 2,
          status: 'CANCELLED',
          userId: new mongoose.Types.ObjectId().toString(),
        });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(50);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('11. Preserves existing booking unitPrice and totalPrice snapshot after subsequent event price updates', async () => {
      // Arrange
      const { token: userToken } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ ticketPrice: 500, availableSeats: 50 });

      // Act
      const bookResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .set('Idempotency-Key', 'snapshot-1')
        .send({ tickets: 3 });

      const updateResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 1200 });

      // Assert
      expect(bookResponse.status).toBe(201);
      expect(updateResponse.status).toBe(200);
      const persistedBooking = await Booking.findById(bookResponse.body.data.booking.id).lean();
      expect(persistedBooking.unitPrice).toBe(500);
      expect(persistedBooking.totalPrice).toBe(1500);
    });
  });

  describe('Idempotency protection', () => {
    it('12. Rejects booking request when Idempotency-Key header is missing or blank with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ availableSeats: 50 });

      // Act
      const missingHeaderRes = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      const blankHeaderRes = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', '   ')
        .send({ tickets: 2 });

      // Assert
      expect(missingHeaderRes.status).toBe(400);
      expect(blankHeaderRes.status).toBe(400);
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(50);
      expect(await Booking.countDocuments()).toBe(0);
    });

    it('13. Replays original booking result for same Idempotency-Key and payload without duplicating booking or deducting seats twice', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ ticketPrice: 600, totalSeats: 50, availableSeats: 50 });
      const url = `/api/events/${event._id.toString()}/book`;

      // Act
      const firstRes = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-replay-1')
        .send({ tickets: 3 });

      const replayRes = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-replay-1')
        .send({ tickets: 3 });

      // Assert
      expect(firstRes.status).toBe(201);
      expect(replayRes.status).toBe(201);
      expect(replayRes.body).toEqual(firstRes.body);
      expect(await Booking.countDocuments({ eventId: event._id })).toBe(1);
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(47);
    });

    it('14. Rejects reusing an existing Idempotency-Key with a different payload', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const eventOne = await seedEvent({ availableSeats: 50 });
      const eventTwo = await seedEvent({ availableSeats: 50 });

      // Act
      const initialRes = await request(app)
        .post(`/api/events/${eventOne._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-mismatch-1')
        .send({ tickets: 2 });

      const differentTicketsRes = await request(app)
        .post(`/api/events/${eventOne._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-mismatch-1')
        .send({ tickets: 4 });

      const differentEventRes = await request(app)
        .post(`/api/events/${eventTwo._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-mismatch-1')
        .send({ tickets: 2 });

      // Assert
      expect(initialRes.status).toBe(201);
      expect([400, 409]).toContain(differentTicketsRes.status);
      expect([400, 409]).toContain(differentEventRes.status);
      expect(await Booking.countDocuments()).toBe(1);
      expect((await Event.findById(eventOne._id).lean()).availableSeats).toBe(48);
      expect((await Event.findById(eventTwo._id).lean()).availableSeats).toBe(50);
    });

    it('15. Handles simultaneous requests with the same Idempotency-Key resulting in only one booking and one seat deduction', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 50 });
      const url = `/api/events/${event._id.toString()}/book`;

      // Act
      const [first, second] = await Promise.all([
        request(app)
          .post(url)
          .set('Authorization', `Bearer ${token}`)
          .set('Idempotency-Key', 'idem-race-1')
          .send({ tickets: 3 }),
        request(app)
          .post(url)
          .set('Authorization', `Bearer ${token}`)
          .set('Idempotency-Key', 'idem-race-1')
          .send({ tickets: 3 }),
      ]);

      // Assert
      const createdResponses = [first, second].filter((res) => res.status === 201);
      expect(createdResponses.length).toBeGreaterThanOrEqual(1);
      for (const res of [first, second]) {
        expect([201, 409]).toContain(res.status);
      }

      const persistedBookings = await Booking.find({ eventId: event._id }).lean();
      expect(persistedBookings).toHaveLength(1);
      for (const res of createdResponses) {
        expect(res.body.data.booking.id).toBe(persistedBookings[0]._id.toString());
      }

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(47);
    });

    it('16. Different Idempotency-Keys create distinct bookings and keys are scoped per user', async () => {
      // Arrange
      const { token: userOneToken, user: userOne } = await registerAndLoginUser({
        email: 'user1@example.com',
        role: ROLES.USER,
      });
      const { token: userTwoToken, user: userTwo } = await registerAndLoginUser({
        email: 'user2@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 50 });
      const url = `/api/events/${event._id.toString()}/book`;

      // Act
      const firstUserBook1 = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${userOneToken}`)
        .set('Idempotency-Key', 'shared-key')
        .send({ tickets: 2 });

      const firstUserBook2 = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${userOneToken}`)
        .set('Idempotency-Key', 'user1-second-key')
        .send({ tickets: 3 });

      const secondUserSameKey = await request(app)
        .post(url)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .set('Idempotency-Key', 'shared-key')
        .send({ tickets: 4 });

      // Assert
      expect(firstUserBook1.status).toBe(201);
      expect(firstUserBook2.status).toBe(201);
      expect(secondUserSameKey.status).toBe(201);
      expect(await Booking.countDocuments({ eventId: event._id, userId: userOne.id })).toBe(2);
      expect(await Booking.countDocuments({ eventId: event._id, userId: userTwo.id })).toBe(1);
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(41);
    });
  });

  describe('Atomicity and concurrency', () => {
    it('17. Rolls back seat deduction, booking, and idempotency record atomically when transaction persistence fails', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 50 });
      jest.spyOn(Booking.prototype, 'save').mockRejectedValueOnce(new Error('Simulated DB error'));

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'rollback-key-1')
        .send({ tickets: 5 });

      // Assert
      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        success: false,
        message: 'Internal server error',
      });
      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(50);
      expect(await Booking.countDocuments({ eventId: event._id })).toBe(0);
      expect(await mongoose.connection.collection('idempotency_records').countDocuments({})).toBe(
        0
      );
    });

    it('18. Concurrent booking attempts never oversell availableSeats or make inventory negative', async () => {
      // Arrange
      const { token: user1 } = await registerAndLoginUser({
        email: 'race1@example.com',
        role: ROLES.USER,
      });
      const { token: user2 } = await registerAndLoginUser({
        email: 'race2@example.com',
        role: ROLES.USER,
      });
      const { token: user3 } = await registerAndLoginUser({
        email: 'race3@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 5 });
      const url = `/api/events/${event._id.toString()}/book`;

      // Act
      const responses = await Promise.all([
        request(app)
          .post(url)
          .set('Authorization', `Bearer ${user1}`)
          .set('Idempotency-Key', 'race-a')
          .send({ tickets: 3 }),
        request(app)
          .post(url)
          .set('Authorization', `Bearer ${user2}`)
          .set('Idempotency-Key', 'race-b')
          .send({ tickets: 3 }),
        request(app)
          .post(url)
          .set('Authorization', `Bearer ${user3}`)
          .set('Idempotency-Key', 'race-c')
          .send({ tickets: 3 }),
      ]);

      // Assert
      const successes = responses.filter((r) => r.status === 201);
      const rejections = responses.filter((r) => [400, 409].includes(r.status));
      expect(successes).toHaveLength(1);
      expect(rejections).toHaveLength(2);

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.availableSeats).toBe(2);
      expect(persistedEvent.availableSeats).toBeGreaterThanOrEqual(0);
      expect(await Booking.countDocuments({ eventId: event._id, status: 'CONFIRMED' })).toBe(1);
    });

    it('19. Concurrent event cancellation and booking maintain consistent state without orphaned active bookings', async () => {
      // Arrange
      const { token: userToken } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 50 });

      // Act
      const [bookRes, cancelRes] = await Promise.all([
        request(app)
          .post(`/api/events/${event._id.toString()}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .set('Idempotency-Key', 'cancel-race-1')
          .send({ tickets: 4 }),
        request(app)
          .post(`/api/events/${event._id.toString()}/cancel`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ cancellationReason: 'Concurrent cancellation' }),
      ]);

      // Assert
      expect(cancelRes.status).toBe(200);
      expect([201, 400, 409]).toContain(bookRes.status);

      const persistedEvent = await Event.findById(event._id).lean();
      expect(persistedEvent.adminStatus).toBe(EVENT_ADMIN_STATUS.CANCELLED);
      expect(await Booking.countDocuments({ eventId: event._id, status: 'CONFIRMED' })).toBe(0);
    });
  });

  describe('Error handling', () => {
    it('20. Rejects invalid event ID format with HTTP 400 using centralized { success, message, errors } structure', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });

      // Act
      const response = await request(app)
        .post('/api/events/not-a-valid-id/book')
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'invalid-id-1')
        .send({ tickets: 2 });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        success: false,
        message: expect.any(String),
        errors: expect.arrayContaining([
          expect.objectContaining({
            field: expect.any(String),
            message: expect.any(String),
          }),
        ]),
      });
    });

    it('21. Returns HTTP 404 when valid ObjectId does not correspond to any event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      // Act
      const response = await request(app)
        .post(`/api/events/${nonExistentId}/book`)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'not-found-1')
        .send({ tickets: 2 });

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('22. Handles unexpected database errors via centralized error handling without exposing internals', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent();
      const eventId = event._id.toString();

      // Act
      let response;
      mongoose.set('bufferCommands', false);
      try {
        await mongoose.disconnect();
        response = await request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${token}`)
          .set('Idempotency-Key', 'db-err-1')
          .send({ tickets: 2 });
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
