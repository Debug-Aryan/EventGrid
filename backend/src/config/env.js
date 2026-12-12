import 'dotenv/config';

function parsePositiveNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Parses CORS_ORIGIN into a normalized origin string or list of origin strings.
 * Strips trailing slashes and supports comma-separated origins for multi-environment hosting.
 * @param {string | undefined} rawOrigin
 * @returns {string | string[]}
 */
export function parseCorsOrigin(rawOrigin) {
  const origins = String(rawOrigin || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (origins.length === 0) {
    return 'http://localhost:5173';
  }

  return origins.length === 1 ? origins[0] : origins;
}

const env = {
  port: parsePositiveNumber(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
  corsOrigin: parseCorsOrigin(process.env.CORS_ORIGIN),
  jwtSecret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'test' ? 'test-jwt-secret' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  rateLimitWindowMs: parsePositiveNumber(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
  authRateLimitMax: parsePositiveNumber(process.env.AUTH_RATE_LIMIT_MAX, 10),
  writeRateLimitMax: parsePositiveNumber(process.env.WRITE_RATE_LIMIT_MAX, 60),
};

/**
 * Validates required environment variables for production startup without exposing secret values.
 * @param {{ nodeEnv?: string, mongodbUri?: string, jwtSecret?: string }} [config]
 */
export function validateProductionEnv({
  nodeEnv = env.nodeEnv,
  mongodbUri = env.mongodbUri,
  jwtSecret = env.jwtSecret,
} = {}) {
  if (nodeEnv !== 'production') {
    return;
  }

  if (typeof mongodbUri !== 'string' || !mongodbUri.trim()) {
    throw new Error('MONGODB_URI must be configured in production mode.');
  }

  if (typeof jwtSecret !== 'string' || !jwtSecret.trim()) {
    throw new Error('JWT_SECRET must be configured in production mode.');
  }
}

export function getAdminConfig() {
  return {
    name: process.env.ADMIN_NAME || '',
    email: process.env.ADMIN_EMAIL || '',
    password: process.env.ADMIN_PASSWORD || '',
  };
}

export default env;
