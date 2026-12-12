import { Router } from 'express';
import { listEvents, searchEvents } from '../controllers/eventController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { searchEventsValidator } from '../validators/eventValidators.js';

const router = Router();

router.get('/', listEvents);
router.get('/search', searchEventsValidator, validateRequest, searchEvents);

export default router;
