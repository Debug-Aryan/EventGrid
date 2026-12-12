import { Router } from 'express';
import { isDatabaseConnected } from '../config/db.js';
import { sendError, sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/', (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Service is healthy',
    data: { status: 'ok' },
  });
});

router.get('/ready', (_req, res) => {
  if (!isDatabaseConnected()) {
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

export default router;
