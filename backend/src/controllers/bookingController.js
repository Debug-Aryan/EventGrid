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

/**
 * Handles GET /api/bookings/me requests.
 */
export async function getMyBookings(req, res, next) {
  try {
    const bookings = await bookingService.getMyBookings(req.user.id);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Bookings retrieved successfully',
      data: { bookings },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles POST /api/bookings/:id/cancel requests.
 */
export async function cancelBooking(req, res, next) {
  try {
    const booking = await bookingService.cancelBooking({
      bookingId: req.params.id,
      userId: req.user.id,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Booking cancelled successfully',
      data: { booking },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles GET /api/admin/events/:id/bookings requests.
 */
export async function getEventBookings(req, res, next) {
  try {
    const bookings = await bookingService.getEventBookingsForAdmin(req.params.id);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event bookings retrieved successfully',
      data: { bookings },
    });
  } catch (error) {
    return next(error);
  }
}
