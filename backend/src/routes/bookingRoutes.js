import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import { getMyBookings } from '../controllers/bookingController.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';

const router = Router();

router.get('/me', authenticate, authorize(ROLES.USER), getMyBookings);

export default router;
