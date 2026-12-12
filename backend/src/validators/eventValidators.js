import { body, param, query } from 'express-validator';
import { EVENT_CATEGORIES } from '../constants/events.js';

const CATEGORY_VALUES = Object.values(EVENT_CATEGORIES);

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
    .isIn(CATEGORY_VALUES)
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

const PROTECTED_EVENT_FIELDS = [
  'adminStatus',
  'availableSeats',
  'cancellationReason',
  'cancelledAt',
  '_id',
  'id',
  'createdAt',
  'updatedAt',
];

const UPDATABLE_EVENT_FIELDS = [
  'name',
  'description',
  'venue',
  'category',
  'startTime',
  'endTime',
  'ticketPrice',
  'totalSeats',
];

function requiredStringBody(field, label) {
  return body(field)
    .exists({ values: 'undefined' })
    .withMessage(`${label} is required`)
    .bail()
    .isString()
    .withMessage(`${label} must be a string`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`);
}

function requiredIsoDateBody(field) {
  return body(field)
    .exists({ values: 'undefined' })
    .withMessage(`${field} is required`)
    .bail()
    .isString()
    .withMessage(`${field} must be a valid ISO 8601 date`)
    .bail()
    .isISO8601({ strict: true })
    .withMessage(`${field} must be a valid ISO 8601 date`);
}

function isValidStrictNumber(value, { integer = false, min = 0 }) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return false;
  }
  if (integer && !Number.isInteger(value)) {
    return false;
  }
  return value >= min;
}

export function requiredNumberBody(field, { integer = false, min = 0, message }) {
  return body(field)
    .exists({ values: 'undefined' })
    .withMessage(`${field} is required`)
    .bail()
    .custom((value) => isValidStrictNumber(value, { integer, min }))
    .withMessage(message);
}

function ensureFutureStartTime(startTime) {
  if (new Date(startTime) <= new Date()) {
    throw new Error('startTime must be in the future');
  }
  return true;
}

function ensureEndAfterStart(endTime, { req }) {
  const { startTime } = req.body;
  if (typeof startTime === 'string' && !Number.isNaN(Date.parse(startTime))) {
    if (new Date(endTime) <= new Date(startTime)) {
      throw new Error('endTime must be after startTime');
    }
  }
  return true;
}

export const createEventValidator = [
  requiredStringBody('eventCode', 'eventCode'),
  requiredStringBody('name', 'name'),

  body('description')
    .optional()
    .isString()
    .withMessage('description must be a string')
    .bail()
    .trim(),

  requiredStringBody('venue', 'venue'),

  requiredStringBody('category', 'category')
    .bail()
    .isIn(CATEGORY_VALUES)
    .withMessage('Invalid event category'),

  requiredIsoDateBody('startTime').bail().custom(ensureFutureStartTime),

  requiredIsoDateBody('endTime').bail().custom(ensureEndAfterStart),

  requiredNumberBody('ticketPrice', {
    min: 0,
    message: 'ticketPrice must be a non-negative number',
  }),

  requiredNumberBody('totalSeats', {
    integer: true,
    min: 1,
    message: 'totalSeats must be an integer greater than or equal to 1',
  }),

  ...PROTECTED_EVENT_FIELDS.map((field) =>
    body(field).not().exists().withMessage(`${field} cannot be specified during event creation`)
  ),
];

function optionalStrictNumberBody(field, { integer = false, min = 0, message }) {
  return body(field)
    .optional()
    .custom((value) => isValidStrictNumber(value, { integer, min }))
    .withMessage(message);
}

function optionalStringBody(field, { allowEmpty = false } = {}) {
  const chain = body(field)
    .optional()
    .isString()
    .withMessage(`${field} must be a string`)
    .bail()
    .trim();

  return allowEmpty ? chain : chain.notEmpty().withMessage(`${field} cannot be empty`);
}

function optionalIsoDateBody(field) {
  return body(field)
    .optional()
    .isString()
    .withMessage(`${field} must be a valid ISO 8601 date`)
    .bail()
    .isISO8601({ strict: true })
    .withMessage(`${field} must be a valid ISO 8601 date`);
}

function ensureHasUpdateFields(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Request body must be a non-empty JSON object');
  }

  const hasKnownField = [...UPDATABLE_EVENT_FIELDS, ...PROTECTED_EVENT_FIELDS].some(
    (field) => value[field] !== undefined
  );

  if (!hasKnownField) {
    throw new Error('At least one updatable field is required');
  }

  return true;
}

export const updateEventValidator = [
  ...eventIdParamValidator,

  body().custom(ensureHasUpdateFields),

  optionalStringBody('name'),
  optionalStringBody('description', { allowEmpty: true }),
  optionalStringBody('venue'),

  body('category')
    .optional()
    .isString()
    .withMessage('Invalid event category')
    .bail()
    .trim()
    .isIn(CATEGORY_VALUES)
    .withMessage('Invalid event category'),

  optionalIsoDateBody('startTime').bail().custom(ensureFutureStartTime),
  optionalIsoDateBody('endTime').bail().custom(ensureEndAfterStart),

  optionalStrictNumberBody('ticketPrice', {
    min: 0,
    message: 'ticketPrice must be a non-negative number',
  }),

  optionalStrictNumberBody('totalSeats', {
    integer: true,
    min: 1,
    message: 'totalSeats must be an integer greater than or equal to 1',
  }),

  ...PROTECTED_EVENT_FIELDS.map((field) =>
    body(field).not().exists().withMessage(`${field} cannot be updated directly`)
  ),
];

export function rejectUnsupportedBodyFields(allowedFields) {
  const allowedSet = new Set(allowedFields);

  return body().custom((value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Request body must be a JSON object');
    }

    const unexpectedFields = Object.keys(value).filter((key) => !allowedSet.has(key));
    if (unexpectedFields.length > 0) {
      throw new Error(`Unsupported fields: ${unexpectedFields.join(', ')}`);
    }

    return true;
  });
}

export const addSeatsValidator = [
  ...eventIdParamValidator,

  requiredNumberBody('additionalSeats', {
    integer: true,
    min: 1,
    message: 'additionalSeats must be an integer greater than or equal to 1',
  }),

  rejectUnsupportedBodyFields(['additionalSeats']),
];

export const cancelEventValidator = [
  ...eventIdParamValidator,

  requiredStringBody('cancellationReason', 'cancellationReason'),

  rejectUnsupportedBodyFields(['cancellationReason']),
];
