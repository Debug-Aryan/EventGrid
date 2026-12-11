import { validationResult } from 'express-validator';
import { AppError } from '../utils/AppError.js';

/**
 * Validates incoming request fields and forwards a 400 AppError on failure.
 */
export function validateRequest(req, _res, next) {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const errors = result.array().map((error) => ({
      field: error.path,
      message: error.msg,
    }));

    return next(new AppError(errors[0].message, 400, errors));
  }

  return next();
}
