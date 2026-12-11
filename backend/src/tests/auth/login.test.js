import fs from 'node:fs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
const JWT_REGEX = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

let mongoServer;

function decodeJwtPayload(token) {
  const parts = token.split('.');
  const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
  return JSON.parse(payloadJson);
}

async function registerTestUser({
  name = 'Alice Johnson',
  email = 'alice.johnson@example.com',
  password = 'StrongPassword123',
} = {}) {
  const response = await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
  });
  return response.body.data.user;
}

describe('POST /api/auth/login', () => {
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

  describe('Successful login', () => {
    it('1. Valid registered user credentials return HTTP 200 with { success, message, data }', async () => {
      // Arrange
      const credentials = {
        email: 'alice@example.com',
        password: 'StrongPassword123',
      };
      const registeredUser = await registerTestUser({
        name: 'Alice Johnson',
        ...credentials,
      });

      // Act
      const response = await request(app).post('/api/auth/login').send(credentials);

      // Assert
      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        success: true,
        message: expect.any(String),
        data: {
          token: expect.any(String),
          user: expect.objectContaining({
            id: registeredUser.id,
            name: 'Alice Johnson',
            email: 'alice@example.com',
            role: 'USER',
            isActive: true,
          }),
        },
      });
    });

    it('2. Response contains a valid JWT with user identity and USER role', async () => {
      // Arrange
      const credentials = {
        email: 'bob@example.com',
        password: 'StrongPassword123',
      };
      const registeredUser = await registerTestUser({
        name: 'Bob Builder',
        ...credentials,
      });

      // Act
      const response = await request(app).post('/api/auth/login').send(credentials);

      // Assert
      expect(response.status).toBe(200);
      const token = response.body.data.token;
      expect(token).toMatch(JWT_REGEX);

      const payload = decodeJwtPayload(token);
      const tokenIdentity = payload.sub ?? payload.userId ?? payload.id;
      expect(tokenIdentity).toBe(registeredUser.id);
      expect(payload.role).toBe('USER');
      expect(payload.exp).toEqual(expect.any(Number));
    });

    it('3. User can log in using normalized email address regardless of input casing or whitespace', async () => {
      // Arrange
      const password = 'StrongPassword123';
      await registerTestUser({
        name: 'Charlie User',
        email: 'Charlie.User@Example.COM',
        password,
      });

      // Act
      const response = await request(app).post('/api/auth/login').send({
        email: '  CHARLIE.user@example.com  ',
        password,
      });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe('charlie.user@example.com');
      expect(response.body.data.token).toMatch(JWT_REGEX);
    });
  });

  describe('Invalid credentials and validation failures', () => {
    it('4. Incorrect password returns HTTP 401', async () => {
      // Arrange
      await registerTestUser({
        email: 'diana@example.com',
        password: 'CorrectPassword123',
      });

      // Act
      const response = await request(app).post('/api/auth/login').send({
        email: 'diana@example.com',
        password: 'WrongPassword123',
      });

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
      expect(response.body.data?.token).toBeUndefined();
    });

    it('5. Non-existent email returns HTTP 401', async () => {
      // Arrange
      const credentials = {
        email: 'nonexistent@example.com',
        password: 'StrongPassword123',
      };

      // Act
      const response = await request(app).post('/api/auth/login').send(credentials);

      // Assert
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
      expect(response.body.data?.token).toBeUndefined();
    });

    it('6. Missing email returns HTTP 400 validation error response', async () => {
      // Arrange
      const payload = {
        password: 'StrongPassword123',
      };

      // Act
      const response = await request(app).post('/api/auth/login').send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('7. Missing password returns HTTP 400 validation error response', async () => {
      // Arrange
      const payload = {
        email: 'user@example.com',
      };

      // Act
      const response = await request(app).post('/api/auth/login').send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('8. Invalid email format returns HTTP 400 validation error response', async () => {
      // Arrange
      const payload = {
        email: 'not-a-valid-email',
        password: 'StrongPassword123',
      };

      // Act
      const response = await request(app).post('/api/auth/login').send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('9. Empty request body returns HTTP 400 validation error response', async () => {
      // Arrange
      const payload = {};

      // Act
      const response = await request(app).post('/api/auth/login').send(payload);

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toEqual(expect.any(String));
    });

    it('10. Inactive account cannot log in', async () => {
      // Arrange
      const password = 'StrongPassword123';
      await registerTestUser({
        name: 'Inactive User',
        email: 'inactive@example.com',
        password,
      });
      await mongoose.connection
        .collection('users')
        .updateOne({ email: 'inactive@example.com' }, { $set: { isActive: false } });

      // Act
      const response = await request(app).post('/api/auth/login').send({
        email: 'inactive@example.com',
        password,
      });

      // Assert
      expect([401, 403]).toContain(response.status);
      expect(response.body.success).toBe(false);
      expect(response.body.data?.token).toBeUndefined();
    });
  });

  describe('Security', () => {
    it('11. Password and passwordHash are never included in the response', async () => {
      // Arrange
      const password = 'SecretPassword123';
      await registerTestUser({
        name: 'Evan Peters',
        email: 'evan@example.com',
        password,
      });

      // Act
      const response = await request(app).post('/api/auth/login').send({
        email: 'evan@example.com',
        password,
      });

      // Assert
      expect(response.status).toBe(200);
      expect(response.body.data.user.password).toBeUndefined();
      expect(response.body.data.user.passwordHash).toBeUndefined();
      expect(JSON.stringify(response.body)).not.toContain(password);
    });

    it('12. Authentication errors do not reveal whether email exists or password was incorrect', async () => {
      // Arrange
      await registerTestUser({
        email: 'existing@example.com',
        password: 'CorrectPassword123',
      });

      // Act
      const wrongPasswordResponse = await request(app).post('/api/auth/login').send({
        email: 'existing@example.com',
        password: 'WrongPassword123',
      });
      const unknownEmailResponse = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'WrongPassword123',
      });

      // Assert
      expect(wrongPasswordResponse.status).toBe(401);
      expect(unknownEmailResponse.status).toBe(401);
      expect(wrongPasswordResponse.body.message).toBe(unknownEmailResponse.body.message);
    });

    it('13. Login does not allow client to choose or override their role', async () => {
      // Arrange
      const password = 'StrongPassword123';
      await registerTestUser({
        name: 'Regular User',
        email: 'regular@example.com',
        password,
      });

      // Act
      const response = await request(app).post('/api/auth/login').send({
        email: 'regular@example.com',
        password,
        role: 'ADMIN',
      });

      // Assert
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.data?.token).toBeUndefined();
    });
  });
});
