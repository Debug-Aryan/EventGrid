import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import * as appModule from '../../app.js';
import { parseCorsOrigin } from '../../config/env.js';
import { EVENT_ADMIN_STATUS, EVENT_CATEGORIES } from '../../constants/events.js';
import { ROLES } from '../../constants/roles.js';
import Event from '../../models/Event.js';
import { shutdownServer, startServer } from '../../server.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_EXAMPLE_PATH = path.resolve(__dirname, '../../../.env.example');
const app = appModule.default;

let mongoServer;
let mongoUri;

function getRateLimitedTestApp(options) {
  if (typeof appModule.createApp === 'function') {
    return appModule.createApp(options);
  }
  return app;
}

async function seedUpcomingEvent() {
  const now = Date.now();
  return Event.create({
    eventCode: `EVT-SEC-${now}`,
    name: 'Security Test Event',
    description: 'Security hardening fixture',
    venue: 'Security Hall',
    category: EVENT_CATEGORIES.CONFERENCE,
    startTime: new Date(now + 48 * 60 * 60 * 1000),
    endTime: new Date(now + 50 * 60 * 60 * 1000),
    ticketPrice: 500,
    totalSeats: 50,
    availableSeats: 50,
    adminStatus: EVENT_ADMIN_STATUS.PUBLISHED,
  });
}

async function registerAndLoginUser({
  name = 'Security User',
  email = 'secuser@example.com',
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

const ENV_MODULE_URL = pathToFileURL(path.resolve(__dirname, '../../config/env.js')).href;
const JWT_MODULE_URL = pathToFileURL(path.resolve(__dirname, '../../utils/jwt.js')).href;

function evaluateIsolatedEnvAndJwt({ overrides = {}, signPayload } = {}) {
  const childEnv = { ...process.env };
  delete childEnv.JWT_EXPIRES_IN;
  delete childEnv.RATE_LIMIT_WINDOW_MS;
  delete childEnv.AUTH_RATE_LIMIT_MAX;
  delete childEnv.WRITE_RATE_LIMIT_MAX;
  Object.assign(childEnv, overrides);

  // Run inside tests/security (no .env file) so dotenv/config does not mask env.js fallbacks.
  const script = `
    import env from ${JSON.stringify(ENV_MODULE_URL)};
    import { signAccessToken, verifyAccessToken } from ${JSON.stringify(JWT_MODULE_URL)};
    const payload = ${JSON.stringify(signPayload || null)};
    let token = null;
    let verifiedSub = null;
    if (payload) {
      token = signAccessToken(payload);
      verifiedSub = verifyAccessToken(token).sub;
    }
    process.stdout.write(JSON.stringify({ env, token, verifiedSub }));
  `;

  const stdout = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: __dirname,
    env: childEnv,
    encoding: 'utf8',
  });

  return JSON.parse(stdout);
}

