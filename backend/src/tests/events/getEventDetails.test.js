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
let sequence = 0;

function buildEventPayload(overrides = {}) {
  const now = Date.now();
  sequence += 1;

  return {
    eventCode: `EVT-DETAIL-${sequence}`,
    name: `Sample Event ${sequence}`,
    description: 'Detailed event description',
    venue: 'Main Arena',
    category: EVENT_CATEGORIES.CONCERT,
    startTime: new Date(now + 2 * DAY_MS),
    endTime: new Date(now + 2 * DAY_MS + 2 * HOUR_MS),
    ticketPrice: 500,
    totalSeats: 100,
    availableSeats: 80,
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

  return loginResponse.body.data.token;
}

describe('GET /api/events/:id', () => {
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
    sequence = 0;
    if (mongoose.connection.readyState === 0 && mongoUri) {
      await mongoose.connect(mongoUri);
    }
    const collections = mongoose.connection.collections;
    for (const collection of Object.values(collections)) {
      await collection.deleteMany({});
    }
  });

  describe('Public access and standard response', () => {
    it('1. Allows a guest to retrieve an existing event without an Authorization header', async () => {
      // Arrange
      const event = await seedEvent({ eventCode: 'EVT-GUEST-1', name: 'Public Gala' });

      // Act
      const response = await request(app).get(`/api/events/${event._id.toString()}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.event.id).toBe(event._id.toString());
    });

    it('2. Allows an authenticated USER to retrieve an existing event', async () => {
      // Arrange
      const token = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ eventCode: 'EVT-USER-1', name: 'User Show' });

      // Act
      const response = await request(app)
        .get(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.event.id).toBe(event._id.toString());
    });

    it('3. Allows an authenticated ADMIN to retrieve an existing event', async () => {
      // Arrange
      const token = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ eventCode: 'EVT-ADMIN-1', name: 'Admin View Show' });

      // Act
      const response = await request(app)
        .get(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.event.id).toBe(event._id.toString());
    });

    it('4. Returns the standard { success, message, data } envelope with expected public event details', async () => {
      // Arrange
      const now = Date.now();
      const startTime = new Date(now + 3 * DAY_MS);
      const endTime = new Date(now + 3 * DAY_MS + 3 * HOUR_MS);
      const event = await seedEvent({
        eventCode: 'EVT-DETAILS-1',
        name: 'Symphony Live',
        description: 'Full orchestral performance',
        venue: 'Grand Opera House',
        category: EVENT_CATEGORIES.THEATRE,
        startTime,
        endTime,
        ticketPrice: 1200,
        totalSeats: 300,
        availableSeats: 175,
        adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
      });

      // Act
      const response = await request(app).get(`/api/events/${event._id.toString()}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          event: expect.objectContaining({
            id: event._id.toString(),
            eventCode: 'EVT-DETAILS-1',
            name: 'Symphony Live',
            description: 'Full orchestral performance',
            venue: 'Grand Opera House',
            category: EVENT_CATEGORIES.THEATRE,
            startTime: startTime.toISOString(),
            endTime: endTime.toISOString(),
            ticketPrice: 1200,
            totalSeats: 300,
            availableSeats: 175,
            adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
          }),
        },
      });
    });

    it('5. Does not expose internal database or sensitive fields', async () => {
      // Arrange
      const event = await seedEvent({ eventCode: 'EVT-SANITIZED-1' });

      // Act
      const response = await request(app).get(`/api/events/${event._id.toString()}`);

      // Assert
      expect(response.status).toBe(200);
      const returnedEvent = response.body.data.event;
      expect(returnedEvent._id).toBeUndefined();
      expect(returnedEvent.__v).toBeUndefined();
      expect(returnedEvent.cancellationReason).toBeUndefined();
      expect(returnedEvent.cancelledAt).toBeUndefined();
    });
  });

  describe('Event lifecycle states', () => {
    it('6. Allows retrieving a completed event directly by ID', async () => {
      // Arrange
      const now = Date.now();
      const completedEvent = await seedEvent({
        eventCode: 'EVT-COMPLETED-1',
        name: 'Completed Concert',
        startTime: new Date(now - 5 * HOUR_MS),
        endTime: new Date(now - HOUR_MS),
        adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
      });

      // Act
      const response = await request(app).get(`/api/events/${completedEvent._id.toString()}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.event.id).toBe(completedEvent._id.toString());
      expect(response.body.data.event.eventCode).toBe('EVT-COMPLETED-1');
    });

    it('7. Allows retrieving an admin-cancelled event directly by ID', async () => {
      // Arrange
      const cancelledEvent = await seedEvent({
        eventCode: 'EVT-CANCELLED-1',
        name: 'Cancelled Match',
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
        cancellationReason: 'Weather disruption',
        cancelledAt: new Date(),
      });

      // Act
      const response = await request(app).get(`/api/events/${cancelledEvent._id.toString()}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.event.id).toBe(cancelledEvent._id.toString());
      expect(response.body.data.event.adminStatus).toBe(EVENT_ADMIN_STATUS.CANCELLED);
    });

    it('8. Allows retrieving a sold-out event with zero available seats', async () => {
      // Arrange
      const soldOutEvent = await seedEvent({
        eventCode: 'EVT-SOLDOUT-1',
        name: 'Sold Out Show',
        totalSeats: 200,
        availableSeats: 0,
      });

      // Act
      const response = await request(app).get(`/api/events/${soldOutEvent._id.toString()}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.event.totalSeats).toBe(200);
      expect(response.body.data.event.availableSeats).toBe(0);
    });
  });

  describe('Not found, validation, and centralized error handling', () => {
    it('9. Returns HTTP 404 when a valid ObjectId does not correspond to any event', async () => {
      // Arrange
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      // Act
      const response = await request(app).get(`/api/events/${nonExistentId}`);

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('10. Returns HTTP 400 when event ID format is invalid', async () => {
      // Arrange & Act
      const response = await request(app).get('/api/events/not-a-valid-object-id');

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('11. Handles database/unexpected errors via centralized error handling without exposing internals', async () => {
      // Arrange
      const event = await seedEvent({ eventCode: 'EVT-ERR-1' });
      const eventId = event._id.toString();

      mongoose.set('bufferCommands', false);
      await mongoose.disconnect();

      // Act
      let response;
      try {
        response = await request(app).get(`/api/events/${eventId}`);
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
