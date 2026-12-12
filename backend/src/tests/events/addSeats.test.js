import fs from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';
import { EVENT_ADMIN_STATUS, EVENT_CATEGORIES } from '../../constants/events.js';
import { ROLES } from '../../constants/roles.js';
import Booking from '../../models/Booking.js';
import Event from '../../models/Event.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

let mongoServer;
let mongoUri;
let sequence = 0;

function buildEventPayload(overrides = {}) {
  const now = Date.now();
  sequence += 1;

  return {
    eventCode: `EVT-SEATS-${sequence}`,
    name: `Seat Event ${sequence}`,
    description: 'Seat expansion test event',
    venue: 'Main Arena',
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

async function seedBooking({
  userId,
  eventId,
  ticketCount = 2,
  unitPrice = 500,
  status = 'CONFIRMED',
} = {}) {
  const now = new Date();
  return Booking.create({
    userId: userId || new mongoose.Types.ObjectId(),
    eventId,
    ticketCount,
    unitPrice,
    totalPrice: ticketCount * unitPrice,
    bookedAt: now,
    status,
    cancelledAt: status === 'CANCELLED' ? now : null,
    refundStatus: status === 'CANCELLED' ? 'REFUNDED' : null,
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

describe('POST /api/events/:id/add-seats', () => {
  beforeAll(async () => {
    if (process.env.MONGODB_TEST_URI) {
      mongoUri = process.env.MONGODB_TEST_URI;
      await mongoose.connect(mongoUri);
    } else {
      const options = fs.existsSync(LOCAL_MONGOD_PATH)
        ? { binary: { systemBinary: LOCAL_MONGOD_PATH, version: '8.0.10' } }
        : {};
      mongoServer = await MongoMemoryServer.create(options);
      mongoUri = mongoServer.getUri();
      await mongoose.connect(mongoUri);
    }

    await Event.init();
    await Booking.init();
  }, 30000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }, 30000);

  beforeEach(async () => {
    sequence = 0;
    if (mongoose.connection.readyState === 0 && mongoUri) {
      await mongoose.connect(mongoUri);
    }
    const collections = mongoose.connection.collections;
    for (const collection of Object.values(collections)) {
      await collection.deleteMany({});
    }
  });

  describe('Authorization', () => {
    it('1. Rejects guest seat addition request with HTTP 401', async () => {
      // Arrange
      const event = await seedEvent({ totalSeats: 100, availableSeats: 100 });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .send({ additionalSeats: 25 });

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.totalSeats).toBe(100);
      expect(persisted.availableSeats).toBe(100);
    });

    it('2. Rejects authenticated USER seat addition request with HTTP 403', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 100 });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 25 });

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.totalSeats).toBe(100);
      expect(persisted.availableSeats).toBe(100);
    });

    it('3. Allows authenticated ADMIN to add seats and returns HTTP 200', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 100 });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 25 });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Successful seat addition', () => {
    it('4. Increases totalSeats and availableSeats in MongoDB and returns { success, message, data } public event fields', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({
        eventCode: 'EVT-ADD-200',
        totalSeats: 100,
        availableSeats: 80,
      });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 40 });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          event: expect.objectContaining({
            id: event._id.toString(),
            eventCode: 'EVT-ADD-200',
            name: event.name,
            totalSeats: 140,
            availableSeats: 120,
            adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
          }),
        },
      });
      expect(response.body.data.event._id).toBeUndefined();
      expect(response.body.data.event.__v).toBeUndefined();
      expect(response.body.data.event.cancellationReason).toBeUndefined();
      expect(response.body.data.event.cancelledAt).toBeUndefined();

      const persisted = await Event.findById(event._id).lean();
      expect(persisted.totalSeats).toBe(140);
      expect(persisted.availableSeats).toBe(120);
    });

    it('5. Preserves existing confirmed bookings and price snapshots unchanged', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({
        ticketPrice: 750,
        totalSeats: 100,
        availableSeats: 94,
      });
      const booking = await seedBooking({
        eventId: event._id,
        ticketCount: 6,
        unitPrice: 750,
        status: 'CONFIRMED',
      });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 30 });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.event.totalSeats).toBe(130);
      expect(response.body.data.event.availableSeats).toBe(124);

      const persistedBooking = await Booking.findById(booking._id).lean();
      expect(persistedBooking.ticketCount).toBe(6);
      expect(persistedBooking.unitPrice).toBe(750);
      expect(persistedBooking.totalPrice).toBe(4500);
      expect(persistedBooking.status).toBe('CONFIRMED');
    });
  });

  describe('Input validation', () => {
    it('6. Rejects invalid event ID format with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(app)
        .post('/api/events/not-a-valid-id/add-seats')
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 10 });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('7. Returns HTTP 404 when valid ObjectId does not correspond to any event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      // Act
      const response = await request(app)
        .post(`/api/events/${nonExistentId}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 10 });

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('8. Rejects missing seat quantity and empty request body with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 50 });

      // Act
      const emptyResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({});

      // Assert
      expect(emptyResponse.status).toBe(400);
      expect(emptyResponse.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.totalSeats).toBe(50);
      expect(persisted.availableSeats).toBe(50);
    });

    it('9. Rejects zero and negative additionalSeats values with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 50 });

      // Act
      const zeroResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 0 });

      const negativeResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: -10 });

      // Assert
      expect(zeroResponse.status).toBe(400);
      expect(zeroResponse.body.success).toBe(false);
      expect(negativeResponse.status).toBe(400);
      expect(negativeResponse.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.totalSeats).toBe(50);
      expect(persisted.availableSeats).toBe(50);
    });

    it('10. Rejects non-integer and invalid data types for additionalSeats with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 50 });

      // Act
      const floatResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 12.5 });

      const stringResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: '10' });

      const booleanResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: true });

      const nullResponse = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: null });

      // Assert
      expect(floatResponse.status).toBe(400);
      expect(stringResponse.status).toBe(400);
      expect(booleanResponse.status).toBe(400);
      expect(nullResponse.status).toBe(400);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.totalSeats).toBe(50);
      expect(persisted.availableSeats).toBe(50);
    });

    it('11. Prevents unknown or protected fields from overriding inventory or lifecycle state', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({
        totalSeats: 100,
        availableSeats: 70,
        adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
      });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          additionalSeats: 10,
          totalSeats: 999,
          availableSeats: 999,
          adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
          cancellationReason: 'Spoofed',
        });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.totalSeats).toBe(100);
      expect(persisted.availableSeats).toBe(70);
      expect(persisted.adminStatus).toBe(EVENT_ADMIN_STATUS.PUBLISHED);
      expect(persisted.cancellationReason).toBeNull();
    });
  });

  describe('Business rules and edge cases', () => {
    it('12. Adding seats to a sold-out event reopens availability and preserves confirmed bookings', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 0 });
      await seedBooking({ eventId: event._id, ticketCount: 30, status: 'CONFIRMED' });
      await seedBooking({ eventId: event._id, ticketCount: 20, status: 'CONFIRMED' });

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 25 });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.event.totalSeats).toBe(75);
      expect(response.body.data.event.availableSeats).toBe(25);

      const confirmedBookings = await Booking.find({
        eventId: event._id,
        status: 'CONFIRMED',
      }).lean();
      const confirmedTotal = confirmedBookings.reduce((sum, b) => sum + b.ticketCount, 0);
      expect(confirmedTotal).toBe(50);
    });

    it('13. Rejects adding seats to an already cancelled event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const cancelledEvent = await seedEvent({
        totalSeats: 100,
        availableSeats: 90,
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
        cancellationReason: 'Organizer cancelled',
        cancelledAt: new Date(),
      });

      // Act
      const response = await request(app)
        .post(`/api/events/${cancelledEvent._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 20 });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(cancelledEvent._id).lean();
      expect(persisted.totalSeats).toBe(100);
      expect(persisted.availableSeats).toBe(90);
    });

    it('14. Rejects adding seats to an already completed event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const now = Date.now();
      const completedEvent = await seedEvent({
        totalSeats: 100,
        availableSeats: 40,
        startTime: new Date(now - 5 * HOUR_MS),
        endTime: new Date(now - HOUR_MS),
      });

      // Act
      const response = await request(app)
        .post(`/api/events/${completedEvent._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 20 });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(completedEvent._id).lean();
      expect(persisted.totalSeats).toBe(100);
      expect(persisted.availableSeats).toBe(40);
    });

    it('15. Handles concurrent seat additions atomically without lost updates', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 80 });
      await seedBooking({ eventId: event._id, ticketCount: 20, status: 'CONFIRMED' });

      // Act
      const responses = await Promise.all([
        request(app)
          .post(`/api/events/${event._id.toString()}/add-seats`)
          .set('Authorization', `Bearer ${token}`)
          .send({ additionalSeats: 10 }),
        request(app)
          .post(`/api/events/${event._id.toString()}/add-seats`)
          .set('Authorization', `Bearer ${token}`)
          .send({ additionalSeats: 15 }),
        request(app)
          .post(`/api/events/${event._id.toString()}/add-seats`)
          .set('Authorization', `Bearer ${token}`)
          .send({ additionalSeats: 25 }),
      ]);

      // Assert
      for (const response of responses) {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      }

      const persisted = await Event.findById(event._id).lean();
      expect(persisted.totalSeats).toBe(150);
      expect(persisted.availableSeats).toBe(130);
    });
  });

  describe('Error handling', () => {
    it('16. Formats validation errors using the centralized { success, message, errors } structure', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .post(`/api/events/${event._id.toString()}/add-seats`)
        .set('Authorization', `Bearer ${token}`)
        .send({ additionalSeats: 0 });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        success: false,
        message: expect.any(String),
        errors: expect.arrayContaining([
          expect.objectContaining({
            field: 'additionalSeats',
            message: expect.any(String),
          }),
        ]),
      });
    });

    it('17. Handles unexpected database errors via centralized error handling without exposing internals', async () => {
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
          .post(`/api/events/${eventId}/add-seats`)
          .set('Authorization', `Bearer ${token}`)
          .send({ additionalSeats: 10 });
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
