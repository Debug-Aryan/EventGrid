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

/**
 * Handles GET /api/admin/events requests.
 */
export async function listAdminEvents(_req, res, next) {
  try {
    const events = await eventService.listAdminEvents();

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Admin events retrieved successfully',
      data: { events },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles GET /api/events/search requests.
 */
export async function searchEvents(req, res, next) {
  try {
    const { name, venue, category, startDate, endDate, minPrice, maxPrice } = req.query;
    const events = await eventService.searchEvents({
      name,
      venue,
      category,
      startDate,
      endDate,
      minPrice,
      maxPrice,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Events retrieved successfully',
      data: { events },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles GET /api/events/:id requests.
 */
export async function getEventDetails(req, res, next) {
  try {
    const event = await eventService.getEventById(req.params.id);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event details retrieved successfully',
      data: { event },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles POST /api/events requests.
 */
export async function createEvent(req, res, next) {
  try {
    const {
      eventCode,
      name,
      description,
      venue,
      category,
      startTime,
      endTime,
      ticketPrice,
      totalSeats,
    } = req.body;

    const event = await eventService.createEvent({
      eventCode,
      name,
      description,
      venue,
      category,
      startTime,
      endTime,
      ticketPrice,
      totalSeats,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Event created successfully',
      data: { event },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles PUT /api/events/:id requests.
 */
export async function updateEvent(req, res, next) {
  try {
    const { name, description, venue, category, startTime, endTime, ticketPrice, totalSeats } =
      req.body;

    const event = await eventService.updateEvent(req.params.id, {
      name,
      description,
      venue,
      category,
      startTime,
      endTime,
      ticketPrice,
      totalSeats,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event updated successfully',
      data: { event },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles POST /api/events/:id/add-seats requests.
 */
export async function addSeats(req, res, next) {
  try {
    const event = await eventService.addSeats(req.params.id, req.body.additionalSeats);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event seats added successfully',
      data: { event },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles POST /api/events/:id/cancel requests.
 */
export async function cancelEvent(req, res, next) {
  try {
    const event = await eventService.cancelEvent(req.params.id, req.body.cancellationReason);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event cancelled successfully',
      data: { event },
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Handles DELETE /api/events/:id requests.
 */
export async function deleteEvent(req, res, next) {
  try {
    await eventService.deleteEvent(req.params.id);

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Event deleted successfully',
      data: null,
    });
  } catch (error) {
    return next(error);
  }
}
