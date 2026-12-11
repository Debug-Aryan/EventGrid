import mongoose from 'mongoose';
import userRepository from '../repositories/userRepository.js';
import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';

const MISSING_TOKEN_MESSAGE = 'Access token is required';
const INVALID_TOKEN_MESSAGE = 'Invalid or expired token';
const BEARER_PREFIX = 'Bearer ';
const JWT_ERROR_NAMES = new Set(['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError']);

function extractBearerToken(authHeader) {
  if (typeof authHeader !== 'string' || !authHeader.startsWith(BEARER_PREFIX)) {
    return null;
  }

  const token = authHeader.slice(BEARER_PREFIX.length).trim();
  return token || null;
}

function verifyAndValidatePayload(token) {
  let payload;

  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    if (JWT_ERROR_NAMES.has(error.name)) {
      throw new AppError(INVALID_TOKEN_MESSAGE, 401);
    }

    throw error;
  }

  const userId = payload?.sub;
  if (typeof userId !== 'string' || !mongoose.Types.ObjectId.isValid(userId)) {
    throw new AppError(INVALID_TOKEN_MESSAGE, 401);
  }

  return payload;
}

function toAuthenticatedUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
  };
}

/**
 * Authenticates requests using a JWT Bearer token and attaches the current database user.
 */
export async function authenticate(req, _res, next) {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      return next(new AppError(MISSING_TOKEN_MESSAGE, 401));
    }

    const payload = verifyAndValidatePayload(token);
    const user = await userRepository.findById(payload.sub);

    if (!user || !user.isActive) {
      return next(new AppError(INVALID_TOKEN_MESSAGE, 401));
    }

    req.user = toAuthenticatedUser(user);
    return next();
  } catch (error) {
    return next(error);
  }
}
