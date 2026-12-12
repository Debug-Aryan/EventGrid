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
    description: 'Sample description',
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

async function registerAndLoginUser({
  name = 'Admin User',
  email = 'admin@example.com',
  password = 'StrongPassword123',
  role = ROLES.ADMIN,
} = {}) {
  await request(app).post('/api/auth/register').send({ name, email, password });

  if (role !== ROLES.USER) {
    await mongoose.connection
      .collection('users')
      .updateOne({ email: email.trim().toLowerCase() }, { $set: { role } });
  }

  const loginResponse = await request(app).post('/api/auth/login').send({ email, password });
  return loginResponse.body.data.token;
}

describe('GET /api/admin/events', () => {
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

  it('rejects unauthenticated and non-admin requests', async () => {
    const guestRes = await request(app).get('/api/admin/events');
    expect(guestRes.status).toBe(401);

    const userToken = await registerAndLoginUser({
      email: 'user@example.com',
      role: ROLES.USER,
    });
    const userRes = await request(app)
      .get('/api/admin/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userRes.status).toBe(403);
  });

  it('returns active, past/completed, and cancelled events for ADMIN', async () => {
    const adminToken = await registerAndLoginUser();
    const now = Date.now();

    await mongoose.connection.collection('events').insertMany([
      buildEventDocument({
        eventCode: 'EVT-UPCOMING',
        name: 'Upcoming Event',
        startTime: new Date(now + 2 * DAY_MS),
        endTime: new Date(now + 2 * DAY_MS + 2 * HOUR_MS),
      }),
      buildEventDocument({
        eventCode: 'EVT-PAST',
        name: 'Past Event',
        startTime: new Date(now - 5 * DAY_MS),
        endTime: new Date(now - 5 * DAY_MS + 2 * HOUR_MS),
      }),
      buildEventDocument({
        eventCode: 'EVT-CANCELLED',
        name: 'Cancelled Event',
        adminStatus: 'CANCELLED',
        cancellationReason: 'Weather',
        cancelledAt: new Date(now - HOUR_MS),
      }),
    ]);

    const res = await request(app)
      .get('/api/admin/events')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    const codes = res.body.data.events.map((evt) => evt.eventCode);
    expect(codes).toEqual(['EVT-UPCOMING', 'EVT-CANCELLED', 'EVT-PAST']);
  });
});
