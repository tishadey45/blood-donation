import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateBody } from '../../middleware/validate.js';
import { getMe, updateMyProfile } from './profile.controller.js';
import { profileUpdateSchema } from './profile.validation.js';

const router = Router();

router.get('/me', authenticate, getMe);
router.put('/me/profile', authenticate, validateBody(profileUpdateSchema), updateMyProfile);

export default router;
