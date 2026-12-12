import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import env from '../config/env.js';
import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import IdempotencyRecord from '../models/IdempotencyRecord.js';
import User from '../models/User.js';

/**
 * Checks whether the given ESM module URL is the direct CLI entry point.
 * @param {string} metaUrl
 */
export function isDirectExecution(metaUrl) {
  if (!process.argv[1]) {
    return false;
  }

  return path.resolve(process.argv[1]) === path.resolve(fileURLToPath(metaUrl));
}

/**
 * Ensures model indexes exist for all core EventGrid collections.
 */
export async function ensureDatabaseIndexes() {
  await Promise.all([User.init(), Event.init(), Booking.init(), IdempotencyRecord.init()]);
}

/**
 * Connects to MongoDB, ensures indexes, executes a script task, and cleanly disconnects.
 * @param {() => Promise<*>} task
 */
export async function runWithDatabase(task) {
  await connectDB(env.mongodbUri);
  try {
    await ensureDatabaseIndexes();
    return await task();
  } finally {
    await mongoose.disconnect();
  }
}
