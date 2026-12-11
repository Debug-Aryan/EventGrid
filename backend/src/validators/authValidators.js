import { body } from 'express-validator';
import { PASSWORD_MIN_LENGTH } from '../constants/auth.js';

export const registerValidator = [
  body('name')
    .exists({ values: 'undefined' })
    .withMessage('Name is required')
    .bail()
    .isString()
    .withMessage('Name must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Name is required'),

  body('email')
    .exists({ values: 'undefined' })
    .withMessage('Email is required')
    .bail()
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .bail()
    .isEmail()
    .withMessage('Please provide a valid email address'),

  body('password')
    .exists({ values: 'undefined' })
    .withMessage('Password is required')
    .bail()
    .isString()
    .withMessage('Password must be a string')
    .bail()
    .notEmpty()
    .withMessage('Password is required')
    .bail()
    .isLength({ min: PASSWORD_MIN_LENGTH })
    .withMessage(`Password must be at least ${PASSWORD_MIN_LENGTH} characters long`),

  body('role').not().exists().withMessage('Role cannot be specified during registration'),
];
