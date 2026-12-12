import eventService from '../services/eventService.js';
import { sendSuccess } from '../utils/apiResponse.js';

/**
 * Handles GET /api/events requests.
 */
export async function listEvents(_req, res, next) {
  try {
    const events = await eventService.listEvents();

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Events retrieved successfully',
      data: { events },
    });
  } catch (error) {
    return next(error);
  }
}
