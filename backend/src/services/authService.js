import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { BCRYPT_SALT_ROUNDS } from '../constants/auth.js';
import { ROLES } from '../constants/roles.js';
import userRepository from '../repositories/userRepository.js';
import { AppError } from '../utils/AppError.js';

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

/**
 * Registers a new user account with the default USER role and active status.
 * @param {{ name: string, email: string, password: string }} input
 */
export async function register({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();

  const existingUser = await userRepository.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new AppError('Email is already registered', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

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
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userRepository.findByEmailWithPassword(normalizedEmail);

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('Account is inactive', 403);
  }

  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }

  const token = jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

  return {
    token,
    user: sanitizeUser(user),
  };
}

export default {
  register,
  login,
};
