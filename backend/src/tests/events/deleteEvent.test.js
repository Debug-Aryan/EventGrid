import fs from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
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
    eventCode: `EVT-DEL-${sequence}`,
    name: `Deletable Event ${sequence}`,
    description: 'Event deletion test fixture',
    venue: 'North Arena',
    category: EVENT_CATEGORIES.CONFERENCE,
    startTime: new Date(now + 3 * DAY_MS),
    endTime: new Date(now + 3 * DAY_MS + 3 * HOUR_MS),
    ticketPrice: 400,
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
  unitPrice = 400,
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

async function simulateTransactionalBooking(eventId) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const reservedEvent = await Event.findOneAndUpdate(
        {
          _id: eventId,
          adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
          availableSeats: { $gte: 1 },
        },
        { $inc: { availableSeats: -1 } },
        { new: true, session }
      );

      if (!reservedEvent) {
        throw new Error('Event unavailable for booking');
      }

      await Booking.create(
        [
          {
            userId: new mongoose.Types.ObjectId(),
            eventId,
            ticketCount: 1,
            unitPrice: reservedEvent.ticketPrice,
            totalPrice: reservedEvent.ticketPrice,
            bookedAt: new Date(),
            status: 'CONFIRMED',
            cancelledAt: null,
            refundStatus: null,
          },
        ],
        { session }
      );
    });
  } finally {
    await session.endSession();
  }
}

