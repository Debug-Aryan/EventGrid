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
    eventCode: `EVT-HIST-${sequence}`,
    name: `History Event ${sequence}`,
    description: 'Booking history test event',
    venue: 'Main Auditorium',
    category: EVENT_CATEGORIES.THEATRE,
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
  bookedAt = new Date(),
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

describe('GET /api/bookings/me', () => {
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
      // Arrange & Act
      const response = await request(app).get('/api/bookings/me');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('2. Rejects request with invalid Bearer token with HTTP 401', async () => {
      // Arrange & Act
      const response = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', 'Bearer invalid.jwt.token');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('3. Rejects authenticated ADMIN request with HTTP 403', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
    });

    it('4. Allows authenticated USER to access their booking history with HTTP 200', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'buyer@example.com',
        role: ROLES.USER,
      });

      // Act
      const response = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Booking history and contract', () => {
    it('5. Returns empty bookings array when authenticated USER has no bookings', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'empty@example.com',
        role: ROLES.USER,
      });

      // Act
      const response = await request(app)
        .get('/api/bookings/me')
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

    it('6. Returns CONFIRMED and CANCELLED bookings with refund details and populated event summary', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'history@example.com',
        role: ROLES.USER,
      });
      const upcomingEvent = await seedEvent({
        eventCode: 'EVT-CONF-1',
        name: 'Jazz Evening',
        venue: 'Blue Note Hall',
        category: EVENT_CATEGORIES.CONCERT,
        ticketPrice: 600,
      });
      const cancelledEvent = await seedEvent({
        eventCode: 'EVT-CANC-1',
        name: 'Cancelled Play',
        venue: 'City Theatre',
        category: EVENT_CATEGORIES.THEATRE,
        ticketPrice: 450,
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
        cancellationReason: 'Cast illness',
        cancelledAt: new Date(Date.now() - HOUR_MS),
      });

      const confirmedBookedAt = new Date(Date.now() - 2 * HOUR_MS);
      const cancelledBookedAt = new Date(Date.now() - 5 * HOUR_MS);
      const cancelledAt = new Date(Date.now() - HOUR_MS);

      const confirmedBooking = await seedBooking({
        userId: user.id,
        eventId: upcomingEvent._id,
        ticketCount: 3,
        unitPrice: 600,
        status: 'CONFIRMED',
        bookedAt: confirmedBookedAt,
      });
      const cancelledBooking = await seedBooking({
        userId: user.id,
        eventId: cancelledEvent._id,
        ticketCount: 2,
        unitPrice: 450,
        status: 'CANCELLED',
        bookedAt: cancelledBookedAt,
        cancelledAt,
        refundStatus: 'REFUNDED',
      });

      // Act
      const response = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.bookings).toHaveLength(2);

      const confirmedItem = response.body.data.bookings.find(
        (b) => b.id === confirmedBooking._id.toString()
      );
      expect(confirmedItem).toEqual(
        expect.objectContaining({
          id: confirmedBooking._id.toString(),
          userId: user.id,
          eventId: upcomingEvent._id.toString(),
          ticketCount: 3,
          unitPrice: 600,
          totalPrice: 1800,
          status: 'CONFIRMED',
          bookedAt: confirmedBookedAt.toISOString(),
          cancelledAt: null,
          refundStatus: null,
          event: expect.objectContaining({
            id: upcomingEvent._id.toString(),
            eventCode: 'EVT-CONF-1',
            name: 'Jazz Evening',
            venue: 'Blue Note Hall',
            category: EVENT_CATEGORIES.CONCERT,
            adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
          }),
        })
      );

      const cancelledItem = response.body.data.bookings.find(
        (b) => b.id === cancelledBooking._id.toString()
      );
      expect(cancelledItem).toEqual(
        expect.objectContaining({
          id: cancelledBooking._id.toString(),
          userId: user.id,
          eventId: cancelledEvent._id.toString(),
          ticketCount: 2,
          unitPrice: 450,
          totalPrice: 900,
          status: 'CANCELLED',
          bookedAt: cancelledBookedAt.toISOString(),
          cancelledAt: cancelledAt.toISOString(),
          refundStatus: 'REFUNDED',
          event: expect.objectContaining({
            id: cancelledEvent._id.toString(),
            eventCode: 'EVT-CANC-1',
            name: 'Cancelled Play',
            venue: 'City Theatre',
            category: EVENT_CATEGORIES.THEATRE,
            adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
          }),
        })
      );
    });

    it('7. Returns user bookings ordered newest first by bookedAt', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'ordered@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent();

      const olderBooking = await seedBooking({
        userId: user.id,
        eventId: event._id,
        bookedAt: new Date(Date.now() - 2 * DAY_MS),
      });
      const middleBooking = await seedBooking({
        userId: user.id,
        eventId: event._id,
        bookedAt: new Date(Date.now() - DAY_MS),
      });
      const newestBooking = await seedBooking({
        userId: user.id,
        eventId: event._id,
        bookedAt: new Date(),
      });

      // Act
      const response = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.bookings.map((b) => b.id)).toEqual([
        newestBooking._id.toString(),
        middleBooking._id.toString(),
        olderBooking._id.toString(),
      ]);
    });

    it('8. Preserves historical booking price snapshots even after event ticketPrice increases', async () => {
      // Arrange
      const { token: userToken, user } = await registerAndLoginUser({
        email: 'snapshot@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ ticketPrice: 500 });
      const booking = await seedBooking({
        userId: user.id,
        eventId: event._id,
        ticketCount: 4,
        unitPrice: 500,
        status: 'CONFIRMED',
      });
      await Event.findByIdAndUpdate(event._id, { ticketPrice: 1500 });

      // Act
      const response = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.bookings).toHaveLength(1);
      expect(response.body.data.bookings[0].id).toBe(booking._id.toString());
      expect(response.body.data.bookings[0].unitPrice).toBe(500);
      expect(response.body.data.bookings[0].totalPrice).toBe(2000);
    });
  });

  describe('Data isolation and sanitization', () => {
    it('9. Returns only bookings owned by the authenticated user and isolates other users records', async () => {
      // Arrange
      const { token: userOneToken, user: userOne } = await registerAndLoginUser({
        name: 'Alice',
        email: 'alice@example.com',
        role: ROLES.USER,
      });
      const { token: userTwoToken, user: userTwo } = await registerAndLoginUser({
        name: 'Bob',
        email: 'bob@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent();

      const aliceBooking = await seedBooking({
        userId: userOne.id,
        eventId: event._id,
        ticketCount: 2,
      });
      const bobBooking = await seedBooking({
        userId: userTwo.id,
        eventId: event._id,
        ticketCount: 5,
      });

      // Act
      const aliceResponse = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      const bobResponse = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userTwoToken}`);

      // Assert
      expect(aliceResponse.status).toBe(200);
      expect(aliceResponse.body.data.bookings.map((b) => b.id)).toEqual([
        aliceBooking._id.toString(),
      ]);
      expect(aliceResponse.body.data.bookings[0].userId).toBe(userOne.id);

      expect(bobResponse.status).toBe(200);
      expect(bobResponse.body.data.bookings.map((b) => b.id)).toEqual([bobBooking._id.toString()]);
      expect(bobResponse.body.data.bookings[0].userId).toBe(userTwo.id);
    });

    it('10. Omits internal fields and never exposes password hashes or sensitive user data', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'sanitize@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ cancellationReason: 'Private internal note' });
      await seedBooking({ userId: user.id, eventId: event._id });

      // Act
      const response = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toContain('passwordHash');
      expect(serialized).not.toContain('Private internal note');

      const [bookingItem] = response.body.data.bookings;
      expect(bookingItem._id).toBeUndefined();
      expect(bookingItem.__v).toBeUndefined();
      expect(bookingItem.event._id).toBeUndefined();
      expect(bookingItem.event.__v).toBeUndefined();
      expect(bookingItem.event.cancellationReason).toBeUndefined();
    });
  });

  describe('Error handling', () => {
    it('11. Handles unexpected database errors via centralized error handling without exposing internals', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'dberr@example.com',
        role: ROLES.USER,
      });

      // Act
      let response;
      mongoose.set('bufferCommands', false);
      try {
        await mongoose.disconnect();
        response = await request(app)
          .get('/api/bookings/me')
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
