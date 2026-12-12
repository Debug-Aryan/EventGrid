import { header, param } from 'express-validator';
import {
  eventIdParamValidator,
  rejectUnsupportedBodyFields,
  requiredNumberBody,
} from './eventValidators.js';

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

  requiredNumberBody('tickets', {
    integer: true,
    min: 1,
    message: 'tickets must be a whole number greater than or equal to 1',
  }),

  rejectUnsupportedBodyFields(['tickets']),
];

export const bookingIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid booking ID format'),
];