describe('DELETE /api/events/:id', () => {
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
    if (mongoose.connection.readyState === 0 && mongoUri) {
      await mongoose.connect(mongoUri);
    }
    const collections = mongoose.connection.collections;
    for (const collection of Object.values(collections)) {
      await collection.deleteMany({});
    }
  });

  describe('Authorization', () => {
    it('1. Rejects guest deletion request with HTTP 401', async () => {
      // Arrange
      const event = await seedEvent();

      // Act
      const response = await request(app).delete(`/api/events/${event._id.toString()}`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(await Event.findById(event._id).lean()).not.toBeNull();
    });

    it('2. Rejects authenticated USER deletion request with HTTP 403', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .delete(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(await Event.findById(event._id).lean()).not.toBeNull();
    });

    it('3. Allows authenticated ADMIN to delete an eligible event with zero lifetime bookings and returns HTTP 200', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .delete(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Successful deletion', () => {
    it('4. Permanently removes event with zero bookings, returns { success, message, data }, and subsequent lookup returns 404', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ eventCode: 'EVT-DEL-ZERO' });
      const eventId = event._id.toString();

      // Act
      const deleteResponse = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${token}`);

      const lookupResponse = await request(app).get(`/api/events/${eventId}`);

      // Assert
      expect(deleteResponse.status).toBe(200);
      expect(deleteResponse.body.success).toBe(true);
      expect(deleteResponse.body.message).toEqual(expect.any(String));
      expect(Object.hasOwn(deleteResponse.body, 'data')).toBe(true);

      expect(await Event.findById(eventId).lean()).toBeNull();
      expect(lookupResponse.status).toBe(404);
    });

    it('5. Allows deleting cancelled or completed events when they have zero lifetime bookings', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const now = Date.now();
      const cancelledWithNoBookings = await seedEvent({
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
        cancellationReason: 'No tickets ever sold',
        cancelledAt: new Date(now - HOUR_MS),
      });
      const completedWithNoBookings = await seedEvent({
        startTime: new Date(now - 5 * HOUR_MS),
        endTime: new Date(now - HOUR_MS),
      });

      // Act
      const cancelledResponse = await request(app)
        .delete(`/api/events/${cancelledWithNoBookings._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      const completedResponse = await request(app)
        .delete(`/api/events/${completedWithNoBookings._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(cancelledResponse.status).toBe(200);
      expect(completedResponse.status).toBe(200);
      expect(await Event.findById(cancelledWithNoBookings._id).lean()).toBeNull();
      expect(await Event.findById(completedWithNoBookings._id).lean()).toBeNull();
    });
  });

  describe('Historical booking protection and event state', () => {
    it('6. Rejects deleting an event that has at least one CONFIRMED booking and preserves event and booking records', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 97 });
      const booking = await seedBooking({
        eventId: event._id,
        ticketCount: 3,
        status: 'CONFIRMED',
      });

      // Act
      const response = await request(app)
        .delete(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(await Event.findById(event._id).lean()).not.toBeNull();
      const persistedBooking = await Booking.findById(booking._id).lean();
      expect(persistedBooking).not.toBeNull();
      expect(persistedBooking.status).toBe('CONFIRMED');
    });

    it('7. Rejects deleting an event that has only CANCELLED historical bookings and preserves all records', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 100 });
      const cancelledBooking = await seedBooking({
        eventId: event._id,
        ticketCount: 2,
        status: 'CANCELLED',
      });

      // Act
      const response = await request(app)
        .delete(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(await Event.findById(event._id).lean()).not.toBeNull();
      const persistedBooking = await Booking.findById(cancelledBooking._id).lean();
      expect(persistedBooking).not.toBeNull();
      expect(persistedBooking.status).toBe('CANCELLED');
    });

    it('8. Rejects deleting completed or cancelled events when they have lifetime bookings', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const now = Date.now();
      const completedWithBookings = await seedEvent({
        startTime: new Date(now - 6 * HOUR_MS),
        endTime: new Date(now - HOUR_MS),
      });
      const cancelledWithBookings = await seedEvent({
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
        cancellationReason: 'Cancelled after ticket sales',
        cancelledAt: new Date(now - 2 * HOUR_MS),
      });
      const completedBooking = await seedBooking({
        eventId: completedWithBookings._id,
        status: 'CONFIRMED',
      });
      const cancelledBooking = await seedBooking({
        eventId: cancelledWithBookings._id,
        status: 'CANCELLED',
      });

      // Act
      const completedResponse = await request(app)
        .delete(`/api/events/${completedWithBookings._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      const cancelledResponse = await request(app)
        .delete(`/api/events/${cancelledWithBookings._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect([400, 409]).toContain(completedResponse.status);
      expect([400, 409]).toContain(cancelledResponse.status);
      expect(await Event.findById(completedWithBookings._id).lean()).not.toBeNull();
      expect(await Event.findById(cancelledWithBookings._id).lean()).not.toBeNull();
      expect(await Booking.findById(completedBooking._id).lean()).not.toBeNull();
      expect(await Booking.findById(cancelledBooking._id).lean()).not.toBeNull();
    });
  });

  describe('Request validation', () => {
    it('9. Rejects invalid event ID format with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(app)
        .delete('/api/events/not-a-valid-id')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('10. Returns HTTP 404 when valid ObjectId does not correspond to any event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      // Act
      const response = await request(app)
        .delete(`/api/events/${nonExistentId}`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('11. Unexpected request fields cannot bypass lifetime booking protection or alter deletion behaviour', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();
      const booking = await seedBooking({ eventId: event._id, status: 'CONFIRMED' });

      // Act
      const response = await request(app)
        .delete(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ force: true, skipBookingCheck: true, adminStatus: EVENT_ADMIN_STATUS.CANCELLED });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(await Event.findById(event._id).lean()).not.toBeNull();
      expect(await Booking.findById(booking._id).lean()).not.toBeNull();
    });
  });

  describe('Data integrity and concurrency', () => {
    it('12. Handles concurrent DELETE requests safely without errors or duplicate deletion', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const [first, second] = await Promise.all([
        request(app)
          .delete(`/api/events/${event._id.toString()}`)
          .set('Authorization', `Bearer ${token}`),
        request(app)
          .delete(`/api/events/${event._id.toString()}`)
          .set('Authorization', `Bearer ${token}`),
      ]);

      // Assert
      const statuses = [first.status, second.status].sort((a, b) => a - b);
      expect(statuses).toEqual([200, 404]);
      expect(await Event.findById(event._id).lean()).toBeNull();
    });

    it('13. Concurrent booking transaction and deletion never leave a booking referencing a deleted event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 50, availableSeats: 50 });

      // Act
      const [deleteResult, bookingResult] = await Promise.allSettled([
        request(app)
          .delete(`/api/events/${event._id.toString()}`)
          .set('Authorization', `Bearer ${token}`),
        simulateTransactionalBooking(event._id),
      ]);

      // Assert
      expect(deleteResult.status).toBe('fulfilled');
      expect([200, 400, 409]).toContain(deleteResult.value.status);

      const persistedEvent = await Event.findById(event._id).lean();
      const persistedBookings = await Booking.find({ eventId: event._id }).lean();

      if (deleteResult.value.status === 200) {
        expect(persistedEvent).toBeNull();
        expect(persistedBookings).toHaveLength(0);
        expect(bookingResult.status).toBe('rejected');
      } else {
        expect(persistedEvent).not.toBeNull();
        expect(persistedBookings.length).toBeGreaterThanOrEqual(1);
      }
    });
  });

  describe('Error handling', () => {
    it('14. Formats validation errors using the centralized { success, message, errors } structure', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(app)
        .delete('/api/events/invalid-object-id')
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

    it('15. Handles unexpected database errors via centralized error handling without exposing internals or losing records', async () => {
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
          .delete(`/api/events/${eventId}`)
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
      expect(await Event.findById(eventId).lean()).not.toBeNull();
    });
  });
});
