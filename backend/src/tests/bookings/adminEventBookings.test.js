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
    eventCode: `EVT-AUD-${sequence}`,
    name: `Audit Event ${sequence}`,
    description: 'Admin booking audit test fixture',
    venue: 'Audit Hall',
    category: EVENT_CATEGORIES.CONFERENCE,
    startTime: new Date(now + 3 * DAY_MS),
    endTime: new Date(now + 3 * DAY_MS + 3 * HOUR_MS),
    ticketPrice: 500,
    totalSeats: 100,
    availableSeats: 95,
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
  bookedAt = new Date(Date.now() - HOUR_MS),
  cancelledAt = status === 'CANCELLED' ? new Date() : null,
  refundStatus = status === 'CANCELLED' ? 'REFUNDED' : null,
} = {}) {
  return Booking.create({
    userId,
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

describe('GET /api/admin/events/:id/bookings', () => {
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

  describe('Authentication and authorization', () => {
    it('1. Rejects guest request without Authorization header with HTTP 401', async () => {
      // Arrange
      const event = await seedEvent();

      // Act
      const response = await request(app).get(`/api/admin/events/${event._id.toString()}/bookings`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('2. Rejects authenticated USER request with HTTP 403', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .get(`/api/admin/events/${event._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('3. Allows authenticated ADMIN to retrieve event bookings with HTTP 200', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .get(`/api/admin/events/${event._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Event validation', () => {
    it('4. Rejects invalid event ID format with HTTP 400 using centralized { success, message, errors } structure', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(app)
        .get('/api/admin/events/invalid-event-id/bookings')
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

    it('5. Returns HTTP 404 when valid ObjectId does not correspond to any event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      // Act
      const response = await request(app)
        .get(`/api/admin/events/${nonExistentId}/bookings`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('6. Returns HTTP 200 with empty bookings array when event exists and has zero bookings', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .get(`/api/admin/events/${event._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          bookings: [],
        },
      });
    });
  });

  describe('Booking audit records and snapshots', () => {
    it('7. Returns CONFIRMED and CANCELLED bookings with ticketCount, timestamps, refundStatus, and user summary', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const { user: alice } = await registerAndLoginUser({
        name: 'Alice Buyer',
        email: 'alice@example.com',
        role: ROLES.USER,
      });
      const { user: bob } = await registerAndLoginUser({
        name: 'Bob Buyer',
        email: 'bob@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ ticketPrice: 800 });

      const aliceBookedAt = new Date(Date.now() - 2 * HOUR_MS);
      const bobBookedAt = new Date(Date.now() - 4 * HOUR_MS);
      const bobCancelledAt = new Date(Date.now() - HOUR_MS);

      const confirmedBooking = await seedBooking({
        userId: alice.id,
        eventId: event._id,
        ticketCount: 3,
        unitPrice: 800,
        status: 'CONFIRMED',
        bookedAt: aliceBookedAt,
      });
      const cancelledBooking = await seedBooking({
        userId: bob.id,
        eventId: event._id,
        ticketCount: 2,
        unitPrice: 800,
        status: 'CANCELLED',
        bookedAt: bobBookedAt,
        cancelledAt: bobCancelledAt,
        refundStatus: 'REFUNDED',
      });

      // Act
      const response = await request(app)
        .get(`/api/admin/events/${event._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.bookings).toHaveLength(2);

      const confirmedItem = response.body.data.bookings.find(
        (b) => b.id === confirmedBooking._id.toString()
      );
      expect(confirmedItem).toEqual(
        expect.objectContaining({
          id: confirmedBooking._id.toString(),
          userId: alice.id,
          eventId: event._id.toString(),
          ticketCount: 3,
          unitPrice: 800,
          totalPrice: 2400,
          status: 'CONFIRMED',
          bookedAt: aliceBookedAt.toISOString(),
          cancelledAt: null,
          refundStatus: null,
          user: {
            id: alice.id,
            name: 'Alice Buyer',
            email: 'alice@example.com',
          },
        })
      );

      const cancelledItem = response.body.data.bookings.find(
        (b) => b.id === cancelledBooking._id.toString()
      );
      expect(cancelledItem).toEqual(
        expect.objectContaining({
          id: cancelledBooking._id.toString(),
          userId: bob.id,
          eventId: event._id.toString(),
          ticketCount: 2,
          unitPrice: 800,
          totalPrice: 1600,
          status: 'CANCELLED',
          bookedAt: bobBookedAt.toISOString(),
          cancelledAt: bobCancelledAt.toISOString(),
          refundStatus: 'REFUNDED',
          user: {
            id: bob.id,
            name: 'Bob Buyer',
            email: 'bob@example.com',
          },
        })
      );
    });

    it('8. Preserves historical booking unitPrice and totalPrice snapshots even after event ticketPrice changes', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const { user } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ ticketPrice: 500 });
      const booking = await seedBooking({
        userId: user.id,
        eventId: event._id,
        ticketCount: 4,
        unitPrice: 500,
      });
      await Event.findByIdAndUpdate(event._id, { ticketPrice: 1500 });

      // Act
      const response = await request(app)
        .get(`/api/admin/events/${event._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.bookings).toHaveLength(1);
      expect(response.body.data.bookings[0].id).toBe(booking._id.toString());
      expect(response.body.data.bookings[0].unitPrice).toBe(500);
      expect(response.body.data.bookings[0].totalPrice).toBe(2000);
    });

    it('9. Retrieves audit history for cancelled and completed events', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const { user } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const now = Date.now();
      const cancelledEvent = await seedEvent({
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
        cancellationReason: 'Rainout',
        cancelledAt: new Date(now - HOUR_MS),
      });
      const completedEvent = await seedEvent({
        startTime: new Date(now - 5 * HOUR_MS),
        endTime: new Date(now - HOUR_MS),
      });
      const b1 = await seedBooking({
        userId: user.id,
        eventId: cancelledEvent._id,
        status: 'CANCELLED',
        refundStatus: 'REFUNDED',
      });
      const b2 = await seedBooking({
        userId: user.id,
        eventId: completedEvent._id,
        status: 'CONFIRMED',
      });

      // Act
      const cancelledRes = await request(app)
        .get(`/api/admin/events/${cancelledEvent._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      const completedRes = await request(app)
        .get(`/api/admin/events/${completedEvent._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Assert
      expect(cancelledRes.status).toBe(200);
      expect(cancelledRes.body.data.bookings.map((b) => b.id)).toEqual([b1._id.toString()]);
      expect(completedRes.status).toBe(200);
      expect(completedRes.body.data.bookings.map((b) => b.id)).toEqual([b2._id.toString()]);
    });

    it('10. Returns event bookings ordered newest first by bookedAt', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const { user } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent();
      const older = await seedBooking({
        userId: user.id,
        eventId: event._id,
        bookedAt: new Date(Date.now() - 2 * DAY_MS),
      });
      const middle = await seedBooking({
        userId: user.id,
        eventId: event._id,
        bookedAt: new Date(Date.now() - DAY_MS),
      });
      const newest = await seedBooking({
        userId: user.id,
        eventId: event._id,
        bookedAt: new Date(),
      });

      // Act
      const response = await request(app)
        .get(`/api/admin/events/${event._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.bookings.map((b) => b.id)).toEqual([
        newest._id.toString(),
        middle._id.toString(),
        older._id.toString(),
      ]);
    });
  });

  describe('Data isolation and privacy', () => {
    it('11. Returns only bookings for the requested event and excludes other events bookings', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const { user } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });
      const targetEvent = await seedEvent();
      const otherEvent = await seedEvent();

      const targetBooking = await seedBooking({ userId: user.id, eventId: targetEvent._id });
      await seedBooking({ userId: user.id, eventId: otherEvent._id });

      // Act
      const response = await request(app)
        .get(`/api/admin/events/${targetEvent._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.bookings.map((b) => b.id)).toEqual([targetBooking._id.toString()]);
      expect(response.body.data.bookings[0].eventId).toBe(targetEvent._id.toString());
    });

    it('12. Excludes passwordHash, internal fields, and unnecessary sensitive user fields', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const { user } = await registerAndLoginUser({
        name: 'Private User',
        email: 'private@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent();
      await seedBooking({ userId: user.id, eventId: event._id });

      // Act
      const response = await request(app)
        .get(`/api/admin/events/${event._id.toString()}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Assert
      expect(response.status).toBe(200);
      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toContain('passwordHash');

      const [bookingItem] = response.body.data.bookings;
      expect(bookingItem._id).toBeUndefined();
      expect(bookingItem.__v).toBeUndefined();
      expect(bookingItem.user._id).toBeUndefined();
      expect(bookingItem.user.__v).toBeUndefined();
      expect(bookingItem.user.passwordHash).toBeUndefined();
      expect(bookingItem.user.deactivatedAt).toBeUndefined();
      expect(bookingItem.user.isActive).toBeUndefined();
      expect(bookingItem.user.role).toBeUndefined();
    });
  });

  describe('Error handling', () => {
    it('13. Handles unexpected database errors via centralized error handling without exposing internals', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      let response;
      mongoose.set('bufferCommands', false);
      try {
        await mongoose.disconnect();
        response = await request(app)
          .get(`/api/admin/events/${event._id.toString()}/bookings`)
          .set('Authorization', `Bearer ${adminToken}`);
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
