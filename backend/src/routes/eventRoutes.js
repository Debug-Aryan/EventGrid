import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  createEvent,
  getEventDetails,
  listEvents,
  searchEvents,
  updateEvent,
} from '../controllers/eventController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import {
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

export default router;
