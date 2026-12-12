import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import { cancelBooking, getMyBookings } from '../controllers/bookingController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { bookingIdParamValidator } from '../validators/bookingValidators.js';

const router = Router();

router.get('/me', authenticate, authorize(ROLES.USER), getMyBookings);
router.post(
  '/:id/cancel',
  authenticate,
  authorize(ROLES.USER),
  bookingIdParamValidator,
  validateRequest,
  cancelBooking
);

export default router;
