import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';

let mongoServer;

describe('POST /api/auth/register', () => {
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

  it('1. Valid registration returns HTTP 201', async () => {
    // Arrange
    const payload = {
      name: 'Alice Johnson',
      email: 'alice.johnson@example.com',
      password: 'StrongPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      success: true,
      message: expect.any(String),
      data: {
        user: expect.objectContaining({
          id: expect.any(String),
          name: 'Alice Johnson',
          email: 'alice.johnson@example.com',
        }),
      },
    });
  });

  it('2. User is persisted in MongoDB', async () => {
    // Arrange
    const payload = {
      name: 'Bob Builder',
      email: '  Bob.Builder@Example.COM  ',
      password: 'StrongPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(201);
    const persistedUser = await mongoose.connection
      .collection('users')
      .findOne({ email: 'bob.builder@example.com' });
    expect(persistedUser).not.toBeNull();
    expect(persistedUser.name).toBe('Bob Builder');
    expect(persistedUser.email).toBe('bob.builder@example.com');
  });

  it('3. Default role is USER', async () => {
    // Arrange
    const payload = {
      name: 'Charlie User',
      email: 'charlie@example.com',
      password: 'StrongPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('USER');
    const persistedUser = await mongoose.connection
      .collection('users')
      .findOne({ email: 'charlie@example.com' });
    expect(persistedUser).not.toBeNull();
    expect(persistedUser.role).toBe('USER');
  });

  it('4. Account is active by default', async () => {
    // Arrange
    const payload = {
      name: 'Diana Prince',
      email: 'diana@example.com',
      password: 'StrongPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(201);
    expect(response.body.data.user.isActive).toBe(true);
    const persistedUser = await mongoose.connection
      .collection('users')
      .findOne({ email: 'diana@example.com' });
    expect(persistedUser).not.toBeNull();
    expect(persistedUser.isActive).toBe(true);
  });

  it('5. Password is hashed using bcrypt', async () => {
    // Arrange
    const payload = {
      name: 'Evan Peters',
      email: 'evan@example.com',
      password: 'StrongPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(201);
    const persistedUser = await mongoose.connection
      .collection('users')
      .findOne({ email: 'evan@example.com' });
    expect(persistedUser).not.toBeNull();
    expect(persistedUser.passwordHash).toEqual(expect.any(String));
    expect(persistedUser.passwordHash).not.toBe(payload.password);
    expect(await bcrypt.compare(payload.password, persistedUser.passwordHash)).toBe(true);
  });

  it('6. Password is never included in the API response', async () => {
    // Arrange
    const payload = {
      name: 'Fiona Gallagher',
      email: 'fiona@example.com',
      password: 'StrongPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(201);
    expect(response.body.data.user.password).toBeUndefined();
    expect(response.body.data.user.passwordHash).toBeUndefined();
    expect(JSON.stringify(response.body)).not.toContain(payload.password);
  });

  it('7. Missing name returns HTTP 400', async () => {
    // Arrange
    const payload = {
      email: 'missing.name@example.com',
      password: 'StrongPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(0);
  });

  it('8. Missing email returns HTTP 400', async () => {
    // Arrange
    const payload = {
      name: 'No Email',
      password: 'StrongPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(0);
  });

  it('9. Invalid email returns HTTP 400', async () => {
    // Arrange
    const payload = {
      name: 'Bad Email',
      email: 'not-an-email',
      password: 'StrongPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(0);
  });

  it('10. Missing password returns HTTP 400', async () => {
    // Arrange
    const payload = {
      name: 'No Password',
      email: 'nopassword@example.com',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(0);
  });

  it('11. Password below minimum length returns HTTP 400', async () => {
    // Arrange
    const payload = {
      name: 'Short Password',
      email: 'shortpass@example.com',
      password: '12345',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(0);
  });

  it('12. Invalid input types return HTTP 400', async () => {
    // Arrange
    const payload = {
      name: 12345,
      email: { address: 'typed@example.com' },
      password: ['array', 'password'],
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(0);
  });

  it('13. Empty request body returns HTTP 400', async () => {
    // Arrange
    const payload = {};

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(0);
  });

  it('14. Client-supplied ADMIN role is never accepted', async () => {
    // Arrange
    const payload = {
      name: 'Role Escalation',
      email: 'escalation@example.com',
      password: 'StrongPassword123',
      role: 'ADMIN',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(payload);

    // Assert
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(0);
  });

  it('15. Duplicate email returns HTTP 409', async () => {
    // Arrange
    const existingUser = {
      name: 'First User',
      email: 'duplicate@example.com',
      password: 'StrongPassword123',
    };
    await request(app).post('/api/auth/register').send(existingUser);

    const duplicateRequest = {
      name: 'Second User',
      email: 'duplicate@example.com',
      password: 'AnotherPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(duplicateRequest);

    // Assert
    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(1);
  });

  it('16. Email uniqueness is case-insensitive', async () => {
    // Arrange
    const firstUser = {
      name: 'Jane Doe',
      email: 'Jane.Doe@Example.com',
      password: 'StrongPassword123',
    };
    await request(app).post('/api/auth/register').send(firstUser);

    const caseVariantUser = {
      name: 'Jane Duplicate',
      email: 'JANE.DOE@example.COM',
      password: 'AnotherPassword123',
    };

    // Act
    const response = await request(app).post('/api/auth/register').send(caseVariantUser);

    // Assert
    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(await mongoose.connection.collection('users').countDocuments()).toBe(1);
  });
});
