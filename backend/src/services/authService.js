import bcrypt from 'bcryptjs';
import { BCRYPT_SALT_ROUNDS } from '../constants/auth.js';
import { ROLES } from '../constants/roles.js';
import userRepository from '../repositories/userRepository.js';
import { AppError } from '../utils/AppError.js';
import { signAccessToken } from '../utils/jwt.js';
import { normalizeEmail } from '../utils/normalizeEmail.js';

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

export function sanitizeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
}

async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

/**
 * Registers a new user account with the default USER role and active status.
 * @param {{ name: string, email: string, password: string }} input
 */
export async function register({ name, email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const normalizedName = name.trim();

  const existingUser = await userRepository.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new AppError('Email is already registered', 409);
  }

  const passwordHash = await hashPassword(password);

  const user = await userRepository.create({
    name: normalizedName,
    email: normalizedEmail,
    passwordHash,
    role: ROLES.USER,
    isActive: true,
  });

  return sanitizeUser(user);
}

/**
 * Authenticates a user by email and password and returns a signed JWT and sanitized user.
 * @param {{ email: string, password: string }} input
 */
export async function login({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const user = await userRepository.findByEmailWithPassword(normalizedEmail);

  const isValidCredentials = user && (await verifyPassword(password, user.passwordHash));
  if (!isValidCredentials) {
    throw new AppError(INVALID_CREDENTIALS_MESSAGE, 401);
  }

  if (!user.isActive) {
    throw new AppError('Account is inactive', 403);
  }

  const token = signAccessToken({
    userId: user._id.toString(),
    role: user.role,
  });

  return {
    token,
    user: sanitizeUser(user),
  };
}

export default {
  register,
  login,
};
