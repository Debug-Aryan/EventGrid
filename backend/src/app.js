import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import mongoose from 'mongoose';
import env from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import { sendError, sendSuccess } from './utils/apiResponse.js';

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

function isWriteRequest(req) {
  return req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS';
}

export function createApp({
  enableRateLimit = env.nodeEnv !== 'test',
  rateLimitWindowMs = env.rateLimitWindowMs,
  authRateLimitMax = env.authRateLimitMax,
  writeRateLimitMax = env.writeRateLimitMax,
} = {}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Service is healthy',
      data: { status: 'ok' },
    });
  });

  app.get('/api/health/ready', (_req, res) => {
    const isConnected = mongoose.connection.readyState === 1;
    if (!isConnected) {
      return sendError(res, {
        statusCode: 503,
        message: 'Service is not ready',
        data: { status: 'not_ready', database: 'disconnected' },
      });
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Service is ready',
      data: { status: 'ready', database: 'connected' },
    });
  });

  if (enableRateLimit) {
    const authLimiter = createRateLimiter({
      windowMs: rateLimitWindowMs,
      limit: authRateLimitMax,
    });
    const writeLimiter = createRateLimiter({
      windowMs: rateLimitWindowMs,
      limit: writeRateLimitMax,
      skip: (req) => !isWriteRequest(req),
    });

    app.use('/api/auth', authLimiter, authRoutes);
    app.use('/api/bookings', writeLimiter, bookingRoutes);
    app.use('/api/events', writeLimiter, eventRoutes);
  } else {
    app.use('/api/auth', authRoutes);
    app.use('/api/bookings', bookingRoutes);
    app.use('/api/events', eventRoutes);
  }

  app.use('/api/admin', adminRoutes);

  app.use((_req, res) => {
    res.status(404).json({ message: 'Route not found' });
  });

  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
