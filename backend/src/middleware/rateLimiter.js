import { rateLimit } from 'express-rate-limit';
import { sendError } from '../utils/apiResponse.js';

const SAFE_HTTP_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function createRateLimiter({ windowMs, limit, skip }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    skip,
    handler: (_req, res) => {
      sendError(res, {
        statusCode: 429,
        message: 'Too many requests, please try again later',
      });
    },
  });
}

/**
 * Creates authentication and write-route rate limiters when enabled.
 * Returns empty middleware arrays when disabled (e.g. isolated default test app).
 */
export function createRateLimiters({
  enableRateLimit,
  rateLimitWindowMs,
  authRateLimitMax,
  writeRateLimitMax,
}) {
  if (!enableRateLimit) {
    return { authMiddleware: [], writeMiddleware: [] };
  }

  return {
    authMiddleware: [
      createRateLimiter({
        windowMs: rateLimitWindowMs,
        limit: authRateLimitMax,
      }),
    ],
    writeMiddleware: [
      createRateLimiter({
        windowMs: rateLimitWindowMs,
        limit: writeRateLimitMax,
        skip: (req) => SAFE_HTTP_METHODS.has(req.method),
      }),
    ],
  };
}
