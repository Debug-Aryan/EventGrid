import bookingService from '../services/bookingService.js';
import { sendSuccess } from '../utils/apiResponse.js';

/**
 * Handles POST /api/events/:id/book requests.
 */
export async function bookTickets(req, res, next) {
  try {
    const result = await bookingService.bookTickets({
      userId: req.user.id,
      eventId: req.params.id,
      tickets: req.body.tickets,
      idempotencyKey: req.get('Idempotency-Key'),
    });

    return sendSuccess(res, {
      statusCode: result.statusCode,
      message: result.body.message,
      data: result.body.data,
    });
  } catch (error) {
    return next(error);
  }
}
