import mongoose from 'mongoose';

/**
 * Executes work inside a MongoDB transaction and ensures session cleanup.
 * @param {(session: import('mongoose').ClientSession) => Promise<*>} work
 */
export async function runInTransaction(work) {
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      result = await work(session);
    });
  } finally {
    await session.endSession();
  }

  return result;
}
