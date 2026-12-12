import { sendError } from '../utils/apiResponse.js';

function getDuplicateKeyMessage(err) {
  const keys = { ...err.keyPattern, ...err.keyValue };

  if (Object.hasOwn(keys, 'email')) {
    return 'Email is already registered';
  }

  if (Object.hasOwn(keys, 'eventCode')) {
    return 'Event code already exists';
  }

  if (Object.hasOwn(keys, 'userId') && Object.hasOwn(keys, 'key')) {
    return 'Duplicate booking request';
  }

  return 'Duplicate resource conflict';
}

function normalizeError(err) {
  if (err.code === 11000) {
    return {
      statusCode: 409,
      message: getDuplicateKeyMessage(err),
    };
  }

  if (err.name === 'CastError') {
    return {
      statusCode: 400,
      message: err.kind === 'ObjectId' ? 'Invalid identifier format' : 'Invalid parameter format',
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
