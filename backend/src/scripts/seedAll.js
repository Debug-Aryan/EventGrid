import { getAdminConfig } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import userRepository from '../repositories/userRepository.js';
import { isDirectExecution, runWithDatabase } from './scriptRunner.js';
import { seedAdmin } from './seedAdmin.js';
import { seedBookings } from './seedBookings.js';
import { seedEvents } from './seedEvents.js';
import { seedUsers } from './seedUsers.js';

/**
 * Runs the full database seed pipeline in strict dependency order:
 * 1. Admin -> 2. Events (using admin ID) -> 3. Users -> 4. Bookings + Idempotency records.
 */
export async function seedAll() {
  // 1. Seed single Admin account
  const adminSeedResult = await seedAdmin();
  const adminEmail = getAdminConfig().email;
  const admin = adminEmail ? await userRepository.findByEmail(adminEmail) : null;

  if (!admin || admin.role !== ROLES.ADMIN) {
    throw new Error('Failed to resolve seeded ADMIN account after seedAdmin().');
  }

  const adminId = admin._id.toString();
  console.log(
    `[1/4] Admin ready (id=${adminId}, email=${admin.email}, seeded=${adminSeedResult.seeded})`
  );

  // 2. Seed 12 Events (3 per category) through verified admin ID
  const eventsResult = await seedEvents(adminId);
  console.log(
    `[2/4] Events ready (total=${eventsResult.total}, created=${eventsResult.created}, skipped=${eventsResult.skipped})`
  );

  // 3. Seed 5 Indian Users
  const usersResult = await seedUsers();
  console.log(
    `[3/4] Users ready (total=${usersResult.total}, created=${usersResult.created}, skipped=${usersResult.skipped})`
  );

  // 4. Seed Bookings + Idempotency records using random user IDs and event IDs
  const bookingsResult = await seedBookings();
  console.log(
    `[4/4] Bookings ready (created=${bookingsResult.created}, skipped=${bookingsResult.skipped}, confirmed=${bookingsResult.confirmedTotal}, cancelled=${bookingsResult.cancelledTotal})`
  );

  return {
    admin: { id: adminId, email: admin.email, ...adminSeedResult },
    events: eventsResult,
    users: usersResult,
    bookings: bookingsResult,
  };
}

if (isDirectExecution(import.meta.url)) {
  runWithDatabase(seedAll).catch((error) => {
    console.error('Database seeding failed:', error.message);
    process.exitCode = 1;
  });
}
