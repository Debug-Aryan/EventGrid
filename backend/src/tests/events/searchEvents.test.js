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
let sequence = 0;

function buildEventPayload(overrides = {}) {
  const now = Date.now();
  sequence += 1;

  return {
    eventCode: `EVT-SEARCH-${sequence}`,
    name: `Sample Event ${sequence}`,
    description: 'Sample event description',
    venue: 'Main Arena',
    category: EVENT_CATEGORIES.CONCERT,
    startTime: new Date(now + 2 * DAY_MS),
    endTime: new Date(now + 2 * DAY_MS + 2 * HOUR_MS),
    ticketPrice: 500,
    totalSeats: 100,
    availableSeats: 100,
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
    ...overrides,
  };
}

async function seedEvents(items) {
  return Event.insertMany(items.map((item) => buildEventPayload(item)));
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

describe('GET /api/events/search', () => {
  beforeAll(async () => {
    if (process.env.MONGODB_TEST_URI) {
      await mongoose.connect(process.env.MONGODB_TEST_URI);
    } else {
      const options = fs.existsSync(LOCAL_MONGOD_PATH)
        ? { binary: { systemBinary: LOCAL_MONGOD_PATH, version: '8.0.10' } }
        : {};
      mongoServer = await MongoMemoryServer.create(options);
      await mongoose.connect(mongoServer.getUri());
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
    const collections = mongoose.connection.collections;
    for (const collection of Object.values(collections)) {
      await collection.deleteMany({});
    }
  });

  describe('Public access', () => {
    it('1. Allows a guest to search events without an Authorization header', async () => {
      // Arrange
      await seedEvents([{ eventCode: 'EVT-PUB-1', name: 'Rock Night' }]);

      // Act
      const response = await request(app).get('/api/events/search').query({ name: 'Rock' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
    });

    it('2. Allows an authenticated USER to search events', async () => {
      // Arrange
      const token = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });
      await seedEvents([{ eventCode: 'EVT-USER-1', name: 'Indie Concert' }]);

      // Act
      const response = await request(app)
        .get('/api/events/search')
        .set('Authorization', `Bearer ${token}`)
        .query({ name: 'Indie' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
    });

    it('3. Allows an authenticated ADMIN to search events', async () => {
      // Arrange
      const token = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      await seedEvents([{ eventCode: 'EVT-ADMIN-1', name: 'Admin Tech Talk' }]);

      // Act
      const response = await request(app)
        .get('/api/events/search')
        .set('Authorization', `Bearer ${token}`)
        .query({ name: 'Tech' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
    });
  });

  describe('Search by event name', () => {
    it('4. Returns events matching name case-insensitively with partial match', async () => {
      // Arrange
      await seedEvents([
        { eventCode: 'EVT-NAME-1', name: 'Summer Rock Festival' },
        { eventCode: 'EVT-NAME-2', name: 'Classical Evening' },
      ]);

      // Act
      const response = await request(app).get('/api/events/search').query({ name: 'rock' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-NAME-1');
    });

    it('5. Returns an empty list when no event name matches', async () => {
      // Arrange
      await seedEvents([{ eventCode: 'EVT-NAME-3', name: 'Jazz Night' }]);

      // Act
      const response = await request(app)
        .get('/api/events/search')
        .query({ name: 'NonExistentShow' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toEqual([]);
    });
  });

  describe('Search by venue', () => {
    it('6. Returns events matching venue case-insensitively', async () => {
      // Arrange
      await seedEvents([
        { eventCode: 'EVT-VEN-1', venue: 'Olympic Stadium' },
        { eventCode: 'EVT-VEN-2', venue: 'City Theatre' },
      ]);

      // Act
      const response = await request(app).get('/api/events/search').query({ venue: 'olympic' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-VEN-1');
    });

    it('7. Returns an empty list when no venue matches', async () => {
      // Arrange
      await seedEvents([{ eventCode: 'EVT-VEN-3', venue: 'Grand Hall' }]);

      // Act
      const response = await request(app)
        .get('/api/events/search')
        .query({ venue: 'UnknownVenue' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toEqual([]);
    });
  });

  describe('Filter by category', () => {
    it('8. Filters events by valid category and excludes other categories', async () => {
      // Arrange
      await seedEvents([
        { eventCode: 'EVT-CAT-1', category: EVENT_CATEGORIES.CONFERENCE },
        { eventCode: 'EVT-CAT-2', category: EVENT_CATEGORIES.SPORTS },
      ]);

      // Act
      const response = await request(app)
        .get('/api/events/search')
        .query({ category: EVENT_CATEGORIES.CONFERENCE });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-CAT-1');
    });

    it('9. Returns HTTP 400 when category is invalid', async () => {
      // Arrange & Act
      const response = await request(app)
        .get('/api/events/search')
        .query({ category: 'INVALID_CATEGORY' });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });
  });

  describe('Filter by date range', () => {
    it('10. Filters events within startDate and endDate including exact boundaries', async () => {
      // Arrange
      const now = Date.now();
      const rangeStart = new Date(now + 2 * DAY_MS);
      const insideDate = new Date(now + 4 * DAY_MS);
      const rangeEnd = new Date(now + 6 * DAY_MS);

      await seedEvents([
        {
          eventCode: 'EVT-BEFORE',
          startTime: new Date(now + 1 * DAY_MS),
          endTime: new Date(now + 1 * DAY_MS + 2 * HOUR_MS),
        },
        {
          eventCode: 'EVT-START-BOUNDARY',
          startTime: rangeStart,
          endTime: new Date(rangeStart.getTime() + 2 * HOUR_MS),
        },
        {
          eventCode: 'EVT-INSIDE',
          startTime: insideDate,
          endTime: new Date(insideDate.getTime() + 2 * HOUR_MS),
        },
        {
          eventCode: 'EVT-END-BOUNDARY',
          startTime: rangeEnd,
          endTime: new Date(rangeEnd.getTime() + 2 * HOUR_MS),
        },
        {
          eventCode: 'EVT-AFTER',
          startTime: new Date(now + 8 * DAY_MS),
          endTime: new Date(now + 8 * DAY_MS + 2 * HOUR_MS),
        },
      ]);

      // Act
      const response = await request(app).get('/api/events/search').query({
        startDate: rangeStart.toISOString(),
        endDate: rangeEnd.toISOString(),
      });

      // Assert
      expect(response.status).toBe(200);
      const codes = response.body.data.events.map((event) => event.eventCode);
      expect(codes).toHaveLength(3);
      expect(codes).toEqual(
        expect.arrayContaining(['EVT-START-BOUNDARY', 'EVT-INSIDE', 'EVT-END-BOUNDARY'])
      );
    });

    it('11. Supports single-sided startDate or endDate filters', async () => {
      // Arrange
      const now = Date.now();
      const cutoff = new Date(now + 5 * DAY_MS);
      await seedEvents([
        {
          eventCode: 'EVT-EARLY',
          startTime: new Date(now + 2 * DAY_MS),
          endTime: new Date(now + 2 * DAY_MS + 2 * HOUR_MS),
        },
        {
          eventCode: 'EVT-LATE',
          startTime: new Date(now + 7 * DAY_MS),
          endTime: new Date(now + 7 * DAY_MS + 2 * HOUR_MS),
        },
      ]);

      // Act
      const response = await request(app)
        .get('/api/events/search')
        .query({ startDate: cutoff.toISOString() });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-LATE');
    });

    it('12. Returns HTTP 400 for invalid date formats', async () => {
      // Arrange & Act
      const response = await request(app)
        .get('/api/events/search')
        .query({ startDate: 'not-a-valid-date' });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('13. Returns HTTP 400 when startDate is after endDate', async () => {
      // Arrange
      const now = Date.now();
      const startDate = new Date(now + 10 * DAY_MS).toISOString();
      const endDate = new Date(now + 5 * DAY_MS).toISOString();

      // Act
      const response = await request(app).get('/api/events/search').query({ startDate, endDate });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });
  });

  describe('Filter by price range', () => {
    it('14. Filters events within minPrice and maxPrice including exact boundaries', async () => {
      // Arrange
      await seedEvents([
        { eventCode: 'EVT-CHEAP', ticketPrice: 100 },
        { eventCode: 'EVT-MIN', ticketPrice: 250 },
        { eventCode: 'EVT-MID', ticketPrice: 500 },
        { eventCode: 'EVT-MAX', ticketPrice: 1000 },
        { eventCode: 'EVT-EXPENSIVE', ticketPrice: 1500 },
      ]);

      // Act
      const response = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 250, maxPrice: 1000 });

      // Assert
      expect(response.status).toBe(200);
      const codes = response.body.data.events.map((event) => event.eventCode);
      expect(codes).toHaveLength(3);
      expect(codes).toEqual(expect.arrayContaining(['EVT-MIN', 'EVT-MID', 'EVT-MAX']));
    });

    it('15. Supports single-sided minPrice or maxPrice filters', async () => {
      // Arrange
      await seedEvents([
        { eventCode: 'EVT-LOW', ticketPrice: 150 },
        { eventCode: 'EVT-HIGH', ticketPrice: 900 },
      ]);

      // Act
      const response = await request(app).get('/api/events/search').query({ maxPrice: 300 });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-LOW');
    });

    it('16. Returns HTTP 400 for invalid or negative numeric price parameters', async () => {
      // Arrange & Act
      const nonNumericResponse = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 'abc' });
      const negativeResponse = await request(app)
        .get('/api/events/search')
        .query({ maxPrice: -50 });

      // Assert
      expect(nonNumericResponse.status).toBe(400);
      expect(nonNumericResponse.body.success).toBe(false);
      expect(negativeResponse.status).toBe(400);
      expect(negativeResponse.body.success).toBe(false);
    });

    it('17. Returns HTTP 400 when minPrice is greater than maxPrice', async () => {
      // Arrange & Act
      const response = await request(app)
        .get('/api/events/search')
        .query({ minPrice: 1000, maxPrice: 200 });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });
  });

  describe('Combined filters and empty results', () => {
    it('18. Combines all five criteria using AND semantics', async () => {
      // Arrange
      const now = Date.now();
      const targetStart = new Date(now + 4 * DAY_MS);

      await seedEvents([
        {
          eventCode: 'EVT-MATCH',
          name: 'National Robotics Conference',
          venue: 'Convention Center',
          category: EVENT_CATEGORIES.CONFERENCE,
          startTime: targetStart,
          endTime: new Date(targetStart.getTime() + 3 * HOUR_MS),
          ticketPrice: 750,
        },
        {
          eventCode: 'EVT-WRONG-VENUE',
          name: 'National Robotics Conference',
          venue: 'Other Hall',
          category: EVENT_CATEGORIES.CONFERENCE,
          startTime: targetStart,
          endTime: new Date(targetStart.getTime() + 3 * HOUR_MS),
          ticketPrice: 750,
        },
        {
          eventCode: 'EVT-WRONG-PRICE',
          name: 'National Robotics Conference',
          venue: 'Convention Center',
          category: EVENT_CATEGORIES.CONFERENCE,
          startTime: targetStart,
          endTime: new Date(targetStart.getTime() + 3 * HOUR_MS),
          ticketPrice: 2000,
        },
      ]);

      // Act
      const response = await request(app)
        .get('/api/events/search')
        .query({
          name: 'Robotics',
          venue: 'Convention',
          category: EVENT_CATEGORIES.CONFERENCE,
          startDate: new Date(now + 3 * DAY_MS).toISOString(),
          endDate: new Date(now + 5 * DAY_MS).toISOString(),
          minPrice: 500,
          maxPrice: 1000,
        });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-MATCH');
    });

    it('19. Returns HTTP 200 with an empty events array when combined filters match nothing', async () => {
      // Arrange
      await seedEvents([
        {
          eventCode: 'EVT-ONLY',
          name: 'Jazz Gala',
          category: EVENT_CATEGORIES.CONCERT,
          ticketPrice: 400,
        },
      ]);

      // Act
      const response = await request(app).get('/api/events/search').query({
        name: 'Jazz',
        category: EVENT_CATEGORIES.SPORTS,
      });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          events: [],
        },
      });
    });
  });

  describe('Event lifecycle visibility', () => {
    it('20. Includes matching upcoming, live, and sold-out published events', async () => {
      // Arrange
      const now = Date.now();
      await seedEvents([
        {
          eventCode: 'EVT-UPCOMING-MATCH',
          name: 'City Marathon',
          category: EVENT_CATEGORIES.SPORTS,
          startTime: new Date(now + 2 * DAY_MS),
          endTime: new Date(now + 2 * DAY_MS + 3 * HOUR_MS),
          availableSeats: 50,
        },
        {
          eventCode: 'EVT-LIVE-MATCH',
          name: 'City Marathon Live',
          category: EVENT_CATEGORIES.SPORTS,
          startTime: new Date(now - HOUR_MS),
          endTime: new Date(now + 2 * HOUR_MS),
          availableSeats: 10,
        },
        {
          eventCode: 'EVT-SOLDOUT-MATCH',
          name: 'City Marathon VIP',
          category: EVENT_CATEGORIES.SPORTS,
          startTime: new Date(now + 3 * DAY_MS),
          endTime: new Date(now + 3 * DAY_MS + 2 * HOUR_MS),
          totalSeats: 100,
          availableSeats: 0,
        },
      ]);

      // Act
      const response = await request(app)
        .get('/api/events/search')
        .query({ name: 'Marathon', category: EVENT_CATEGORIES.SPORTS });

      // Assert
      expect(response.status).toBe(200);
      const codes = response.body.data.events.map((event) => event.eventCode);
      expect(codes).toHaveLength(3);
      expect(codes).toEqual(
        expect.arrayContaining(['EVT-UPCOMING-MATCH', 'EVT-LIVE-MATCH', 'EVT-SOLDOUT-MATCH'])
      );
    });

    it('21. Excludes completed matching events from public search results', async () => {
      // Arrange
      const now = Date.now();
      await seedEvents([
        {
          eventCode: 'EVT-COMPLETED-MATCH',
          name: 'Past Symphony',
          startTime: new Date(now - 5 * HOUR_MS),
          endTime: new Date(now - HOUR_MS),
        },
      ]);

      // Act
      const response = await request(app).get('/api/events/search').query({ name: 'Symphony' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toEqual([]);
    });

    it('22. Excludes admin-cancelled matching events from public search results', async () => {
      // Arrange
      await seedEvents([
        {
          eventCode: 'EVT-CANCELLED-MATCH',
          name: 'Cancelled Comedy',
          adminStatus: EVENT_ADMIN_STATUS.CANCELLED,
          cancellationReason: 'Artist unavailable',
          cancelledAt: new Date(),
        },
      ]);

      // Act
      const response = await request(app).get('/api/events/search').query({ name: 'Comedy' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toEqual([]);
    });
  });

  describe('Response format and data sanitization', () => {
    it('23. Returns { success, message, data } with public fields and omits internal fields', async () => {
      // Arrange
      const now = Date.now();
      const startTime = new Date(now + 2 * DAY_MS);
      const endTime = new Date(now + 2 * DAY_MS + 2 * HOUR_MS);
      const [inserted] = await seedEvents([
        {
          eventCode: 'EVT-FORMAT-1',
          name: 'Stage Drama',
          description: 'Classic theatre play',
          venue: 'Royal Theatre',
          category: EVENT_CATEGORIES.THEATRE,
          startTime,
          endTime,
          ticketPrice: 600,
          totalSeats: 200,
          availableSeats: 120,
        },
      ]);

      // Act
      const response = await request(app).get('/api/events/search').query({ name: 'Drama' });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          events: [
            expect.objectContaining({
              id: inserted._id.toString(),
              eventCode: 'EVT-FORMAT-1',
              name: 'Stage Drama',
              description: 'Classic theatre play',
              venue: 'Royal Theatre',
              category: EVENT_CATEGORIES.THEATRE,
              startTime: startTime.toISOString(),
              endTime: endTime.toISOString(),
              ticketPrice: 600,
              totalSeats: 200,
              availableSeats: 120,
            }),
          ],
        },
      });

      const [event] = response.body.data.events;
      expect(event._id).toBeUndefined();
      expect(event.__v).toBeUndefined();
      expect(event.cancellationReason).toBeUndefined();
      expect(event.cancelledAt).toBeUndefined();
    });
  });
});
