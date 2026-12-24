import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole } from '../../middleware/authorize.js';
import { getStats } from './dashboard.controller.js';

const router = Router();

router.get('/stats', authenticate, requireRole('ADMIN', 'VOLUNTEER'), getStats);

export default router;
