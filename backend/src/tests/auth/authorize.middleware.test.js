import fs from 'node:fs';
import express from 'express';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { ROLES } from '../../constants/roles.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { errorHandler } from '../../middleware/errorHandler.js';
import authRoutes from '../../routes/authRoutes.js';
import { sendSuccess } from '../../utils/apiResponse.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';

let mongoServer;
let testApp;

function createProtectedHandler(label) {
  return (req, res) => {
    return sendSuccess(res, {
      statusCode: 200,
      message: `${label} access granted`,
      data: {
        user: req.user,
      },
    });
  };
}

function createRbacTestApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);

  app.get(
    '/api/test/user-only',
    authenticate,
    authorize(ROLES.USER),
    createProtectedHandler('User')
  );
  app.get(
    '/api/test/admin-only',
    authenticate,
    authorize(ROLES.ADMIN),
    createProtectedHandler('Admin')
  );
  app.get(
    '/api/test/shared',
    authenticate,
    authorize(ROLES.USER, ROLES.ADMIN),
    createProtectedHandler('Shared')
  );
  app.get('/api/test/missing-auth', authorize(ROLES.USER), createProtectedHandler('Missing auth'));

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
  role = ROLES.USER,
} = {}) {
  await request(testApp).post('/api/auth/register').send({
    name,
    email,
    password,
  });

  if (role !== ROLES.USER) {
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

describe('Role-Based Authorization Middleware (authorize)', () => {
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

    testApp = createRbacTestApp();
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

  describe('Successful authorization', () => {
    it('1. Allows an authenticated USER to access a USER-only route', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });

      // Act
      const response = await request(testApp)
        .get('/api/test/user-only')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: 'User access granted',
        data: {
          user: expect.objectContaining({
            id: user.id,
            role: ROLES.USER,
          }),
        },
      });
    });

    it('2. Allows an authenticated ADMIN to access an ADMIN-only route', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        name: 'Admin User',
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(testApp)
        .get('/api/test/admin-only')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: 'Admin access granted',
        data: {
          user: expect.objectContaining({
            id: user.id,
            role: ROLES.ADMIN,
          }),
        },
      });
    });

    it('3. Allows authenticated USER and ADMIN when route permits multiple roles', async () => {
      // Arrange
      const regularUser = await registerAndLoginUser({
        email: 'member@example.com',
        role: ROLES.USER,
      });
      const adminUser = await registerAndLoginUser({
        email: 'boss@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const userResponse = await request(testApp)
        .get('/api/test/shared')
        .set('Authorization', `Bearer ${regularUser.token}`);
      const adminResponse = await request(testApp)
        .get('/api/test/shared')
        .set('Authorization', `Bearer ${adminUser.token}`);

      // Assert
      expect(userResponse.status).toBe(200);
      expect(userResponse.body.data.user.role).toBe(ROLES.USER);
      expect(adminResponse.status).toBe(200);
      expect(adminResponse.body.data.user.role).toBe(ROLES.ADMIN);
    });

    it('4. Uses current database role attached by authenticate rather than stale JWT role claim', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'promoted@example.com',
        role: ROLES.USER,
      });
      await mongoose.connection
        .collection('users')
        .updateOne({ _id: new mongoose.Types.ObjectId(user.id) }, { $set: { role: ROLES.ADMIN } });

      // Act
      const response = await request(testApp)
        .get('/api/test/admin-only')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.user.role).toBe(ROLES.ADMIN);
    });
  });

  describe('Insufficient permissions', () => {
    it('5. Returns HTTP 403 when an authenticated USER accesses an ADMIN-only route', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'user@example.com',
        role: ROLES.USER,
      });

      // Act
      const response = await request(testApp)
        .get('/api/test/admin-only')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
      expect(response.body.data).toBeUndefined();
      expect(response.body.stack).toBeUndefined();
    });

    it('6. Returns HTTP 403 when an authenticated ADMIN accesses a USER-only route', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      // Act
      const response = await request(testApp)
        .get('/api/test/user-only')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
      expect(response.body.data).toBeUndefined();
      expect(response.body.stack).toBeUndefined();
    });

    it('7. Returns HTTP 403 when a previously ADMIN user is demoted to USER in MongoDB', async () => {
      // Arrange
      const { token, user } = await registerAndLoginUser({
        email: 'demoted@example.com',
        role: ROLES.ADMIN,
      });
      await mongoose.connection
        .collection('users')
        .updateOne({ _id: new mongoose.Types.ObjectId(user.id) }, { $set: { role: ROLES.USER } });

      // Act
      const response = await request(testApp)
        .get('/api/test/admin-only')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.stack).toBeUndefined();
    });
  });

  describe('Authentication boundary', () => {
    it('8. Rejects unauthenticated request with HTTP 401 before authorization runs', async () => {
      // Arrange & Act
      const response = await request(testApp).get('/api/test/admin-only');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Access token is required',
      });
    });

    it('9. Rejects invalid token with HTTP 401 before authorization runs', async () => {
      // Arrange & Act
      const response = await request(testApp)
        .get('/api/test/admin-only')
        .set('Authorization', 'Bearer invalid.jwt.token');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid or expired token',
      });
    });

    it('10. Rejects request when req.user is missing even if authorize is mounted directly', async () => {
      // Arrange & Act
      const response = await request(testApp).get('/api/test/missing-auth');

      // Assert
      expect([401, 403]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });
  });

  describe('Middleware configuration', () => {
    it('11. Does not grant access when authorize is configured with no permitted roles', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      const localApp = express();
      localApp.get(
        '/api/test/no-roles',
        authenticate,
        authorize(),
        createProtectedHandler('Empty')
      );
      localApp.use(errorHandler);

      // Act
      const response = await request(localApp)
        .get('/api/test/no-roles')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect([403, 500]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
      expect(response.body.stack).toBeUndefined();
    });

    it('12. Handles invalid role configuration safely according to centralized error conventions', async () => {
      // Arrange
      const { token } = await registerAndLoginUser({
        email: 'admin@example.com',
        role: ROLES.ADMIN,
      });

      const localApp = express();
      localApp.get(
        '/api/test/invalid-role',
        authenticate,
        authorize('SUPERADMIN'),
        createProtectedHandler('Invalid role')
      );
      localApp.use(errorHandler);

      // Act
      const response = await request(localApp)
        .get('/api/test/invalid-role')
        .set('Authorization', `Bearer ${token}`);

      // Assert
      expect([403, 500]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
      expect(response.body.stack).toBeUndefined();
    });
  });
});
