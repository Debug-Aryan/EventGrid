import app from './app.js';
import { connectDB } from './config/db.js';
import env from './config/env.js';
import { seedAdmin } from './scripts/seedAdmin.js';

export async function startServer({ mongodbUri = env.mongodbUri, port = env.port } = {}) {
  try {
    if (mongodbUri) {
      await connectDB(mongodbUri);
      console.log('Connected to MongoDB');
      await seedAdmin();
    } else {
      console.warn('MONGODB_URI is not set. Starting server without database connection.');
    }

    const server = await new Promise((resolve) => {
      const httpServer = app.listen(port, () => {
        console.log(`Server running in ${env.nodeEnv} mode on port ${port}`);
        resolve(httpServer);
      });
    });

    return server;
  } catch (error) {
    console.error('Failed to start server:', error.message);
    if (env.nodeEnv === 'test') {
      throw error;
    }
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test') {
  startServer();
}
