import { Router } from 'express';
import { getEventDetails, listEvents, searchEvents } from '../controllers/eventController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { eventIdParamValidator, searchEventsValidator } from '../validators/eventValidators.js';

const router = Router();

router.get('/', listEvents);
router.get('/search', searchEventsValidator, validateRequest, searchEvents);
router.get('/:id', eventIdParamValidator, validateRequest, getEventDetails);

export default router;
