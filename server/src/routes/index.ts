import { Router } from 'express';
import adminUserRoutes from '../modules/admin-user/admin-user.routes.js';
import authRoutes from '../modules/auth/auth.routes.js';
import dashboardRoutes from '../modules/dashboard/dashboard.routes.js';
import donationRequestRoutes from '../modules/donation-request/donation-request.routes.js';
import donorsRoutes from '../modules/donors/donors.routes.js';
import fundingRoutes from '../modules/funding/funding.routes.js';
import locationsRoutes from '../modules/locations/locations.routes.js';
import profileRoutes from '../modules/profile/profile.routes.js';

const router = Router();

router.use('/admin/users', adminUserRoutes);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/donation-requests', donationRequestRoutes);
router.use('/donors', donorsRoutes);
router.use('/funds', fundingRoutes);
router.use('/locations', locationsRoutes);
router.use('/', profileRoutes);

export default router;
