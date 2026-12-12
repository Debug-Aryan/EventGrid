import { body, header } from 'express-validator';
import { eventIdParamValidator } from './eventValidators.js';

export const bookTicketsValidator = [
  ...eventIdParamValidator,

  header('Idempotency-Key')
    .exists({ values: 'undefined' })
    .withMessage('Idempotency-Key header is required')
    .bail()
    .isString()
    .withMessage('Idempotency-Key header must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Idempotency-Key header is required'),

  body('tickets')
    .exists({ values: 'undefined' })
    .withMessage('tickets is required')
    .bail()
    .custom((value) => typeof value === 'number' && Number.isInteger(value) && value >= 1)
    .withMessage('tickets must be a whole number greater than or equal to 1'),

  body().custom((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Request body must be a JSON object');
    }

    const unexpectedFields = Object.keys(value).filter((key) => key !== 'tickets');
    if (unexpectedFields.length > 0) {
      throw new Error(`Unsupported fields: ${unexpectedFields.join(', ')}`);
    }

    return true;
  }),
];
