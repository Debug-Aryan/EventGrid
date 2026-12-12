import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import { bookTickets } from '../controllers/bookingController.js';
import {
  addSeats,
  cancelEvent,
  createEvent,
  deleteEvent,
  getEventDetails,
  listEvents,
  searchEvents,
  updateEvent,
} from '../controllers/eventController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { bookTicketsValidator } from '../validators/bookingValidators.js';
import {
  addSeatsValidator,
  cancelEventValidator,
  createEventValidator,
  eventIdParamValidator,
  searchEventsValidator,
  updateEventValidator,
} from '../validators/eventValidators.js';

const router = Router();

router.get('/', listEvents);
router.post(
  '/',
  authenticate,
  authorize(ROLES.ADMIN),
  createEventValidator,
  validateRequest,
  createEvent
);
router.get('/search', searchEventsValidator, validateRequest, searchEvents);
router.get('/:id', eventIdParamValidator, validateRequest, getEventDetails);
router.put(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  updateEventValidator,
  validateRequest,
  updateEvent
);
router.post(
  '/:id/add-seats',
  authenticate,
  authorize(ROLES.ADMIN),
  addSeatsValidator,
  validateRequest,
  addSeats
);
router.post(
  '/:id/cancel',
  authenticate,
  authorize(ROLES.ADMIN),
  cancelEventValidator,
  validateRequest,
  cancelEvent
);
router.post(
  '/:id/book',
  authenticate,
  authorize(ROLES.USER),
  bookTicketsValidator,
  validateRequest,
  bookTickets
);
router.delete(
  '/:id',
  authenticate,
  authorize(ROLES.ADMIN),
  eventIdParamValidator,
  validateRequest,
  deleteEvent
);

export default router;
