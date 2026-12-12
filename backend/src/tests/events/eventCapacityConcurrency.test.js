import fs from 'node:fs';
import { jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import app from '../../app.js';
import { EVENT_ADMIN_STATUS, EVENT_CATEGORIES } from '../../constants/events.js';
import { ROLES } from '../../constants/roles.js';
import Booking from '../../models/Booking.js';
import Event from '../../models/Event.js';
import bookingRepository from '../../repositories/bookingRepository.js';
import eventRepository from '../../repositories/eventRepository.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

let mongoServer;
let mongoUri;
let sequence = 0;

function createDeferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function buildEventPayload(overrides = {}) {
  const now = Date.now();
  sequence += 1;

  return {
    eventCode: `EVT-RACE-${sequence}`,
    name: `Concurrency Event ${sequence}`,
    description: 'Concurrency test fixture',
    venue: 'Concurrency Arena',
    category: EVENT_CATEGORIES.CONFERENCE,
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

async function assertEventInventoryInvariants(eventId) {
  const persistedEvent = await Event.findById(eventId).lean();
  const confirmedBookedSeats = await bookingRepository.countConfirmedTicketsByEventId(eventId);

  expect(persistedEvent).not.toBeNull();
  expect(persistedEvent.availableSeats).toBeGreaterThanOrEqual(0);
  expect(persistedEvent.availableSeats).toBeLessThanOrEqual(persistedEvent.totalSeats);
  expect(confirmedBookedSeats).toBeLessThanOrEqual(persistedEvent.totalSeats);
  expect(persistedEvent.availableSeats + confirmedBookedSeats).toBe(persistedEvent.totalSeats);

  return { persistedEvent, confirmedBookedSeats };
}

describe('Event Capacity Concurrency & Inventory Invariants', () => {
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

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Three-way ABA concurrency regression', () => {
    it('1. Rejects capacity reduction below confirmed bookings across interleaved cancel + rebook + update', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin.aba@example.com',
        role: ROLES.ADMIN,
      });
      const { token: user1Token, user: user1 } = await registerAndLoginUser({
        email: 'user1.aba@example.com',
        role: ROLES.USER,
      });
      const { user: user2 } = await registerAndLoginUser({
        email: 'user2.aba@example.com',
        role: ROLES.USER,
      });
      const { token: user3Token } = await registerAndLoginUser({
        email: 'user3.aba@example.com',
        role: ROLES.USER,
      });

      const event = await seedEvent({
        ticketPrice: 500,
        totalSeats: 100,
        availableSeats: 90,
      });
      const eventId = event._id.toString();

      const booking1 = await Booking.create({
        userId: user1.id,
        eventId: event._id,
        ticketCount: 5,
        unitPrice: 500,
        totalPrice: 2500,
        status: 'CONFIRMED',
      });
      const booking2 = await Booking.create({
        userId: user2.id,
        eventId: event._id,
        ticketCount: 5,
        unitPrice: 500,
        totalPrice: 2500,
        status: 'CONFIRMED',
      });

      const snapshotReadReady = createDeferred();
      const allowAfterSnapshotRead = createDeferred();
      const calculationOrWriteReady = createDeferred();
      const allowConditionalWrite = createDeferred();

      const originalFindById = eventRepository.findPublicEventById.bind(eventRepository);
      const originalCountConfirmed =
        bookingRepository.countConfirmedTicketsByEventId.bind(bookingRepository);
      const originalUpdateByFilter = eventRepository.updateByFilter.bind(eventRepository);

      let countBarrierFired = false;

      // Step 1 barrier: pause right after updateEvent reads original event snapshot (100, 90)
      jest
        .spyOn(eventRepository, 'findPublicEventById')
        .mockImplementationOnce(async (id, session = null) => {
          const snapshot = await originalFindById(id, session);
          snapshotReadReady.resolve();
          await allowAfterSnapshotRead.promise;
          return snapshot;
        });

      // Step 3 barrier: pause right after confirmed-booking calculation (if executed)
      jest
        .spyOn(bookingRepository, 'countConfirmedTicketsByEventId')
        .mockImplementationOnce(async (id) => {
          const confirmedCount = await originalCountConfirmed(id);
          countBarrierFired = true;
          calculationOrWriteReady.resolve();
          await allowConditionalWrite.promise;
          return confirmedCount;
        });

      // Fallback Step 5 barrier if an implementation skips countConfirmedTicketsByEventId
      jest
        .spyOn(eventRepository, 'updateByFilter')
        .mockImplementationOnce(async (filter, updateData, session = null) => {
          if (!countBarrierFired) {
            calculationOrWriteReady.resolve();
            await allowConditionalWrite.promise;
          }
          return originalUpdateByFilter(filter, updateData, session);
        });

      // Act
      let updateSettled = false;
      const updatePromise = request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 8 })
        .then((res) => {
          updateSettled = true;
          return res;
        });

      try {
        // 1. Wait until capacity update has read the original event snapshot (100, 90)
        await snapshotReadReady.promise;

        // 2. Cancel one existing booking of 5 tickets (availableSeats: 90 -> 95, confirmed: 10 -> 5)
        const cancelResponse = await request(app)
          .post(`/api/bookings/${booking1._id.toString()}/cancel`)
          .set('Authorization', `Bearer ${user1Token}`);
        expect(cancelResponse.status).toBe(200);

        // 3. Allow capacity update to proceed to its confirmed-booking calculation
        allowAfterSnapshotRead.resolve();
        await Promise.race([calculationOrWriteReady.promise, updatePromise]);

        // 4. Create a new booking of 5 tickets before conditional write (availableSeats: 95 -> 90, confirmed: 5 -> 10)
        const bookResponse = await request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${user3Token}`)
          .set('Idempotency-Key', 'aba-rebook-key-1')
          .send({ tickets: 5 });
        expect(bookResponse.status).toBe(201);

        // 5. Allow conditional write to complete (if update is still waiting)
        if (!updateSettled) {
          allowConditionalWrite.resolve();
        }
      } finally {
        allowAfterSnapshotRead.resolve();
        allowConditionalWrite.resolve();
      }
      const updateResponse = await updatePromise;

      // Assert
      expect(updateResponse.status).toBe(409);
      expect(updateResponse.body.success).toBe(false);

      const { persistedEvent, confirmedBookedSeats } = await assertEventInventoryInvariants(
        event._id
      );
      expect(persistedEvent.totalSeats).toBe(100);
      expect(persistedEvent.availableSeats).toBe(90);
      expect(confirmedBookedSeats).toBe(10);

      // Historical booking price snapshots remain unchanged
      const persistedBooking2 = await Booking.findById(booking2._id).lean();
      expect(persistedBooking2.unitPrice).toBe(500);
      expect(persistedBooking2.totalPrice).toBe(2500);
    });

    it('2. Does not lose a concurrent booking from capacity calculation during seat reduction', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin.lost@example.com',
        role: ROLES.ADMIN,
      });
      const { token: userToken } = await registerAndLoginUser({
        email: 'user.lost@example.com',
        role: ROLES.USER,
      });

      const event = await seedEvent({
        ticketPrice: 400,
        totalSeats: 20,
        availableSeats: 20,
      });
      const eventId = event._id.toString();

      const snapshotReadReady = createDeferred();
      const allowProceed = createDeferred();
      const originalFindById = eventRepository.findPublicEventById.bind(eventRepository);

      jest
        .spyOn(eventRepository, 'findPublicEventById')
        .mockImplementationOnce(async (id, session = null) => {
          const snapshot = await originalFindById(id, session);
          snapshotReadReady.resolve();
          await allowProceed.promise;
          return snapshot;
        });

      // Act
      const updatePromise = request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 12 })
        .then((res) => res);

      let bookResponse;
      try {
        await snapshotReadReady.promise;

        bookResponse = await request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .set('Idempotency-Key', 'concurrent-book-during-update')
          .send({ tickets: 5 });
      } finally {
        allowProceed.resolve();
      }
      const updateResponse = await updatePromise;

      // Assert
      expect(bookResponse.status).toBe(201);
      expect([200, 409]).toContain(updateResponse.status);

      const { persistedEvent, confirmedBookedSeats } = await assertEventInventoryInvariants(
        event._id
      );
      expect(confirmedBookedSeats).toBe(5);
      if (updateResponse.status === 200) {
        expect(persistedEvent.totalSeats).toBe(12);
        expect(persistedEvent.availableSeats).toBe(7);
      } else {
        expect(persistedEvent.totalSeats).toBe(20);
        expect(persistedEvent.availableSeats).toBe(15);
      }
    });
  });

  describe('Normal concurrency behaviour', () => {
    it('3. Preserves inventory invariants under concurrent bookings and capacity/price updates', async () => {
      // Arrange
      const { token: adminToken } = await registerAndLoginUser({
        email: 'admin.mix@example.com',
        role: ROLES.ADMIN,
      });
      const userTokens = await Promise.all(
        Array.from({ length: 6 }, (_, index) =>
          registerAndLoginUser({
            email: `buyer.mix.${index}@example.com`,
            role: ROLES.USER,
          }).then((res) => res.token)
        )
      );

      const event = await seedEvent({
        ticketPrice: 300,
        totalSeats: 30,
        availableSeats: 30,
      });
      const eventId = event._id.toString();

      // Act
      const operations = [
        ...userTokens.map((token, index) =>
          request(app)
            .post(`/api/events/${eventId}/book`)
            .set('Authorization', `Bearer ${token}`)
            .set('Idempotency-Key', `mix-book-${index}`)
            .send({ tickets: 3 })
        ),
        request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ totalSeats: 25, ticketPrice: 450 }),
      ];

      const responses = await Promise.all(operations);

      // Assert
      const bookingResponses = responses.slice(0, userTokens.length);
      const updateResponse = responses[responses.length - 1];

      for (const bookingRes of bookingResponses) {
        expect([201, 409]).toContain(bookingRes.status);
        if (bookingRes.status === 201) {
          const { unitPrice, totalPrice, ticketCount } = bookingRes.body.data.booking;
          expect([300, 450]).toContain(unitPrice);
          expect(totalPrice).toBe(unitPrice * ticketCount);
        }
      }
      expect([200, 409]).toContain(updateResponse.status);

      await assertEventInventoryInvariants(event._id);
    });

    it('4. Rejects conflicting concurrent admin capacity updates without corrupting seats', async () => {
      // Arrange
      const { token: admin1Token } = await registerAndLoginUser({
        email: 'admin1.race@example.com',
        role: ROLES.ADMIN,
      });
      const { token: admin2Token } = await registerAndLoginUser({
        email: 'admin2.race@example.com',
        role: ROLES.ADMIN,
      });
      const event = await seedEvent({
        totalSeats: 50,
        availableSeats: 50,
      });
      const eventId = event._id.toString();

      // Act
      const [res1, res2] = await Promise.all([
        request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${admin1Token}`)
          .send({ totalSeats: 80 }),
        request(app)
          .put(`/api/events/${eventId}`)
          .set('Authorization', `Bearer ${admin2Token}`)
          .send({ totalSeats: 120 }),
      ]);

      // Assert
      const statuses = [res1.status, res2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([200, 409]);

      const { persistedEvent, confirmedBookedSeats } = await assertEventInventoryInvariants(
        event._id
      );
      expect(confirmedBookedSeats).toBe(0);
      expect([80, 120]).toContain(persistedEvent.totalSeats);
    });

    it('5. Maintains exact inventory balance across concurrent booking and booking cancellation', async () => {
      // Arrange
      const { token: user1Token } = await registerAndLoginUser({
        email: 'cancel.race.1@example.com',
        role: ROLES.USER,
      });
      const { token: user2Token } = await registerAndLoginUser({
        email: 'cancel.race.2@example.com',
        role: ROLES.USER,
      });

      const event = await seedEvent({
        ticketPrice: 500,
        totalSeats: 10,
        availableSeats: 10,
      });
      const eventId = event._id.toString();

      const initialBook = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${user1Token}`)
        .set('Idempotency-Key', 'cancel-race-init')
        .send({ tickets: 4 });
      expect(initialBook.status).toBe(201);
      const bookingId = initialBook.body.data.booking.id;

      // Act
      const [cancelRes, secondBookRes] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${user1Token}`),
        request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${user2Token}`)
          .set('Idempotency-Key', 'cancel-race-second')
          .send({ tickets: 6 }),
      ]);

      // Assert
      expect(cancelRes.status).toBe(200);
      expect(secondBookRes.status).toBe(201);

      const { persistedEvent, confirmedBookedSeats } = await assertEventInventoryInvariants(
        event._id
      );
      expect(persistedEvent.totalSeats).toBe(10);
      expect(confirmedBookedSeats).toBe(6);
      expect(persistedEvent.availableSeats).toBe(4);
    });
  });
});
