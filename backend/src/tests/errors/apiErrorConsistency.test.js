import fs from 'node:fs';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import app from '../../app.js';
import { EVENT_ADMIN_STATUS, EVENT_CATEGORIES } from '../../constants/events.js';
import { ROLES } from '../../constants/roles.js';
import { errorHandler } from '../../middleware/errorHandler.js';
import Booking from '../../models/Booking.js';
import Event from '../../models/Event.js';
import IdempotencyRecord from '../../models/IdempotencyRecord.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';

let mongoServer;
let mongoUri;
let sequence = 0;

function getTestSlugModel() {
  if (mongoose.models.ErrorTestSlugItem) {
    return mongoose.models.ErrorTestSlugItem;
  }

  const schema = new mongoose.Schema(
    {
      slug: {
        type: String,
        required: true,
        unique: true,
      },
    },
    { collection: 'error_test_slug_items' }
  );

  return mongoose.model('ErrorTestSlugItem', schema);
}

function createErrorHarnessApp() {
  const harness = express();
  harness.use(express.json());

  harness.get('/test/cast-event/:id', async (req, res, next) => {
    try {
      const found = await Event.findById(req.params.id);
      return res.json({ found });
    } catch (error) {
      return next(error);
    }
  });

  harness.get('/test/cast-booking/:id', async (req, res, next) => {
    try {
      const found = await Booking.findById(req.params.id);
      return res.json({ found });
    } catch (error) {
      return next(error);
    }
  });

  harness.post('/test/duplicate-slug', async (req, res, next) => {
    try {
      const TestSlugItem = getTestSlugModel();
      const created = await TestSlugItem.create({ slug: req.body.slug });
      return res.status(201).json({ id: created._id });
    } catch (error) {
      return next(error);
    }
  });

  harness.post('/test/duplicate-idempotency', async (req, res, next) => {
    try {
      const created = await IdempotencyRecord.create({
        userId: req.body.userId,
        key: req.body.key,
        requestHash: 'hash-1',
        bookingId: new mongoose.Types.ObjectId(),
        responseStatus: 201,
        responseBody: { success: true },
      });
      return res.status(201).json({ id: created._id });
    } catch (error) {
      return next(error);
    }
  });

  harness.use(errorHandler);
  return harness;
}

