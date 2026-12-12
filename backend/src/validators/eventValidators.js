import { param, query } from 'express-validator';
import { EVENT_CATEGORIES } from '../constants/events.js';

function optionalStringQuery(field, label) {
  return query(field).optional().isString().withMessage(`${label} must be a string`).bail().trim();
}

function optionalIsoDateQuery(field) {
  return query(field).optional().isISO8601({ strict: true }).withMessage(`Invalid ${field} format`);
}

function optionalNonNegativeNumberQuery(field) {
  return query(field)
    .optional()
    .isFloat({ min: 0 })
    .withMessage(`${field} must be a non-negative number`);
}

export const searchEventsValidator = [
  optionalStringQuery('name', 'Name'),

  optionalStringQuery('venue', 'Venue'),

  optionalStringQuery('category', 'Category')
    .bail()
    .isIn(Object.values(EVENT_CATEGORIES))
    .withMessage('Invalid event category'),

  optionalIsoDateQuery('startDate'),

  optionalIsoDateQuery('endDate')
    .bail()
    .custom((endDate, { req }) => {
      const { startDate } = req.query;
      if (startDate && !Number.isNaN(Date.parse(startDate))) {
        if (new Date(startDate) > new Date(endDate)) {
          throw new Error('startDate cannot be after endDate');
        }
      }
      return true;
    }),

  optionalNonNegativeNumberQuery('minPrice'),

  optionalNonNegativeNumberQuery('maxPrice')
    .bail()
    .custom((maxPrice, { req }) => {
      const { minPrice } = req.query;
      if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
        if (Number(minPrice) > Number(maxPrice)) {
          throw new Error('minPrice cannot be greater than maxPrice');
        }
      }
      return true;
    }),
];

export const eventIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid event ID format'),
];
