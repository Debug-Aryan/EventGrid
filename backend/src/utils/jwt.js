import jwt from 'jsonwebtoken';
import env from '../config/env.js';

/**
 * Signs an access JWT for an authenticated user.
 * @param {{ userId: string, role: string }} payload
 */
export function signAccessToken({ userId, role }) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    {
      sub: userId,
      role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

/**
 * Verifies an access JWT and returns its decoded payload.
 * @param {string} token
 */
export function verifyAccessToken(token) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.verify(token, env.jwtSecret);
}
