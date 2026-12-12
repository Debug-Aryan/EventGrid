import { AppError } from '../utils/AppError.js';
import { sendError } from '../utils/apiResponse.js';

const DUPLICATE_KEY_RULES = [
  { fields: ['email'], message: 'Email is already registered' },
  { fields: ['eventCode'], message: 'Event code already exists' },
  { fields: ['userId', 'key'], message: 'Duplicate booking request' },
];

const GENERIC_DUPLICATE_KEY_MESSAGE = 'Duplicate resource conflict';

function extractDuplicateFields(err) {
  return new Set([...Object.keys(err.keyPattern || {}), ...Object.keys(err.keyValue || {})]);
}

function normalizeDuplicateKeyError(err) {
  const duplicateFields = extractDuplicateFields(err);
  const matchedRule = DUPLICATE_KEY_RULES.find(({ fields }) =>
    fields.every((field) => duplicateFields.has(field))
  );

  return {
    statusCode: 409,
    message: matchedRule ? matchedRule.message : GENERIC_DUPLICATE_KEY_MESSAGE,
  };
}

function normalizeCastError(err) {
  return {
    statusCode: 400,
    message: err.kind === 'ObjectId' ? 'Invalid identifier format' : 'Invalid parameter format',
  };
}

function normalizeValidationError(err) {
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

function normalizeError(err) {
  if (err.code === 11000) {
    return normalizeDuplicateKeyError(err);
  }

  if (err.name === 'CastError') {
    return normalizeCastError(err);
  }

  if (err.name === 'ValidationError') {
    return normalizeValidationError(err);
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
 * Forwards unmatched routes as operational 404 errors to errorHandler.
 */
export function notFoundHandler(_req, _res, next) {
  return next(new AppError('Route not found', 404));
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  return sendError(res, normalizeError(err));
}
