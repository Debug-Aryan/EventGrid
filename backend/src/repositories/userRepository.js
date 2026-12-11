import User from '../models/User.js';

/**
 * Finds a user document by normalized email address.
 * @param {string} email
 */
export async function findByEmail(email) {
  return User.findOne({ email: email.trim().toLowerCase() });
}

/**
 * Finds a user document by normalized email address, including passwordHash.
 * @param {string} email
 */
export async function findByEmailWithPassword(email) {
  return User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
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
  create,
};
