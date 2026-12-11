import { getAdminConfig } from '../config/env.js';
import { PASSWORD_MIN_LENGTH } from '../constants/auth.js';
import { ROLES } from '../constants/roles.js';
import userRepository from '../repositories/userRepository.js';
import { hashPassword } from '../services/authService.js';
import { normalizeEmail } from '../utils/normalizeEmail.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseAdminConfig({ name, email, password }) {
  if (typeof name !== 'string' || !name.trim()) {
    return null;
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    return null;
  }

  if (typeof password !== 'string' || password.length < PASSWORD_MIN_LENGTH) {
    return null;
  }

  return {
    name: name.trim(),
    email: normalizeEmail(email),
    password,
  };
}

async function createAdminAccount({ name, email, password }) {
  const passwordHash = await hashPassword(password);

  try {
    await userRepository.create({
      name,
      email,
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

/**
 * Idempotently seeds the initial ADMIN account from environment variables.
 */
export async function seedAdmin() {
  const config = parseAdminConfig(getAdminConfig());

  if (!config) {
    console.warn('Admin seed skipped: missing or invalid admin environment configuration.');
    return { seeded: false, reason: 'invalid_config' };
  }

  const existingUser = await userRepository.findByEmail(config.email);
  if (existingUser) {
    return { seeded: false, reason: 'already_exists' };
  }

  return createAdminAccount(config);
}
