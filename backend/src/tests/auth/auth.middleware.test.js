import fs from 'node:fs';
import express from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import env from '../../config/env.js';
import { errorHandler } from '../../middleware/errorHandler.js';
import { authenticate } from '../../middleware/authenticate.js';
import authRoutes from '../../routes/authRoutes.js';
import { sendSuccess } from '../../utils/apiResponse.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';

let mongoServer;
let testApp;

function createProtectedTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);

  app.get('/api/test-protected', authenticate, (req, res) => {
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Access granted',
      data: {
        user: req.user,
      },
    });
  });

  app.use((_req, res) => {
    res.status(404).json({ message: 'Route not found' });
  });
  app.use(errorHandler);

  return app;
}

async function registerAndLoginUser({
  name = 'Alice Johnson',
  email = 'alice@example.com',
  password = 'StrongPassword123',
  role = 'USER',
} = {}) {
  await request(testApp).post('/api/auth/register').send({
    name,
    email,
    password,
  });

  if (role !== 'USER') {
    await mongoose.connection
      .collection('users')
      .updateOne({ email: email.trim().toLowerCase() }, { $set: { role } });
  }

  const loginResponse = await request(testApp).post('/api/auth/login').send({
    email,
    password,
  });

  return {
    token: loginResponse.body.data.token,
    user: loginResponse.body.data.user,
  };
}

describe('JWT Authentication Middleware (authenticate)', () => {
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

    if (mongoose.models.User) {
      await mongoose.models.User.init();
    }

    testApp = createProtectedTestApp();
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

  describe('Successful authentication', () => {
    it('1. Authenticates an existing active USER with a valid Bearer token and attaches current user to req.user', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        role: 'USER',
      });

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: 'Access granted',
        data: {
          user: expect.objectContaining({
            id: user.id,
            email: 'alice@example.com',
            role: 'USER',
          }),
        },
      });
      expect(response.body.data.user.password).toBeUndefined();
      expect(response.body.data.user.passwordHash).toBeUndefined();
    });

    it('2. Authenticates an existing active ADMIN with a valid Bearer token', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        name: 'Admin User',
        email: 'admin@example.com',
        role: 'ADMIN',
      });

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user).toEqual(
        expect.objectContaining({
          id: user.id,
          email: 'admin@example.com',
          role: 'ADMIN',
        })
      );
    });
  });

  describe('Missing or malformed token', () => {
    it('3. Returns HTTP 401 when Authorization header is missing', async () => {
      // Arrange & Act
      const response = await request(testApp).get('/api/test-protected');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Access token is required',
      });
    });

    it('4. Returns HTTP 401 when Bearer token is empty', async () => {
      // Arrange & Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', 'Bearer   ');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Access token is required',
      });
    });

    it('5. Returns HTTP 401 when authorization scheme is incorrect', async () => {
      // Arrange
      const { token } = await registerAndLoginUser();

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Token ${token}`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(['Access token is required', 'Invalid or expired token']).toContain(
        response.body.message
      );
    });

    it('6. Returns HTTP 401 when JWT is malformed', async () => {
      // Arrange & Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', 'Bearer not.a.valid.jwt');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid or expired token',
      });
    });
  });

  describe('Invalid or expired token', () => {
    it('7. Returns HTTP 401 when token is signed with an incorrect secret', async () => {
      // Arrange
      const { user } = await registerAndLoginUser();
      const wrongSecretToken = jwt.sign({ sub: user.id, role: user.role }, 'wrong-secret-key', {
        expiresIn: '1h',
      });

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${wrongSecretToken}`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid or expired token',
      });
    });

    it('8. Returns HTTP 401 when JWT is expired', async () => {
      // Arrange
      const { user } = await registerAndLoginUser();
      const expiredToken = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
        expiresIn: '-10s',
      });

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${expiredToken}`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid or expired token',
      });
    });

    it('9. Returns HTTP 401 when token payload is missing required user identity', async () => {
      // Arrange
      const missingSubToken = jwt.sign({ role: 'USER' }, env.jwtSecret, {
        expiresIn: '1h',
      });

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${missingSubToken}`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid or expired token',
      });
    });

    it('10. Returns HTTP 401 when token payload has an invalid user identity format', async () => {
      // Arrange
      const invalidIdToken = jwt.sign(
        { sub: 'not-a-valid-object-id', role: 'USER' },
        env.jwtSecret,
        {
          expiresIn: '1h',
        }
      );

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${invalidIdToken}`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid or expired token',
      });
    });
  });

  describe('Account validation and error response security', () => {
    it('11. Returns HTTP 401 when valid token belongs to a user deleted from database', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser();
      await mongoose.connection
        .collection('users')
        .deleteOne({ _id: new mongoose.Types.ObjectId(user.id) });

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid or expired token');
    });

    it('12. Returns HTTP 401 when valid token belongs to an inactive user', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser();
      await mongoose.connection
        .collection('users')
        .updateOne({ _id: new mongoose.Types.ObjectId(user.id) }, { $set: { isActive: false } });

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toBe('Invalid or expired token');
    });

    it('13. Attaches current database role when user role changes after token issuance', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({ role: 'USER' });
      await mongoose.connection
        .collection('users')
        .updateOne({ _id: new mongoose.Types.ObjectId(user.id) }, { $set: { role: 'ADMIN' } });

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.user.role).toBe('ADMIN');
    });

    it('14. Does not expose JWT secrets, token internals, stack traces, or sensitive user information in error responses', async () => {
      // Arrange
      const { user } = await registerAndLoginUser();
      const expiredToken = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
        expiresIn: '-10s',
      });

      // Act
      const response = await request(testApp)
        .get('/api/test-protected')
        .set('Authorization', `Bearer ${expiredToken}`);

      // Assert
      expect(response.status).toBe(401);
      const serialized = JSON.stringify(response.body);
      expect(serialized).not.toContain(env.jwtSecret);
      expect(serialized).not.toContain('TokenExpiredError');
      expect(serialized).not.toContain('JsonWebTokenError');
      expect(serialized).not.toContain('passwordHash');
      expect(response.body.stack).toBeUndefined();
    });
  });
});
