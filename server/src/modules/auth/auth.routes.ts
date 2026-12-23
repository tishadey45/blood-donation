import { Router } from 'express';
import { validateBody } from '../../middleware/validate.js';
import { register } from './auth.controller.js';
import { registerSchema } from './auth.validation.js';

const router = Router();

router.post('/register', validateBody(registerSchema), register);

export default router;
