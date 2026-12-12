import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import env from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createRateLimiters } from './middleware/rateLimiter.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import { sendError } from './utils/apiResponse.js';

/**
 * Builds an Express application with centralized security headers, rate limiting, and routes.
 */
export function createApp({
  enableRateLimit = env.nodeEnv !== 'test',
  rateLimitWindowMs = env.rateLimitWindowMs,
  authRateLimitMax = env.authRateLimitMax,
  writeRateLimitMax = env.writeRateLimitMax,
} = {}) {
  const app = express();
  const { authMiddleware, writeMiddleware } = createRateLimiters({
    enableRateLimit,
    rateLimitWindowMs,
    authRateLimitMax,
    writeRateLimitMax,
  });

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json());

  app.use('/api/health', healthRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/auth', ...authMiddleware, authRoutes);
  app.use('/api/bookings', ...writeMiddleware, bookingRoutes);
  app.use('/api/events', ...writeMiddleware, eventRoutes);

  app.use((_req, res) => {
    return sendError(res, {
      statusCode: 404,
      message: 'Route not found',
    });
  });

  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
