import jwt from 'jsonwebtoken';
import env from '../config/env.js';

function getJwtSecret() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return env.jwtSecret;
}

/**
 * Signs an access JWT for an authenticated user.
 * @param {{ userId: string, role: string }} payload
 */
export function signAccessToken({ userId, role }) {
  return jwt.sign(
    {
      sub: userId,
      role,
    },
    getJwtSecret(),
    { expiresIn: env.jwtExpiresIn }
  );
}

/**
 * Verifies an access JWT and returns its decoded payload.
 * @param {string} token
 */
export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret());
}
