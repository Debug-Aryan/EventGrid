import app from './app.js';
import { connectDB } from './config/db.js';
import env from './config/env.js';
import { seedAdmin } from './scripts/seedAdmin.js';

function validateStartupConfig({ nodeEnv, mongodbUri, jwtSecret }) {
  if (nodeEnv !== 'production') {
    return;
  }

  if (typeof mongodbUri !== 'string' || !mongodbUri.trim()) {
    throw new Error('MONGODB_URI is required in production mode');
  }

  if (typeof jwtSecret !== 'string' || !jwtSecret.trim()) {
    throw new Error('JWT_SECRET is required in production mode');
  }
}

function listenAsync(port, nodeEnv = env.nodeEnv) {
  return new Promise((resolve, reject) => {
    const httpServer = app.listen(port);

    httpServer.once('listening', () => {
      const address = httpServer.address();
      const boundPort = typeof address === 'object' && address ? address.port : port;
      console.log(`Server running in ${nodeEnv} mode on port ${boundPort}`);
      resolve(httpServer);
    });

    httpServer.once('error', reject);
  });
}

export async function startServer({
  nodeEnv = env.nodeEnv,
  mongodbUri = env.mongodbUri,
  jwtSecret = env.jwtSecret,
  port = env.port,
} = {}) {
  try {
    validateStartupConfig({ nodeEnv, mongodbUri, jwtSecret });

    if (mongodbUri) {
      await connectDB(mongodbUri);
      console.log('Connected to MongoDB');
      await seedAdmin();
    } else {
      console.warn('MONGODB_URI is not set. Starting server without database connection.');
    }

    return await listenAsync(port, nodeEnv);
  } catch (error) {
    console.error('Failed to start server:', error.message);
    if (env.nodeEnv === 'test') {
      throw error;
    }
    process.exit(1);
  }
}

if (env.nodeEnv !== 'test') {
  startServer();
}
