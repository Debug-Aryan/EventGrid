import bcrypt from 'bcryptjs';
import { BCRYPT_SALT_ROUNDS } from '../constants/auth.js';
import { ROLES } from '../constants/roles.js';
import userRepository from '../repositories/userRepository.js';
import { AppError } from '../utils/AppError.js';

function sanitizeUser(user) {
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

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const user = await userRepository.create({
    name: normalizedName,
    email: normalizedEmail,
    passwordHash: hashedPassword,
    role: ROLES.USER,
    isActive: true,
  });

  return sanitizeUser(user);
}

export default {
  register,
};
