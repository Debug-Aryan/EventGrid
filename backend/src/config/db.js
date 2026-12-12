import mongoose from 'mongoose';

/**
 * Establishes a connection to MongoDB using Mongoose.
 * @param {string} uri - MongoDB connection string.
 */
export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}

/**
 * Returns whether the default Mongoose connection is active.
 * @returns {boolean}
 */
export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

/**
 * Closes the active Mongoose connection when open.
 */
export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
