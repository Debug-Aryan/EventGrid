import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../app.js';
import { ROLES } from '../../constants/roles.js';
import { seedAdmin } from '../../scripts/seedAdmin.js';
import { startServer } from '../../server.js';

const LOCAL_MONGOD_PATH = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';

let mongoServer;
let mongoUri;
const originalEnv = { ...process.env };

function setValidAdminEnv({
  name = 'Platform Admin',
  email = 'Admin@EventGrid.local',
  password = 'AdminStrongPassword123',
} = {}) {
  process.env.ADMIN_NAME = name;
  process.env.ADMIN_EMAIL = email;
  process.env.ADMIN_PASSWORD = password;
}

function clearAdminEnv() {
  delete process.env.ADMIN_NAME;
  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_PASSWORD;
}

describe('Admin Account Seeding', () => {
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

    if (mongoose.models.User) {
      await mongoose.models.User.init();
    }
  }, 30000);

  afterAll(async () => {
    process.env = { ...originalEnv };
    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  }, 30000);

  beforeEach(async () => {
    process.env = { ...originalEnv };
    if (mongoose.connection.readyState === 0 && mongoUri) {
      await mongoose.connect(mongoUri);
    }
    const collections = mongoose.connection.collections;
    for (const collection of Object.values(collections)) {
      await collection.deleteMany({});
    }
  });

  describe('Successful admin creation', () => {
    it('1. Creates an active ADMIN user from environment variables with bcrypt-hashed password', async () => {
      // Arrange
      setValidAdminEnv({
        name: 'Platform Admin',
        email: '  Admin@EventGrid.local  ',
        password: 'AdminStrongPassword123',
      });

      // Act
      await seedAdmin();

      // Assert
      const users = await mongoose.connection.collection('users').find({}).toArray();
      expect(users).toHaveLength(1);

      const admin = users[0];
      expect(admin.name).toBe('Platform Admin');
      expect(admin.email).toBe('admin@eventgrid.local');
      expect(admin.role).toBe(ROLES.ADMIN);
      expect(admin.isActive).toBe(true);
      expect(admin.password).toBeUndefined();
      expect(admin.passwordHash).toEqual(expect.any(String));
      expect(admin.passwordHash).not.toBe('AdminStrongPassword123');
      expect(await bcrypt.compare('AdminStrongPassword123', admin.passwordHash)).toBe(true);
    });

    it('2. Seeded admin can log in using POST /api/auth/login and receives ADMIN role', async () => {
      // Arrange
      setValidAdminEnv({
        name: 'Platform Admin',
        email: 'admin@eventgrid.local',
        password: 'AdminStrongPassword123',
      });
      await seedAdmin();

      // Act
      const loginResponse = await request(app).post('/api/auth/login').send({
        email: 'admin@eventgrid.local',
        password: 'AdminStrongPassword123',
      });

      // Assert
      expect(loginResponse.status).toBe(200);
      expect(loginResponse.body.success).toBe(true);
      expect(loginResponse.body.data.token).toEqual(expect.any(String));
      expect(loginResponse.body.data.user.role).toBe(ROLES.ADMIN);
      expect(loginResponse.body.data.user.passwordHash).toBeUndefined();
    });
  });

  describe('Idempotency and existing account handling', () => {
    it('3. Running seed multiple times does not create duplicate admin accounts or overwrite existing data', async () => {
      // Arrange
      setValidAdminEnv({
        name: 'Initial Admin',
        email: 'admin@eventgrid.local',
        password: 'InitialPassword123',
      });
      await seedAdmin();
      const firstAdmin = await mongoose.connection
        .collection('users')
        .findOne({ email: 'admin@eventgrid.local' });

      setValidAdminEnv({
        name: 'Changed Admin Name',
        email: 'ADMIN@EVENTGRID.LOCAL',
        password: 'DifferentPassword123',
      });

      // Act
      await seedAdmin();

      // Assert
      const users = await mongoose.connection.collection('users').find({}).toArray();
      expect(users).toHaveLength(1);
      expect(users[0]._id.toString()).toBe(firstAdmin._id.toString());
      expect(users[0].name).toBe('Initial Admin');
      expect(users[0].passwordHash).toBe(firstAdmin.passwordHash);
    });

    it('4. Does not create a duplicate account if the configured email already exists', async () => {
      // Arrange
      await request(app).post('/api/auth/register').send({
        name: 'Existing User',
        email: 'existing@eventgrid.local',
        password: 'UserPassword123',
      });
      setValidAdminEnv({
        name: 'Platform Admin',
        email: 'EXISTING@eventgrid.local',
        password: 'AdminStrongPassword123',
      });

      // Act
      await seedAdmin();

      // Assert
      const users = await mongoose.connection.collection('users').find({}).toArray();
      expect(users).toHaveLength(1);
      expect(users[0].email).toBe('existing@eventgrid.local');
    });

    it('5. Public registration continues creating only USER accounts', async () => {
      // Arrange
      setValidAdminEnv();
      await seedAdmin();

      // Act
      const registerResponse = await request(app).post('/api/auth/register').send({
        name: 'Normal User',
        email: 'normal@example.com',
        password: 'UserPassword123',
      });

      // Assert
      expect(registerResponse.status).toBe(201);
      expect(registerResponse.body.data.user.role).toBe(ROLES.USER);
    });
  });

  describe('Environment configuration and security', () => {
    it('6. Safely handles missing admin environment variables without creating an account or leaking credentials', async () => {
      // Arrange
      clearAdminEnv();
      process.env.ADMIN_EMAIL = 'admin@eventgrid.local';

      // Act
      let caughtError;
      try {
        await seedAdmin();
      } catch (error) {
        caughtError = error;
      }

      // Assert
      const count = await mongoose.connection.collection('users').countDocuments();
      expect(count).toBe(0);
      if (caughtError) {
        expect(caughtError.message).toEqual(expect.any(String));
      }
    });

    it('7. Safely handles invalid admin email or weak password without creating an account or exposing secrets', async () => {
      // Arrange
      const secretPassword = '123';
      setValidAdminEnv({
        name: 'Platform Admin',
        email: 'not-a-valid-email',
        password: secretPassword,
      });

      // Act
      let caughtError;
      try {
        await seedAdmin();
      } catch (error) {
        caughtError = error;
      }

      // Assert
      const count = await mongoose.connection.collection('users').countDocuments();
      expect(count).toBe(0);
      if (caughtError) {
        expect(caughtError.message).not.toContain(secretPassword);
      }
    });

    it('8. Admin creation is not exposed through any public API endpoint', async () => {
      // Arrange & Act
      const registerAdminAttempt = await request(app).post('/api/auth/register').send({
        name: 'Fake Admin',
        email: 'fake.admin@example.com',
        password: 'StrongPassword123',
        role: ROLES.ADMIN,
      });
      const seedEndpointAttempt = await request(app).post('/api/auth/seed').send({});

      // Assert
      expect(registerAdminAttempt.status).toBe(400);
      expect(seedEndpointAttempt.status).toBe(404);
    });
  });

  describe('Startup integration', () => {
    it('9. Application startup seeds the admin once and remains idempotent across restarts', async () => {
      // Arrange
      setValidAdminEnv({
        name: 'Startup Admin',
        email: 'startup.admin@eventgrid.local',
        password: 'StartupAdminPassword123',
      });
      await mongoose.disconnect();

      // Act
      const firstServer = await startServer({ mongodbUri: mongoUri, port: 0 });
      await new Promise((resolve) => firstServer.close(resolve));
      await mongoose.disconnect();

      const secondServer = await startServer({ mongodbUri: mongoUri, port: 0 });
      await new Promise((resolve) => secondServer.close(resolve));

      // Assert
      const admins = await mongoose.connection
        .collection('users')
        .find({ email: 'startup.admin@eventgrid.local' })
        .toArray();
      expect(admins).toHaveLength(1);
      expect(admins[0].role).toBe(ROLES.ADMIN);
      expect(admins[0].isActive).toBe(true);
    }, 30000);
  });
});
