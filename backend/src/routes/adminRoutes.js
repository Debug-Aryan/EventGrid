import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import { getEventBookings } from '../controllers/bookingController.js';
import { listAdminEvents } from '../controllers/eventController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { eventIdParamValidator } from '../validators/eventValidators.js';

const router = Router();

router.get('/events', authenticate, authorize(ROLES.ADMIN), listAdminEvents);

router.get(
  '/events/:id/bookings',
  authenticate,
  authorize(ROLES.ADMIN),
  eventIdParamValidator,
  validateRequest,
  getEventBookings
);

export default router;
