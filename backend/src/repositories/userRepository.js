import User from '../models/User.js';

/**
 * Finds a user document by normalized email address.
 * @param {string} email
 */
export async function findByEmail(email) {
  return User.findOne({ email: email.trim().toLowerCase() });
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
  create,
};
