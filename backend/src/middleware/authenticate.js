import mongoose from 'mongoose';
import userRepository from '../repositories/userRepository.js';
import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';

/**
 * Authenticates requests using a JWT Bearer token and attaches the current database user.
 */
export async function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Access token is required', 401));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Access token is required', 401));
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    if (
      error.name === 'JsonWebTokenError' ||
      error.name === 'TokenExpiredError' ||
      error.name === 'NotBeforeError'
    ) {
      return next(new AppError('Invalid or expired token', 401));
    }

    return next(error);
  }

  const userId = payload?.sub;
  if (!userId || typeof userId !== 'string' || !mongoose.Types.ObjectId.isValid(userId)) {
    return next(new AppError('Invalid or expired token', 401));
  }

  try {
    const user = await userRepository.findById(userId);
    if (!user || !user.isActive) {
      return next(new AppError('Invalid or expired token', 401));
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
