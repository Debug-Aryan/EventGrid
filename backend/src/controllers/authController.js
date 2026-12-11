import authService from '../services/authService.js';
import { sendSuccess } from '../utils/apiResponse.js';

/**
 * Handles POST /api/auth/register requests.
 */
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    const user = await authService.register({ name, email, password });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'User registered successfully',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
}

