import fs from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';
import { ROLES } from '../../constants/roles.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

let mongoServer;

function buildEventDocument(overrides = {}) {
  const now = Date.now();

  return {
    eventCode: `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    name: 'Sample Event',
    description: 'Sample event description',
    venue: 'Main Arena',
    category: 'CONCERT',
    startTime: new Date(now + 24 * HOUR_MS),
    endTime: new Date(now + 26 * HOUR_MS),
    ticketPrice: 500,
    totalSeats: 100,
    availableSeats: 100,
    adminStatus: 'PUBLISHED',
    cancellationReason: null,
    cancelledAt: null,
    createdAt: new Date(now),
    updatedAt: new Date(now),
    ...overrides,
  };
}

async function seedEvents(events) {
  if (events.length === 0) {
    return [];
  }

  const result = await mongoose.connection.collection('events').insertMany(events);
  return events.map((event, index) => ({
    ...event,
    _id: result.insertedIds[index],
  }));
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

describe('GET /api/events', () => {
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
  }, 30000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }, 30000);

  beforeEach(async () => {
    const collections = mongoose.connection.collections;
    for (const collection of Object.values(collections)) {
      await collection.deleteMany({});
    }
  });

  describe('Public access', () => {
    it('1. Allows a guest to retrieve events without an Authorization header', async () => {
      // Arrange
      await seedEvents([buildEventDocument({ eventCode: 'EVT-GUEST-1', name: 'Public Concert' })]);

      // Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
    });

    it('2. Allows an authenticated USER to retrieve events', async () => {
      // Arrange
      const token = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });
      await seedEvents([buildEventDocument({ eventCode: 'EVT-USER-1', name: 'Tech Summit' })]);

      // Act
      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
    });

    it('3. Allows an authenticated ADMIN to retrieve events', async () => {
      // Arrange
      const token = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });
      await seedEvents([buildEventDocument({ eventCode: 'EVT-ADMIN-1', name: 'Finals Match' })]);

      // Act
      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
    });

    it('4. Does not require valid authentication when an invalid Authorization header is sent', async () => {
      // Arrange
      await seedEvents([buildEventDocument({ eventCode: 'EVT-PUB-1', name: 'Open Theatre' })]);

      // Act
      const response = await request(app)
        .get('/api/events')
        .set('Authorization', 'Bearer invalid.jwt.token');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.events).toHaveLength(1);
    });
  });

  describe('Event visibility and lifecycle', () => {
    it('5. Includes upcoming published events', async () => {
      // Arrange
      const now = Date.now();
      await seedEvents([
        buildEventDocument({
          eventCode: 'EVT-UPCOMING',
          name: 'Upcoming Symphony',
          startTime: new Date(now + 2 * DAY_MS),
          endTime: new Date(now + 2 * DAY_MS + 3 * HOUR_MS),
          adminStatus: 'PUBLISHED',
        }),
      ]);

      // Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-UPCOMING');
    });

    it('6. Includes currently live published events', async () => {
      // Arrange
      const now = Date.now();
      await seedEvents([
        buildEventDocument({
          eventCode: 'EVT-LIVE',
          name: 'Live Conference',
          category: 'CONFERENCE',
          startTime: new Date(now - HOUR_MS),
          endTime: new Date(now + 2 * HOUR_MS),
          adminStatus: 'PUBLISHED',
        }),
      ]);

      // Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-LIVE');
    });

    it('7. Excludes completed events from the default listing', async () => {
      // Arrange
      const now = Date.now();
      await seedEvents([
        buildEventDocument({
          eventCode: 'EVT-COMPLETED',
          name: 'Ended Match',
          startTime: new Date(now - 5 * HOUR_MS),
          endTime: new Date(now - HOUR_MS),
          adminStatus: 'PUBLISHED',
        }),
        buildEventDocument({
          eventCode: 'EVT-ACTIVE',
          name: 'Future Match',
          startTime: new Date(now + DAY_MS),
          endTime: new Date(now + DAY_MS + 2 * HOUR_MS),
          adminStatus: 'PUBLISHED',
        }),
      ]);

      // Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-ACTIVE');
    });

    it('8. Excludes admin-cancelled events from the default listing', async () => {
      // Arrange
      const now = Date.now();
      await seedEvents([
        buildEventDocument({
          eventCode: 'EVT-CANCELLED',
          name: 'Cancelled Show',
          startTime: new Date(now + 3 * DAY_MS),
          endTime: new Date(now + 3 * DAY_MS + 2 * HOUR_MS),
          adminStatus: 'CANCELLED',
          cancellationReason: 'Venue maintenance',
          cancelledAt: new Date(now - HOUR_MS),
        }),
        buildEventDocument({
          eventCode: 'EVT-PUBLISHED',
          name: 'Published Show',
          startTime: new Date(now + 4 * DAY_MS),
          endTime: new Date(now + 4 * DAY_MS + 2 * HOUR_MS),
          adminStatus: 'PUBLISHED',
        }),
      ]);

      // Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0].eventCode).toBe('EVT-PUBLISHED');
    });

    it('9. Keeps sold-out published events visible with zero available seats', async () => {
      // Arrange
      const now = Date.now();
      await seedEvents([
        buildEventDocument({
          eventCode: 'EVT-SOLDOUT',
          name: 'Sold Out Play',
          category: 'THEATRE',
          startTime: new Date(now + DAY_MS),
          endTime: new Date(now + DAY_MS + 2 * HOUR_MS),
          totalSeats: 150,
          availableSeats: 0,
          adminStatus: 'PUBLISHED',
        }),
      ]);

      // Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toHaveLength(1);
      expect(response.body.data.events[0]).toEqual(
        expect.objectContaining({
          eventCode: 'EVT-SOLDOUT',
          totalSeats: 150,
          availableSeats: 0,
        })
      );
    });

    it('10. Excludes historical events from the default listing', async () => {
      // Arrange
      const now = Date.now();
      await seedEvents([
        buildEventDocument({
          eventCode: 'EVT-HISTORICAL',
          name: 'Last Month Concert',
          startTime: new Date(now - 30 * DAY_MS),
          endTime: new Date(now - 30 * DAY_MS + 3 * HOUR_MS),
          adminStatus: 'PUBLISHED',
        }),
      ]);

      // Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.events).toEqual([]);
    });
  });

  describe('Event data and response format', () => {
    it('11. Returns { success, message, data } with consistent public event fields', async () => {
      // Arrange
      const now = Date.now();
      const startTime = new Date(now + 2 * DAY_MS);
      const endTime = new Date(now + 2 * DAY_MS + 3 * HOUR_MS);
      const [inserted] = await seedEvents([
        buildEventDocument({
          eventCode: 'EVT-DATA-1',
          name: 'Championship Finals',
          description: 'National stadium finals',
          venue: 'Olympic Stadium',
          category: 'SPORTS',
          startTime,
          endTime,
          ticketPrice: 1250,
          totalSeats: 500,
          availableSeats: 320,
          adminStatus: 'PUBLISHED',
        }),
      ]);

      // Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          events: [
            expect.objectContaining({
              id: inserted._id.toString(),
              eventCode: 'EVT-DATA-1',
              name: 'Championship Finals',
              description: 'National stadium finals',
              venue: 'Olympic Stadium',
              category: 'SPORTS',
              startTime: startTime.toISOString(),
              endTime: endTime.toISOString(),
              ticketPrice: 1250,
              totalSeats: 500,
              availableSeats: 320,
            }),
          ],
        },
      });
    });

    it('12. Does not expose internal database or cancellation fields on public event items', async () => {
      // Arrange
      await seedEvents([buildEventDocument({ eventCode: 'EVT-CLEAN-1' })]);

      // Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      const [event] = response.body.data.events;
      expect(event._id).toBeUndefined();
      expect(event.__v).toBeUndefined();
      expect(event.cancellationReason).toBeUndefined();
      expect(event.cancelledAt).toBeUndefined();
    });
  });

  describe('Empty listing', () => {
    it('13. Returns HTTP 200 with an empty events array when no eligible events exist', async () => {
      // Arrange & Act
      const response = await request(app).get('/api/events');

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
});