function buildValidEventPayload(overrides = {}) {
  const now = Date.now();
  sequence += 1;

  return {
    eventCode: `EVT-ERR-${now}-${sequence}`,
    name: `Error Consistency Event ${sequence}`,
    description: 'API error consistency test fixture',
    venue: 'Main Arena',
    category: EVENT_CATEGORIES.CONFERENCE,
    startTime: new Date(now + 48 * 60 * 60 * 1000).toISOString(),
    endTime: new Date(now + 50 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 250,
    totalSeats: 100,
    ...overrides,
  };
}

async function seedEvent(overrides = {}) {
  const payload = buildValidEventPayload(overrides);
  return Event.create({
    ...payload,
    startTime: new Date(payload.startTime),
    endTime: new Date(payload.endTime),
    availableSeats: payload.availableSeats ?? payload.totalSeats,
    adminStatus: payload.adminStatus ?? EVENT_ADMIN_STATUS.PUBLISHED,
  });
}

async function registerAndLoginUser({
  name = 'Test User',
  email = 'erruser@example.com',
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

describe('API Error Consistency', () => {
  let harnessApp;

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
    await IdempotencyRecord.init();
    await getTestSlugModel().init();
    harnessApp = createErrorHarnessApp();
  }, 60000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }, 30000);

  beforeEach(async () => {
    if (mongoose.connection.readyState === 0 && mongoUri) {
      await mongoose.connect(mongoUri);
    }
    const collections = mongoose.connection.collections;
    for (const collection of Object.values(collections)) {
      await collection.deleteMany({});
    }
  });

  describe('Unknown route response', () => {
    it('1. Returns HTTP 404 with standard { success: false, message } envelope and no internal details', async () => {
      // Arrange & Act
      const getNotFound = await request(app).get('/api/does-not-exist');
      const postNotFound = await request(app).post('/api/unknown/nested/path').send({});

      // Assert
      for (const response of [getNotFound, postNotFound]) {
        expect(response.status).toBe(404);
        expect(response.body).toEqual({
          success: false,
          message: expect.any(String),
        });
        expect(response.body.message.trim().length).toBeGreaterThan(0);
        expect(response.body.stack).toBeUndefined();
        expect(JSON.stringify(response.body)).not.toMatch(/Error:|node_modules|\.js:\d+/);
      }
    });
  });

  describe('Duplicate-key error handling', () => {
    it('2. Returns HTTP 409 email-conflict response for duplicate normalized email on registration', async () => {
      // Arrange
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'Duplicate@Example.com',
        password: 'StrongPassword123',
      });

      // Act
      const response = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: '  duplicate@example.com ',
        password: 'StrongPassword123',
      });

      // Assert
      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        success: false,
        message: 'Email is already registered',
      });
    });

    it('3. Returns HTTP 409 event-conflict response for duplicate eventCode on event creation', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        name: 'Admin User',
        email: 'admin.dup@example.com',
        role: ROLES.ADMIN,
      });
      const firstPayload = buildValidEventPayload({ eventCode: 'EVT-DUP-100' });
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(firstPayload);

      // Act
      const secondPayload = buildValidEventPayload({ eventCode: '  evt-dup-100  ' });
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(secondPayload);

      // Assert
      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        success: false,
        message: 'Event code already exists',
      });
    });

    it('4. Handles duplicate Idempotency-Key according to the existing booking idempotency contract', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'idem.user@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ eventCode: 'EVT-IDEM-ERR-1' });
      const bookUrl = `/api/events/${event._id.toString()}/book`;

      // Act
      const initialResponse = await request(app)
        .post(bookUrl)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-err-key-1')
        .send({ tickets: 2 });

      const replayResponse = await request(app)
        .post(bookUrl)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-err-key-1')
        .send({ tickets: 2 });

      const conflictResponse = await request(app)
        .post(bookUrl)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'idem-err-key-1')
        .send({ tickets: 3 });

      // Assert
      expect(initialResponse.status).toBe(201);
      expect(replayResponse.status).toBe(201);
      expect(replayResponse.body.data.booking.id).toBe(initialResponse.body.data.booking.id);

      expect(conflictResponse.status).toBe(409);
      expect(conflictResponse.body).toEqual({
        success: false,
        message: 'Idempotency key has already been used with a different request payload',
      });
    });

    it('5. Does not report an unrelated MongoDB unique-index violation as an email conflict', async () => {
      // Arrange
      await request(harnessApp).post('/test/duplicate-slug').send({ slug: 'unique-slug-1' });
      const userId = new mongoose.Types.ObjectId().toString();
      await request(harnessApp).post('/test/duplicate-idempotency').send({
        userId,
        key: 'raw-idem-key-1',
      });

      // Act
      const slugConflict = await request(harnessApp)
        .post('/test/duplicate-slug')
        .send({ slug: 'unique-slug-1' });
      const rawIdemConflict = await request(harnessApp).post('/test/duplicate-idempotency').send({
        userId,
        key: 'raw-idem-key-1',
      });

      // Assert
      for (const response of [slugConflict, rawIdemConflict]) {
        expect(response.status).toBe(409);
        expect(response.body).toEqual({
          success: false,
          message: expect.any(String),
        });
        expect(response.body.message.trim().length).toBeGreaterThan(0);
        expect(response.body.message).not.toMatch(/email/i);
      }
    });
  });

  describe('Invalid MongoDB ObjectId handling', () => {
    it('6. Returns HTTP 400 and never HTTP 500 for malformed event IDs across event endpoints', async () => {
      // Arrange
      const { token: userToken } = await registerAndLoginUser({
        email: 'badid.user@example.com',
        role: ROLES.USER,
      });
      const { token: adminToken } = await registerAndLoginUser({
        email: 'badid.admin@example.com',
        role: ROLES.ADMIN,
      });
      const invalidId = 'not-a-valid-object-id';

      // Act
      const responses = await Promise.all([
        request(app).get(`/api/events/${invalidId}`),
        request(app)
          .put(`/api/events/${invalidId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ name: 'Updated Name' }),
        request(app)
          .post(`/api/events/${invalidId}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ additionalSeats: 10 }),
        request(app)
          .post(`/api/events/${invalidId}/cancel`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ cancellationReason: 'Weather alert' }),
        request(app)
          .delete(`/api/events/${invalidId}`)
          .set('Authorization', `Bearer ${adminToken}`),
        request(app)
          .post(`/api/events/${invalidId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .set('Idempotency-Key', 'bad-event-id-key')
          .send({ tickets: 1 }),
        request(app)
          .get(`/api/admin/events/${invalidId}/bookings`)
          .set('Authorization', `Bearer ${adminToken}`),
      ]);

      // Assert
      for (const response of responses) {
        expect(response.status).toBe(400);
        expect(response.status).not.toBe(500);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toEqual(expect.any(String));
      }
    });

    it('7. Returns HTTP 400 and never HTTP 500 for malformed booking IDs', async () => {
      // Arrange
      const { token: userToken } = await registerAndLoginUser({
        email: 'badbooking.user@example.com',
        role: ROLES.USER,
      });

      // Act
      const response = await request(app)
        .post('/api/bookings/not-a-valid-booking-id/cancel')
        .set('Authorization', `Bearer ${userToken}`);

      // Assert
      expect(response.status).toBe(400);
      expect(response.status).not.toBe(500);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('8. Continues returning HTTP 404 for valid but nonexistent event and booking IDs', async () => {
      // Arrange
      const { token: userToken } = await registerAndLoginUser({
        email: 'missingid.user@example.com',
        role: ROLES.USER,
      });
      const { token: adminToken } = await registerAndLoginUser({
        email: 'missingid.admin@example.com',
        role: ROLES.ADMIN,
      });
      const nonexistentId = new mongoose.Types.ObjectId().toString();

      // Act
      const eventDetailsRes = await request(app).get(`/api/events/${nonexistentId}`);
      const cancelBookingRes = await request(app)
        .post(`/api/bookings/${nonexistentId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      const adminBookingsRes = await request(app)
        .get(`/api/admin/events/${nonexistentId}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Assert
      for (const response of [eventDetailsRes, cancelBookingRes, adminBookingsRes]) {
        expect(response.status).toBe(404);
        expect(response.body).toEqual({
          success: false,
          message: expect.any(String),
        });
      }
    });

    it('9. Preserves existing endpoint-specific validation error structure for invalid IDs', async () => {
      // Arrange
      const { token: userToken } = await registerAndLoginUser({
        email: 'val.user@example.com',
        role: ROLES.USER,
      });

      // Act
      const eventRes = await request(app).get('/api/events/invalid-event-id');
      const bookingRes = await request(app)
        .post('/api/bookings/invalid-booking-id/cancel')
        .set('Authorization', `Bearer ${userToken}`);

      // Assert
      expect(eventRes.status).toBe(400);
      expect(eventRes.body).toEqual({
        success: false,
        message: 'Invalid event ID format',
        errors: [{ field: 'id', message: 'Invalid event ID format' }],
      });

      expect(bookingRes.status).toBe(400);
      expect(bookingRes.body).toEqual({
        success: false,
        message: 'Invalid booking ID format',
        errors: [{ field: 'id', message: 'Invalid booking ID format' }],
      });
    });

    it('10. Converts unhandled Mongoose ObjectId CastErrors in errorHandler to HTTP 400 instead of HTTP 500', async () => {
      // Arrange & Act
      const eventCastRes = await request(harnessApp).get('/test/cast-event/malformed-event-id');
      const bookingCastRes = await request(harnessApp).get(
        '/test/cast-booking/malformed-booking-id'
      );

      // Assert
      for (const response of [eventCastRes, bookingCastRes]) {
        expect(response.status).toBe(400);
        expect(response.status).not.toBe(500);
        expect(response.body).toEqual({
          success: false,
          message: expect.any(String),
        });
        expect(response.body.message.trim().length).toBeGreaterThan(0);
        expect(response.body.stack).toBeUndefined();
      }
    });
  });
});
