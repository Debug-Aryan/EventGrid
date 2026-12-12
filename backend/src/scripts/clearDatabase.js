import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import IdempotencyRecord from '../models/IdempotencyRecord.js';
import User from '../models/User.js';
import { isDirectExecution, runWithDatabase } from './scriptRunner.js';

/**
 * Deletes all documents from idempotency_records, bookings, events, and users collections.
 */
export async function clearDatabase() {
  const [idempotencyRes, bookingsRes, eventsRes, usersRes] = await Promise.all([
    IdempotencyRecord.deleteMany({}),
    Booking.deleteMany({}),
    Event.deleteMany({}),
    User.deleteMany({}),
  ]);

  const summary = {
    idempotencyRecordsDeleted: idempotencyRes.deletedCount,
    bookingsDeleted: bookingsRes.deletedCount,
    eventsDeleted: eventsRes.deletedCount,
    usersDeleted: usersRes.deletedCount,
  };

  return summary;
}

if (isDirectExecution(import.meta.url)) {
  runWithDatabase(async () => {
    const summary = await clearDatabase();
    console.log('Database cleared:', JSON.stringify(summary));
  }).catch((error) => {
    console.error('Failed to clear database:', error.message);
    process.exitCode = 1;
  });
}
