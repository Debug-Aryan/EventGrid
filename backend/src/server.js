import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import env, { validateProductionEnv } from './config/env.js';
import { seedAdmin } from './scripts/seedAdmin.js';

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
    validateProductionEnv({ nodeEnv, mongodbUri, jwtSecret });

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

/**
 * Gracefully closes the HTTP server and active database connection.
 * @param {import('node:http').Server | null | undefined} httpServer
 */
export async function shutdownServer(httpServer) {
  if (httpServer && httpServer.listening) {
    await new Promise((resolve) => httpServer.close(resolve));
  }

  await disconnectDB();
}

function registerShutdownHandlers(serverPromise) {
  let isShuttingDown = false;

  const handleSignal = async (signal) => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;
    console.log(`Received ${signal}. Shutting down gracefully...`);

    try {
      const httpServer = await serverPromise;
      await shutdownServer(httpServer);
      process.exit(0);
    } catch (error) {
      console.error('Error during graceful shutdown:', error.message);
      process.exit(1);
    }
  };

  process.once('SIGTERM', () => handleSignal('SIGTERM'));
  process.once('SIGINT', () => handleSignal('SIGINT'));
}

if (env.nodeEnv !== 'test') {
  const serverPromise = startServer();
  registerShutdownHandlers(serverPromise);
}
