import { ROLES } from '../constants/roles.js';
import { AppError } from '../utils/AppError.js';

const VALID_ROLES = new Set(Object.values(ROLES));
const UNAUTHENTICATED_MESSAGE = 'Authentication required';
const INVALID_CONFIG_MESSAGE = 'Invalid role configuration';
const FORBIDDEN_MESSAGE = 'Forbidden: insufficient permissions';

function resolveAllowedRoles(allowedRoles) {
  const roles = allowedRoles.flat();
  const isValid =
    roles.length > 0 && roles.every((role) => typeof role === 'string' && VALID_ROLES.has(role));

  return isValid ? new Set(roles) : null;
}

/**
 * Authorizes authenticated requests whose current database role is in allowedRoles.
 * @param {...(string|string[])} allowedRoles
 */
export function authorize(...allowedRoles) {
  const permittedRoles = resolveAllowedRoles(allowedRoles);

  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError(UNAUTHENTICATED_MESSAGE, 401));
    }

    if (!permittedRoles) {
      return next(new AppError(INVALID_CONFIG_MESSAGE, 500));
    }

    if (!permittedRoles.has(req.user.role)) {
      return next(new AppError(FORBIDDEN_MESSAGE, 403));
    }

    return next();
  };
}
