import { ROLES } from '../constants/roles.js';
import { AppError } from '../utils/AppError.js';

const VALID_ROLES = new Set(Object.values(ROLES));

/**
 * Authorizes authenticated requests whose current database role is in allowedRoles.
 * @param {...(string|string[])} allowedRoles
 */
export function authorize(...allowedRoles) {
  const roles = allowedRoles.flat();
  const hasValidRoles =
    roles.length > 0 && roles.every((role) => typeof role === 'string' && VALID_ROLES.has(role));

  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }

    if (!hasValidRoles) {
      return next(new AppError('Invalid role configuration', 500));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError('Forbidden: insufficient permissions', 403));
    }

    return next();
  };
}