describe('Backend Security Hardening', () => {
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

  describe('Helmet security headers', () => {
    it('1. Includes standard Helmet security headers and hides X-Powered-By on API responses', async () => {
      // Arrange & Act
      const response = await request(app).get('/api/events');

      // Assert
      expect(response.status).toBe(200);
      expect(response.headers['x-powered-by']).toBeUndefined();
      expect(response.headers['x-content-type-options']).toBe('nosniff');
      expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
      expect(response.headers['cross-origin-opener-policy']).toBe('same-origin');
      expect(response.headers['referrer-policy']).toBeDefined();
    });

    it('2. Applies Helmet security headers consistently on error responses (400, 401, 404)', async () => {
      // Arrange & Act
      const badIdRes = await request(app).get('/api/events/not-a-valid-id');
      const unauthRes = await request(app).get('/api/bookings/me');
      const notFoundRes = await request(app).get('/api/non-existent-endpoint');

      // Assert
      for (const res of [badIdRes, unauthRes, notFoundRes]) {
        expect(res.headers['x-powered-by']).toBeUndefined();
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['x-frame-options']).toBe('SAMEORIGIN');
      }
    });
  });

  describe('Rate limiting', () => {
    it('3. Enforces configurable rate limit on POST /api/auth/login returning HTTP 429 in API error format', async () => {
      // Arrange
      const limitedApp = getRateLimitedTestApp({
        enableRateLimit: true,
        rateLimitWindowMs: 60000,
        authRateLimitMax: 2,
      });

      // Act
      const first = await request(limitedApp)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'WrongPassword123' });
      const second = await request(limitedApp)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'WrongPassword123' });
      const third = await request(limitedApp)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'WrongPassword123' });

      // Assert
      expect(first.status).toBe(401);
      expect(second.status).toBe(401);
      expect(third.status).toBe(429);
      expect(third.body).toEqual(
        expect.objectContaining({
          success: false,
          message: expect.any(String),
        })
      );
    });

    it('4. Enforces configurable rate limit on POST /api/auth/register returning HTTP 429 in API error format', async () => {
      // Arrange
      const limitedApp = getRateLimitedTestApp({
        enableRateLimit: true,
        rateLimitWindowMs: 60000,
        authRateLimitMax: 2,
      });

      // Act
      const first = await request(limitedApp).post('/api/auth/register').send({
        name: 'User 1',
        email: 'rl1@example.com',
        password: 'StrongPassword123',
      });
      const second = await request(limitedApp).post('/api/auth/register').send({
        name: 'User 2',
        email: 'rl2@example.com',
        password: 'StrongPassword123',
      });
      const third = await request(limitedApp).post('/api/auth/register').send({
        name: 'User 3',
        email: 'rl3@example.com',
        password: 'StrongPassword123',
      });

      // Assert
      expect(first.status).toBe(201);
      expect(second.status).toBe(201);
      expect(third.status).toBe(429);
      expect(third.body).toEqual(
        expect.objectContaining({
          success: false,
          message: expect.any(String),
        })
      );
    });

    it('5. Enforces write rate limit on booking endpoint POST /api/events/:id/book returning HTTP 429', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'booker@example.com',
        role: ROLES.USER,
      });
      const event = await seedUpcomingEvent();
      const limitedApp = getRateLimitedTestApp({
        enableRateLimit: true,
        rateLimitWindowMs: 60000,
        authRateLimitMax: 10,
        writeRateLimitMax: 2,
      });
      const bookUrl = `/api/events/${event._id.toString()}/book`;

      // Act
      const first = await request(limitedApp)
        .post(bookUrl)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'rl-book-1')
        .send({ tickets: 1 });
      const second = await request(limitedApp)
        .post(bookUrl)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'rl-book-2')
        .send({ tickets: 1 });
      const third = await request(limitedApp)
        .post(bookUrl)
        .set('Authorization', `Bearer ${token}`)
        .set('Idempotency-Key', 'rl-book-3')
        .send({ tickets: 1 });

      // Assert
      expect(first.status).toBe(201);
      expect(second.status).toBe(201);
      expect(third.status).toBe(429);
      expect(third.body).toEqual(
        expect.objectContaining({
          success: false,
          message: expect.any(String),
        })
      );
    });

    it('6. Exposes configurable rate-limit defaults in env config while keeping default test app isolated', () => {
      // Arrange & Act
      const { env: freshEnv } = evaluateIsolatedEnvAndJwt();

      // Assert
      expect(freshEnv.rateLimitWindowMs).toBe(15 * 60 * 1000);
      expect(freshEnv.authRateLimitMax).toBe(10);
      expect(freshEnv.writeRateLimitMax).toBe(60);
    });
  });

  describe('JWT expiry policy', () => {
    it('7. Defaults JWT_EXPIRES_IN to 1h (3600s) when unset', () => {
      // Arrange & Act
      const { env: freshEnv, token } = evaluateIsolatedEnvAndJwt({
        signPayload: { userId: '507f1f77bcf86cd799439011', role: ROLES.USER },
      });
      const decoded = jwt.decode(token);

      // Assert
      expect(freshEnv.jwtExpiresIn).toBe('1h');
      expect(decoded.exp - decoded.iat).toBe(3600);
    });

    it('8. Respects an explicitly configured JWT_EXPIRES_IN value', () => {
      // Arrange & Act
      const {
        env: freshEnv,
        token,
        verifiedSub,
      } = evaluateIsolatedEnvAndJwt({
        overrides: { JWT_EXPIRES_IN: '2h' },
        signPayload: { userId: '507f1f77bcf86cd799439011', role: ROLES.ADMIN },
      });
      const decoded = jwt.decode(token);

      // Assert
      expect(freshEnv.jwtExpiresIn).toBe('2h');
      expect(decoded.exp - decoded.iat).toBe(7200);
      expect(verifiedSub).toBe('507f1f77bcf86cd799439011');
    });

    it('9. Documents JWT_EXPIRES_IN=1h in .env.example', () => {
      // Arrange & Act
      const envExample = fs.readFileSync(ENV_EXAMPLE_PATH, 'utf8');

      // Assert
      expect(envExample).toMatch(/^JWT_EXPIRES_IN=1h\r?$/m);
    });
  });

  describe('Fail-fast startup configuration', () => {
    it('10. Rejects production startup without listening when MONGODB_URI is missing', async () => {
      // Arrange
      let server;

      // Act & Assert
      try {
        await expect(
          startServer({
            nodeEnv: 'production',
            mongodbUri: '',
            jwtSecret: 'prod-secret-key',
            port: 0,
          }).then((started) => {
            server = started;
            return started;
          })
        ).rejects.toThrow(/MONGODB_URI/i);
      } finally {
        if (server) {
          await new Promise((resolve) => server.close(resolve));
        }
      }
    });

    it('11. Rejects production startup without listening when JWT_SECRET is missing', async () => {
      // Arrange
      let server;

      // Act & Assert
      try {
        await expect(
          startServer({
            nodeEnv: 'production',
            mongodbUri: mongoUri,
            jwtSecret: '',
            port: 0,
          }).then((started) => {
            server = started;
            return started;
          })
        ).rejects.toThrow(/JWT_SECRET/i);
      } finally {
        if (server) {
          await new Promise((resolve) => server.close(resolve));
        }
      }
    });

    it('12. Fails startup on unreachable MongoDB URI while allowing valid production and isolated test startup without optional config', async () => {
      // Arrange
      await mongoose.disconnect();
      let failedServer;
      let prodServer;
      let testServer;

      // Act & Assert
      try {
        await expect(
          startServer({
            nodeEnv: 'production',
            mongodbUri: 'mongodb://127.0.0.1:1/unreachable-db?serverSelectionTimeoutMS=300',
            jwtSecret: 'prod-secret-key',
            port: 0,
          }).then((started) => {
            failedServer = started;
            return started;
          })
        ).rejects.toThrow();

        prodServer = await startServer({
          nodeEnv: 'production',
          mongodbUri: mongoUri,
          jwtSecret: 'prod-secret-key',
          port: 0,
        });
        expect(prodServer.listening).toBe(true);
        await new Promise((resolve) => prodServer.close(resolve));
        prodServer = null;
        await mongoose.disconnect();

        testServer = await startServer({
          mongodbUri: mongoUri,
          port: 0,
        });
        expect(testServer.listening).toBe(true);
      } finally {
        if (failedServer) await new Promise((resolve) => failedServer.close(resolve));
        if (prodServer) await new Promise((resolve) => prodServer.close(resolve));
        if (testServer) await new Promise((resolve) => testServer.close(resolve));
      }
    }, 30000);
  });

  describe('Health-check readiness', () => {
    it('13. GET /api/health reports application liveness in standard API envelope even when database is disconnected', async () => {
      // Arrange
      await mongoose.disconnect();

      try {
        // Act
        const response = await request(app).get('/api/health');

        // Assert
        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          success: true,
          message: expect.any(String),
          data: expect.objectContaining({
            status: 'ok',
          }),
        });
      } finally {
        await mongoose.connect(mongoUri);
      }
    });

    it('14. GET /api/health/ready distinguishes healthy database (200) from unavailable database (503)', async () => {
      // Arrange & Act — connected database
      const readyRes = await request(app).get('/api/health/ready');

      // Assert — ready
      expect(readyRes.status).toBe(200);
      expect(readyRes.body).toEqual({
        success: true,
        message: expect.any(String),
        data: expect.objectContaining({
          status: 'ready',
          database: 'connected',
        }),
      });

      // Act — disconnected database
      await mongoose.disconnect();
      let notReadyRes;
      try {
        notReadyRes = await request(app).get('/api/health/ready');
      } finally {
        await mongoose.connect(mongoUri);
      }

      // Assert — not ready
      expect(notReadyRes.status).toBe(503);
      expect(notReadyRes.body).toEqual({
        success: false,
        message: expect.any(String),
        data: expect.objectContaining({
          status: 'not_ready',
          database: 'disconnected',
        }),
      });
    });
  });

  describe('Reverse-proxy & deployment readiness', () => {
    it('15. Trusts first proxy hop so rate limiter tracks X-Forwarded-For client IPs independently', async () => {
      // Arrange
      const limitedApp = getRateLimitedTestApp({
        enableRateLimit: true,
        rateLimitWindowMs: 60000,
        authRateLimitMax: 1,
        writeRateLimitMax: 60,
      });

      // Act
      const clientAFirst = await request(limitedApp)
        .post('/api/auth/login')
        .set('X-Forwarded-For', '203.0.113.10')
        .send({});
      const clientASecond = await request(limitedApp)
        .post('/api/auth/login')
        .set('X-Forwarded-For', '203.0.113.10')
        .send({});
      const clientBFirst = await request(limitedApp)
        .post('/api/auth/login')
        .set('X-Forwarded-For', '203.0.113.20')
        .send({});

      // Assert
      expect(limitedApp.get('trust proxy')).toBe(1);
      expect(clientAFirst.status).toBe(400);
      expect(clientASecond.status).toBe(429);
      expect(clientBFirst.status).toBe(400);
    });

    it('16. Normalizes trailing slashes and comma-separated origins in CORS_ORIGIN', async () => {
      // Arrange
      const multiOriginApp = getRateLimitedTestApp({
        enableRateLimit: false,
        corsOrigin: parseCorsOrigin('https://eventgrid.vercel.app/, http://localhost:5173/ '),
      });

      // Act
      const allowedProd = await request(multiOriginApp)
        .get('/api/health')
        .set('Origin', 'https://eventgrid.vercel.app');
      const allowedLocal = await request(multiOriginApp)
        .get('/api/health')
        .set('Origin', 'http://localhost:5173');
      const disallowed = await request(multiOriginApp)
        .get('/api/health')
        .set('Origin', 'https://evil.example.com');

      // Assert
      expect(parseCorsOrigin(undefined)).toBe('http://localhost:5173');
      expect(parseCorsOrigin('https://eventgrid.vercel.app/')).toBe('https://eventgrid.vercel.app');
      expect(allowedProd.headers['access-control-allow-origin']).toBe(
        'https://eventgrid.vercel.app'
      );
      expect(allowedLocal.headers['access-control-allow-origin']).toBe('http://localhost:5173');
      expect(disallowed.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('17. Gracefully closes the HTTP server and disconnects Mongoose via shutdownServer', async () => {
      // Arrange
      await mongoose.disconnect();
      const server = await startServer({
        nodeEnv: 'production',
        mongodbUri: mongoUri,
        jwtSecret: 'prod-secret-key',
        port: 0,
      });

      try {
        // Act
        await shutdownServer(server);

        // Assert
        expect(server.listening).toBe(false);
        expect(mongoose.connection.readyState).toBe(0);
      } finally {
        if (server.listening) {
          await new Promise((resolve) => server.close(resolve));
        }
        if (mongoose.connection.readyState === 0) {
          await mongoose.connect(mongoUri);
        }
      }
    });
  });
});
