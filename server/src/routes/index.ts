import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import donationRequestRoutes from '../modules/donation-request/donation-request.routes.js';
import profileRoutes from '../modules/profile/profile.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/donation-requests', donationRequestRoutes);
router.use('/', profileRoutes);

export default router;
