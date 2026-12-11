import { getAdminConfig } from '../config/env.js';
import { PASSWORD_MIN_LENGTH } from '../constants/auth.js';
import { ROLES } from '../constants/roles.js';
import userRepository from '../repositories/userRepository.js';
import { hashPassword } from '../services/authService.js';
import { normalizeEmail } from '../utils/normalizeEmail.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidAdminConfig({ name, email, password }) {
  if (typeof name !== 'string' || !name.trim()) {
    return false;
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return false;
  }

  if (typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH) {
    return false;
  }

  return true;
}

/**
 * Idempotently seeds the initial ADMIN account from environment variables.
 */
export async function seedAdmin() {
  const adminConfig = getAdminConfig();

  if (!isValidAdminConfig(adminConfig)) {
    console.warn('Admin seed skipped: missing or invalid admin environment configuration.');
    return { seeded: false, reason: 'invalid_config' };
  }

  const normalizedEmail = normalizeEmail(adminConfig.email);
  const existingUser = await userRepository.findByEmail(normalizedEmail);

  if (existingUser) {
    return { seeded: false, reason: 'already_exists' };
  }

  const passwordHash = await hashPassword(adminConfig.password);

  try {
    await userRepository.create({
      name: adminConfig.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: ROLES.ADMIN,
      isActive: true,
    });

    return { seeded: true };
  } catch (error) {
    if (error.code === 11000) {
      return { seeded: false, reason: 'already_exists' };
    }

    throw error;
  }
}
