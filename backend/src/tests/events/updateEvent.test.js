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
    eventCode: `EVT-UPD-${sequence}`,
    name: `Original Event ${sequence}`,
    description: 'Original description',
    venue: 'Original Arena',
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
  const doc = {
    userId: userId || new mongoose.Types.ObjectId(),
    eventId,
    ticketCount,
    unitPrice,
    totalPrice: ticketCount * unitPrice,
    bookedAt: now,
    status,
    cancelledAt: status === 'CANCELLED' ? now : null,
    refundStatus: status === 'CANCELLED' ? 'REFUNDED' : null,
    createdAt: now,
    updatedAt: now,
  };

  const result = await mongoose.connection.collection('bookings').insertOne(doc);
  return { ...doc, _id: result.insertedId };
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

describe('PUT /api/events/:id', () => {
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

  describe('Authorization', () => {
    it('1. Rejects guest update request with HTTP 401', async () => {
      // Arrange
      const event = await seedEvent({ name: 'Unchanged Name' });

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .send({ name: 'Updated Name' });

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.name).toBe('Unchanged Name');
    });

    it('2. Rejects authenticated USER update request with HTTP 403', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });
      const event = await seedEvent({ name: 'Unchanged Name' });

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated Name' });

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.name).toBe('Unchanged Name');
    });

    it('3. Allows authenticated ADMIN to update an event and returns HTTP 200', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated Concert Name' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
    });
  });

  describe('Successful updates', () => {
    it('4. Updates permitted fields and persists changes in MongoDB', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();
      const now = Date.now();
      const newStart = new Date(now + 5 * DAY_MS).toISOString();
      const newEnd = new Date(now + 5 * DAY_MS + 4 * HOUR_MS).toISOString();

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: '  Updated Gala  ',
          description: '  Updated gala description  ',
          venue: '  Grand Hall  ',
          category: EVENT_CATEGORIES.THEATRE,
          startTime: newStart,
          endTime: newEnd,
          ticketPrice: 950,
          totalSeats: 200,
        });

      // Assert
      expect(response.status).toBe(200);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.name).toBe('Updated Gala');
      expect(persisted.description).toBe('Updated gala description');
      expect(persisted.venue).toBe('Grand Hall');
      expect(persisted.category).toBe(EVENT_CATEGORIES.THEATRE);
      expect(persisted.startTime.toISOString()).toBe(newStart);
      expect(persisted.endTime.toISOString()).toBe(newEnd);
      expect(persisted.ticketPrice).toBe(950);
      expect(persisted.totalSeats).toBe(200);
      expect(persisted.availableSeats).toBe(200);
    });

    it('5. Keeps fields not included in the request unchanged (partial update)', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({
        name: 'Initial Name',
        venue: 'Initial Venue',
        ticketPrice: 750,
        totalSeats: 120,
        availableSeats: 120,
      });

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ venue: 'New Venue' });

      // Assert
      expect(response.status).toBe(200);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.venue).toBe('New Venue');
      expect(persisted.name).toBe('Initial Name');
      expect(persisted.ticketPrice).toBe(750);
      expect(persisted.totalSeats).toBe(120);
      expect(persisted.availableSeats).toBe(120);
    });

    it('6. Returns { success, message, data } envelope with public fields and omits internal fields', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ eventCode: 'EVT-UPD-ENV' });

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Envelope Updated Name' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          event: expect.objectContaining({
            id: event._id.toString(),
            eventCode: 'EVT-UPD-ENV',
            name: 'Envelope Updated Name',
            venue: event.venue,
            category: event.category,
            ticketPrice: event.ticketPrice,
            totalSeats: event.totalSeats,
            availableSeats: event.availableSeats,
            adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
          }),
        },
      });
      expect(response.body.data.event._id).toBeUndefined();
      expect(response.body.data.event.__v).toBeUndefined();
      expect(response.body.data.event.cancellationReason).toBeUndefined();
      expect(response.body.data.event.cancelledAt).toBeUndefined();
    });

    it('7. Prevents server-managed fields from being overridden by the client', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 100 });

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Attempt Override',
          availableSeats: 1,
          cancelledAt: new Date().toISOString(),
          cancellationReason: 'Spoofed reason',
          createdAt: '2020-01-01T00:00:00.000Z',
        });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.availableSeats).toBe(100);
      expect(persisted.cancellationReason).toBeNull();
      expect(persisted.cancelledAt).toBeNull();
    });
  });

  describe('Input validation', () => {
    it('8. Rejects invalid event ID format with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(app)
        .put('/api/events/not-a-valid-id')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated Name' });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('9. Returns HTTP 404 when valid ObjectId does not correspond to any event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const nonExistentId = new mongoose.Types.ObjectId().toString();

      // Act
      const response = await request(app)
        .put(`/api/events/${nonExistentId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Updated Name' });

      // Assert
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('10. Rejects empty request body and invalid field types with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const emptyResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({});

      const invalidTypeResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 12345, venue: { city: 'Delhi' } });

      // Assert
      expect(emptyResponse.status).toBe(400);
      expect(emptyResponse.body.success).toBe(false);
      expect(invalidTypeResponse.status).toBe(400);
      expect(invalidTypeResponse.body.success).toBe(false);
    });

    it('11. Rejects invalid category and malformed date/time values with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const badCategoryResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ category: 'INVALID_CAT' });

      const badDateResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ startTime: 'not-a-date' });

      // Assert
      expect(badCategoryResponse.status).toBe(400);
      expect(badDateResponse.status).toBe(400);
    });

    it('12. Rejects rescheduling startTime to the past or endTime <= startTime with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const now = Date.now();
      const event = await seedEvent({
        startTime: new Date(now + 4 * DAY_MS),
        endTime: new Date(now + 4 * DAY_MS + 3 * HOUR_MS),
      });

      // Act
      const pastStartResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ startTime: new Date(now - HOUR_MS).toISOString() });

      const endBeforeExistingStartResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ endTime: new Date(now + 2 * DAY_MS).toISOString() });

      const startAfterExistingEndResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ startTime: new Date(now + 6 * DAY_MS).toISOString() });

      // Assert
      expect(pastStartResponse.status).toBe(400);
      expect(endBeforeExistingStartResponse.status).toBe(400);
      expect(startAfterExistingEndResponse.status).toBe(400);
    });

    it('13. Rejects invalid ticketPrice and invalid totalSeats values with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const negativePrice = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ ticketPrice: -1 });

      const stringPrice = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ ticketPrice: '500' });

      const zeroSeats = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ totalSeats: 0 });

      const floatSeats = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ totalSeats: 25.5 });

      // Assert
      expect(negativePrice.status).toBe(400);
      expect(stringPrice.status).toBe(400);
      expect(zeroSeats.status).toBe(400);
      expect(floatSeats.status).toBe(400);
    });
  });

  describe('Business rules and booking integrity', () => {
    it('14. Updating ticketPrice preserves existing booking price snapshots in MongoDB', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ ticketPrice: 500, totalSeats: 100, availableSeats: 97 });
      const booking = await seedBooking({
        eventId: event._id,
        ticketCount: 3,
        unitPrice: 500,
        status: 'CONFIRMED',
      });

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ ticketPrice: 900 });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.event.ticketPrice).toBe(900);

      const persistedBooking = await mongoose.connection
        .collection('bookings')
        .findOne({ _id: booking._id });
      expect(persistedBooking.unitPrice).toBe(500);
      expect(persistedBooking.totalPrice).toBe(1500);
    });

    it('15. Rejects reducing totalSeats below the count of confirmed booked tickets', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 85 });
      await seedBooking({ eventId: event._id, ticketCount: 10, status: 'CONFIRMED' });
      await seedBooking({ eventId: event._id, ticketCount: 5, status: 'CONFIRMED' });
      await seedBooking({ eventId: event._id, ticketCount: 20, status: 'CANCELLED' });

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ totalSeats: 14 });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.totalSeats).toBe(100);
      expect(persisted.availableSeats).toBe(85);
    });

    it('16. Recalculates availableSeats consistently when increasing or decreasing totalSeats above confirmed bookings', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 85 });
      await seedBooking({ eventId: event._id, ticketCount: 15, status: 'CONFIRMED' });

      // Act — increase capacity
      const increaseResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ totalSeats: 150 });

      // Act — decrease capacity (still >= 15 confirmed)
      const decreaseResponse = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ totalSeats: 40 });

      // Assert
      expect(increaseResponse.status).toBe(200);
      expect(increaseResponse.body.data.event.totalSeats).toBe(150);
      expect(increaseResponse.body.data.event.availableSeats).toBe(135);

      expect(decreaseResponse.status).toBe(200);
      expect(decreaseResponse.body.data.event.totalSeats).toBe(40);
      expect(decreaseResponse.body.data.event.availableSeats).toBe(25);
    });

    it('17. Does not modify existing bookings or availableSeats during unrelated event updates', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ totalSeats: 100, availableSeats: 92 });
      const booking = await seedBooking({
        eventId: event._id,
        ticketCount: 8,
        unitPrice: 500,
        status: 'CONFIRMED',
      });

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Renamed Event', venue: 'New Stadium' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.event.totalSeats).toBe(100);
      expect(response.body.data.event.availableSeats).toBe(92);

      const persistedBooking = await mongoose.connection
        .collection('bookings')
        .findOne({ _id: booking._id });
      expect(persistedBooking.ticketCount).toBe(8);
      expect(persistedBooking.status).toBe('CONFIRMED');
    });

    it('18. Rejects arbitrary lifecycle state override via update request with HTTP 400', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({ adminStatus: EVENT_ADMIN_STATUS.PUBLISHED });

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ adminStatus: EVENT_ADMIN_STATUS.CANCELLED });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(event._id).lean();
      expect(persisted.adminStatus).toBe(EVENT_ADMIN_STATUS.PUBLISHED);
    });

    it('19. Rejects updating an already cancelled event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const cancelledEvent = await seedEvent({
        name: 'Cancelled Event',
        adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
        cancellationReason: 'Organizer cancelled',
        cancelledAt: new Date(),
      });

      // Act
      const response = await request(app)
        .put(`/api/events/${cancelledEvent._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Attempted Edit' });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(cancelledEvent._id).lean();
      expect(persisted.name).toBe('Cancelled Event');
    });

    it('20. Rejects updating an already completed event', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const now = Date.now();
      const completedEvent = await seedEvent({
        name: 'Completed Event',
        startTime: new Date(now - 5 * HOUR_MS),
        endTime: new Date(now - HOUR_MS),
      });

      // Act
      const response = await request(app)
        .put(`/api/events/${completedEvent._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Attempted Edit' });

      // Assert
      expect([400, 409]).toContain(response.status);
      expect(response.body.success).toBe(false);
      const persisted = await Event.findById(completedEvent._id).lean();
      expect(persisted.name).toBe('Completed Event');
    });
  });

  describe('Error handling', () => {
    it('21. Formats validation errors using the centralized { success, message, errors } structure', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent();

      // Act
      const response = await request(app)
        .put(`/api/events/${event._id.toString()}`)
        .set('Authorization', `Bearer ${token}`)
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

    it('22. Handles unexpected database errors via centralized error handling without exposing internals', async () => {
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
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${token}`)
          .send({ name: 'Trigger Error' });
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
