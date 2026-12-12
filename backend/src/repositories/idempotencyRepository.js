import mongoose from 'mongoose';
import IdempotencyRecord from '../models/IdempotencyRecord.js';

/**
 * Ensures the idempotency unique index exists when connected to MongoDB.
 */
export async function ensureIndexes() {
  if (mongoose.connection.readyState === 1) {
    await IdempotencyRecord.init();
  }
}

/**
 * Finds an idempotency record scoped to a user and key.
 * @param {string | mongoose.Types.ObjectId} userId
 * @param {string} key
 * @param {mongoose.ClientSession | null} [session]
 */
export async function findByUserAndKey(userId, key, session = null) {
  const query = IdempotencyRecord.findOne({ userId, key });
  if (session) {
    query.session(session);
  }
  return query.lean();
}

/**
 * Persists a new idempotency record within an optional transaction session.
 * @param {object} recordData
 * @param {mongoose.ClientSession | null} [session]
 */
export async function create(recordData, session = null) {
  if (session) {
    const [created] = await IdempotencyRecord.create([recordData], { session });
    return created;
  }
  return IdempotencyRecord.create(recordData);
}

export default {
  ensureIndexes,
  findByUserAndKey,
  create,
};
