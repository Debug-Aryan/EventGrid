import fs from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';
import { EVENT_ADMIN_STATUS, EVENT_CATEGORIES } from '../../constants/events.js';
import { ROLES } from '../../constants/roles.js';
import Event from '../../models/Event.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

let mongoServer;
let mongoUri;

function buildValidEventPayload(overrides = {}) {
  const now = Date.now();

  return {
    eventCode: 'EVT-2026-001',
    name: 'Summer Rock Concert',
    description: 'Live outdoor rock performance',
    venue: 'Olympic Stadium',
    category: EVENT_CATEGORIES.CONCERT,
    startTime: new Date(now + 2 * DAY_MS).toISOString(),
    endTime: new Date(now + 2 * DAY_MS + 3 * HOUR_MS).toISOString(),
    ticketPrice: 1500,
    totalSeats: 250,
    ...overrides,
  };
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

  return loginResponse.body.data.token;
}

describe('POST /api/events', () => {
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
  }, 30000);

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

  describe('Authorization', () => {
    it('1. Rejects guest request with HTTP 401', async () => {
      // Arrange
      const payload = buildValidEventPayload();

      // Act
      const response = await request(app).post('/api/events').send(payload);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('2. Rejects authenticated USER with HTTP 403', async () => {
      // Arrange
      const userToken = await registerAndLoginUser({
        email: 'regular@example.com',
        role: ROLES.USER,
      });
      const payload = buildValidEventPayload();

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('3. Allows authenticated ADMIN to create an event and returns HTTP 201', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const payload = buildValidEventPayload();

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Successful creation', () => {
    it('4. Persists valid event in MongoDB with normalized eventCode, PUBLISHED status, full inventory, and timestamps', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const payload = buildValidEventPayload({
        eventCode: '  evt-persist-1  ',
        name: '  Tech Summit 2026  ',
        venue: '  Convention Hall  ',
        totalSeats: 400,
      });

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(201);
      const persisted = await Event.findOne({ eventCode: 'EVT-PERSIST-1' }).lean();
      expect(persisted).not.toBeNull();
      expect(persisted.name).toBe('Tech Summit 2026');
      expect(persisted.venue).toBe('Convention Hall');
      expect(persisted.adminStatus).toBe(EVENT_ADMIN_STATUS.PUBLISHED);
      expect(persisted.totalSeats).toBe(400);
      expect(persisted.availableSeats).toBe(400);
      expect(persisted.cancellationReason).toBeNull();
      expect(persisted.cancelledAt).toBeNull();
      expect(persisted.createdAt).toBeInstanceOf(Date);
      expect(persisted.updatedAt).toBeInstanceOf(Date);
    });

    it('5. Returns { success, message, data } envelope with public event fields and omits internal fields', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const payload = buildValidEventPayload({ eventCode: 'EVT-RESP-1' });

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(201);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          event: expect.objectContaining({
            id: expect.any(String),
            eventCode: 'EVT-RESP-1',
            name: payload.name,
            description: payload.description,
            venue: payload.venue,
            category: payload.category,
            startTime: payload.startTime,
            endTime: payload.endTime,
            ticketPrice: payload.ticketPrice,
            totalSeats: payload.totalSeats,
            availableSeats: payload.totalSeats,
            adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
            createdAt: expect.any(String),
            updatedAt: expect.any(String),
          }),
        },
      });
      expect(response.body.data.event._id).toBeUndefined();
      expect(response.body.data.event.__v).toBeUndefined();
      expect(response.body.data.event.cancellationReason).toBeUndefined();
      expect(response.body.data.event.cancelledAt).toBeUndefined();
    });
  });

  describe('Input validation', () => {
    it('6. Rejects empty request body and missing required fields with HTTP 400', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const emptyResponse = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});

      const missingNamePayload = buildValidEventPayload();
      delete missingNamePayload.name;
      const missingNameResponse = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(missingNamePayload);

      // Assert
      expect(emptyResponse.status).toBe(400);
      expect(emptyResponse.body.success).toBe(false);
      expect(missingNameResponse.status).toBe(400);
      expect(missingNameResponse.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('7. Rejects invalid field types with HTTP 400', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const payload = buildValidEventPayload({
        name: 12345,
        venue: { city: 'Mumbai' },
        ticketPrice: 'not-a-number',
        totalSeats: '100',
      });

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('8. Rejects invalid event category with HTTP 400', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const payload = buildValidEventPayload({ category: 'WORKSHOP' });

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('9. Rejects malformed date/time values with HTTP 400', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const payload = buildValidEventPayload({
        startTime: 'not-a-date',
        endTime: 'also-invalid',
      });

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('10. Rejects event whose startTime is not in the future with HTTP 400', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const now = Date.now();
      const payload = buildValidEventPayload({
        startTime: new Date(now - HOUR_MS).toISOString(),
        endTime: new Date(now + 2 * HOUR_MS).toISOString(),
      });

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('11. Rejects invalid ticketPrice (< 0) and invalid totalSeats (< 1 or non-integer) with HTTP 400', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const negativePriceResponse = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildValidEventPayload({ eventCode: 'EVT-NEG-PRICE', ticketPrice: -10 }));

      const zeroSeatsResponse = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildValidEventPayload({ eventCode: 'EVT-ZERO-SEATS', totalSeats: 0 }));

      const floatSeatsResponse = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildValidEventPayload({ eventCode: 'EVT-FLOAT-SEATS', totalSeats: 10.5 }));

      // Assert
      expect(negativePriceResponse.status).toBe(400);
      expect(negativePriceResponse.body.success).toBe(false);
      expect(zeroSeatsResponse.status).toBe(400);
      expect(zeroSeatsResponse.body.success).toBe(false);
      expect(floatSeatsResponse.status).toBe(400);
      expect(floatSeatsResponse.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('12. Prevents protected server-managed fields from overriding system-generated values', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const payload = buildValidEventPayload({
        eventCode: 'EVT-PROTECTED-1',
        availableSeats: 5,
        cancellationReason: 'Tampered reason',
        cancelledAt: new Date().toISOString(),
        createdAt: '2020-01-01T00:00:00.000Z',
      });

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });
  });

  describe('Business rules and error handling', () => {
    it('13. Rejects event when endTime is before or equal to startTime with HTTP 400', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const now = Date.now();
      const startTime = new Date(now + 4 * DAY_MS).toISOString();

      // Act
      const equalResponse = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildValidEventPayload({ eventCode: 'EVT-EQ-TIME', startTime, endTime: startTime }));

      const beforeResponse = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(
          buildValidEventPayload({
            eventCode: 'EVT-BEFORE-TIME',
            startTime,
            endTime: new Date(now + 3 * DAY_MS).toISOString(),
          })
        );

      // Assert
      expect(equalResponse.status).toBe(400);
      expect(beforeResponse.status).toBe(400);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('14. Rejects creating an event directly in CANCELLED state with HTTP 400', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const payload = buildValidEventPayload({
        eventCode: 'EVT-DIRECT-CANCEL',
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
      });

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(await Event.countDocuments()).toBe(0);
    });

    it('15. Enforces unique eventCode case-insensitively and returns HTTP 409', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildValidEventPayload({ eventCode: 'EVT-DUP-1' }));

      // Act
      const duplicateResponse = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(buildValidEventPayload({ eventCode: 'evt-dup-1' }));

      // Assert
      expect(duplicateResponse.status).toBe(409);
      expect(duplicateResponse.body.success).toBe(false);
      expect(duplicateResponse.body.message).toEqual(expect.any(String));
      expect(duplicateResponse.body.message.toLowerCase()).not.toContain('email');
      expect(await Event.countDocuments()).toBe(1);
    });

    it('16. Formats validation errors using the centralized { success, message, errors } structure', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({});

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

    it('17. Handles unexpected database errors via centralized error handling without exposing internals', async () => {
      // Arrange
      const adminToken = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const payload = buildValidEventPayload({ eventCode: 'EVT-DB-ERR' });

      // Act
      let response;
      mongoose.set('bufferCommands', false);
      try {
        await mongoose.disconnect();
        response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(payload);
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
