import User from '../models/User.js';
import { normalizeEmail } from '../utils/normalizeEmail.js';

function queryByEmail(email, { includePassword = false } = {}) {
  const query = User.findOne({ email: normalizeEmail(email) });
  return includePassword ? query.select('+passwordHash') : query;
}

/**
 * Finds a user document by normalized email address.
 * @param {string} email
 */
export async function findByEmail(email) {
  return queryByEmail(email);
}

/**
 * Finds a user document by normalized email address, including passwordHash.
 * @param {string} email
 */
export async function findByEmailWithPassword(email) {
  return queryByEmail(email, { includePassword: true });
}

/**
 * Finds a user document by ID.
 * @param {string} id
 */
export async function findById(id) {
  return User.findById(id);
}

/**
 * Creates a new user document in MongoDB.
 * @param {object} userData
 */
export async function create(userData) {
  return User.create(userData);
}

export default {
  findByEmail,
  findByEmailWithPassword,
  findById,
  create,
};
