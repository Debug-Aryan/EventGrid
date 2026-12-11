import { Router } from 'express';
import { register } from '../controllers/authController.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { registerValidator } from '../validators/authValidators.js';

const router = Router();

router.post('/register', registerValidator, validateRequest, register);

export default router;

