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
