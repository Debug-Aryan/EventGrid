import userRepository from '../repositories/userRepository.js';
import { register } from '../services/authService.js';
import { isDirectExecution, runWithDatabase } from './scriptRunner.js';

const SEED_USERS = [
  {
    name: 'Aarav Sharma',
    email: 'aarav@gmail.com',
    password: 'UserPass@123',
  },
  {
    name: 'Priya Nair',
    email: 'priya@gmail.com',
    password: 'UserPass@123',
  },
  {
    name: 'Rohan Verma',
    email: 'rohan@gmail.com',
    password: 'UserPass@123',
  },
  {
    name: 'Ananya Iyer',
    email: 'ananya@gmail.com',
    password: 'UserPass@123',
  },
  {
    name: 'Vikram Joshi',
    email: 'vikram@gmail.com',
    password: 'UserPass@123',
  },
];

/**
 * Idempotently seeds 5 Indian regular USER accounts.
 */
export async function seedUsers() {
  const users = [];
  let created = 0;
  let skipped = 0;

  for (const userData of SEED_USERS) {
    const existing = await userRepository.findByEmail(userData.email);
    if (existing) {
      skipped += 1;
      users.push({
        id: existing._id.toString(),
        name: existing.name,
        email: existing.email,
        role: existing.role,
        isActive: existing.isActive,
      });
      continue;
    }

    try {
      const createdUser = await register(userData);
      created += 1;
      users.push(createdUser);
    } catch (error) {
      if (error.statusCode === 409 || error.code === 11000) {
        const racedExisting = await userRepository.findByEmail(userData.email);
        if (racedExisting) {
          skipped += 1;
          users.push({
            id: racedExisting._id.toString(),
            name: racedExisting.name,
            email: racedExisting.email,
            role: racedExisting.role,
            isActive: racedExisting.isActive,
          });
          continue;
        }
      }
      throw error;
    }
  }

  return {
    total: SEED_USERS.length,
    created,
    skipped,
    users,
  };
}

export { SEED_USERS };

if (isDirectExecution(import.meta.url)) {
  runWithDatabase(async () => {
    const result = await seedUsers();
    console.log(
      `Users seed complete: total=${result.total}, created=${result.created}, skipped=${result.skipped}`
    );
  }).catch((error) => {
    console.error('Failed to seed users:', error.message);
    process.exitCode = 1;
  });
}
