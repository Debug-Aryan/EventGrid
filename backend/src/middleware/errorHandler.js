import { sendError } from '../utils/apiResponse.js';

function normalizeError(err) {
  if (err.code === 11000) {
    const message = err.keyPattern?.eventCode
      ? 'Event code already exists'
      : 'Email is already registered';

    return {
      statusCode: 409,
      message,
    };
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((validationErr) => ({
      field: validationErr.path,
      message: validationErr.message,
    }));

    return {
      statusCode: 400,
      message: errors[0]?.message || 'Validation failed',
      errors,
    };
  }

  if (err.type === 'entity.parse.failed') {
    return {
      statusCode: 400,
      message: 'Invalid JSON payload',
    };
  }

  return {
    statusCode: err.statusCode || 500,
    message: err.isOperational ? err.message : 'Internal server error',
    errors: err.errors,
  };
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  return sendError(res, normalizeError(err));
}
