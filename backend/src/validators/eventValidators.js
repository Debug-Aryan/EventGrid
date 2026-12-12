import { query } from 'express-validator';
import { EVENT_CATEGORIES } from '../constants/events.js';

export const searchEventsValidator = [
  query('name').optional().isString().withMessage('Name must be a string').bail().trim(),

  query('venue').optional().isString().withMessage('Venue must be a string').bail().trim(),

  query('category')
    .optional()
    .isString()
    .withMessage('Category must be a string')
    .bail()
    .trim()
    .isIn(Object.values(EVENT_CATEGORIES))
    .withMessage('Invalid event category'),

  query('startDate').optional().isISO8601({ strict: true }).withMessage('Invalid startDate format'),

  query('endDate')
    .optional()
    .isISO8601({ strict: true })
    .withMessage('Invalid endDate format')
    .bail()
    .custom((endDate, { req }) => {
      if (req.query.startDate && !Number.isNaN(Date.parse(req.query.startDate))) {
        if (new Date(req.query.startDate) > new Date(endDate)) {
          throw new Error('startDate cannot be after endDate');
        }
      }
      return true;
    }),

  query('minPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('minPrice must be a non-negative number'),

  query('maxPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('maxPrice must be a non-negative number')
    .bail()
    .custom((maxPrice, { req }) => {
      if (req.query.minPrice !== undefined && !Number.isNaN(Number(req.query.minPrice))) {
        if (Number(req.query.minPrice) > Number(maxPrice)) {
          throw new Error('minPrice cannot be greater than maxPrice');
        }
      }
      return true;
    }),
];
