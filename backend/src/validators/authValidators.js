import { body } from 'express-validator';
import { PASSWORD_MIN_LENGTH } from '../constants/auth.js';

function requiredStringField(field, label, { trim = true } = {}) {
  let chain = body(field)
    .exists({ values: 'undefined' })
    .withMessage(`${label} is required`)
    .bail()
    .isString()
    .withMessage(`${label} must be a string`)
    .bail();

  if (trim) {
    chain = chain.trim();
  }

  return chain.notEmpty().withMessage(`${label} is required`);
}

function emailField() {
  return requiredStringField('email', 'Email')
    .bail()
    .isEmail()
    .withMessage('Please provide a valid email address');
}

function disallowRoleField(action) {
  return body('role').not().exists().withMessage(`Role cannot be specified during ${action}`);
}

export const registerValidator = [
  requiredStringField('name', 'Name'),

  emailField(),

  requiredStringField('password', 'Password', { trim: false })
    .bail()
    .isLength({ min: PASSWORD_MIN_LENGTH })
    .withMessage(`Password must be at least ${PASSWORD_MIN_LENGTH} characters long`),

  disallowRoleField('registration'),
];

export const loginValidator = [
  emailField(),

  requiredStringField('password', 'Password', { trim: false }),

  disallowRoleField('login'),
];
