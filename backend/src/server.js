import app from './app.js';
import { connectDB } from './config/db.js';
import env from './config/env.js';
import { seedAdmin } from './scripts/seedAdmin.js';

function listenAsync(port) {
  return new Promise((resolve, reject) => {
    const httpServer = app.listen(port);

    httpServer.once('listening', () => {
      const address = httpServer.address();
      const boundPort = typeof address === 'object' && address ? address.port : port;
      console.log(`Server running in ${env.nodeEnv} mode on port ${boundPort}`);
      resolve(httpServer);
    });

    httpServer.once('error', reject);
  });
}

export async function startServer({ mongodbUri = env.mongodbUri, port = env.port } = {}) {
  try {
    if (mongodbUri) {
      await connectDB(mongodbUri);
      console.log('Connected to MongoDB');
      await seedAdmin();
    } else {
      console.warn('MONGODB_URI is not set. Starting server without database connection.');
    }

    return await listenAsync(port);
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
