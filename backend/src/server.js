import app from './app.js';
import { connectDB } from './config/db.js';
import env from './config/env.js';

const startServer = async () => {
  try {
    if (env.mongodbUri) {
      await connectDB(env.mongodbUri);
      console.log('Connected to MongoDB');
    } else {
      console.warn('MONGODB_URI is not set. Starting server without database connection.');
    }

    const server = app.listen(env.port, () => {
      console.log(`Server running in ${env.nodeEnv} mode on port ${env.port}`);
    });

    return server;
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
