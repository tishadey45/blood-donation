import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole } from '../../middleware/authorize.js';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate.js';
import {
  confirm,
  create,
  getById,
  list,
  listPublic,
  remove,
  update,
  updateStatus,
} from './donation-request.controller.js';
import {
  confirmDonationRequestSchema,
  createDonationRequestSchema,
  donationRequestIdParamSchema,
  listDonationRequestsQuerySchema,
  publicDonationRequestsQuerySchema,
  updateDonationRequestSchema,
  updateDonationRequestStatusSchema,
} from './donation-request.validation.js';

const router = Router();

router.get('/public', validateQuery(publicDonationRequestsQuerySchema), listPublic);

router.post(
  '/',
  authenticate,
  requireRole('DONOR'),
  validateBody(createDonationRequestSchema),
  create,
);
router.get(
  '/',
  authenticate,
  validateQuery(listDonationRequestsQuerySchema),
  list,
);
router.get(
  '/:id',
  authenticate,
  validateParams(donationRequestIdParamSchema),
  getById,
);
router.patch(
  '/:id/confirm',
  authenticate,
  requireRole('DONOR'),
  validateParams(donationRequestIdParamSchema),
  validateBody(confirmDonationRequestSchema),
  confirm,
);
router.patch(
  '/:id/status',
  authenticate,
  requireRole('DONOR', 'VOLUNTEER', 'ADMIN'),
  validateParams(donationRequestIdParamSchema),
  validateBody(updateDonationRequestStatusSchema),
  updateStatus,
);
router.patch(
  '/:id',
  authenticate,
  requireRole('DONOR', 'ADMIN'),
  validateParams(donationRequestIdParamSchema),
  validateBody(updateDonationRequestSchema),
  update,
);
router.delete(
  '/:id',
  authenticate,
  requireRole('DONOR', 'ADMIN'),
  validateParams(donationRequestIdParamSchema),
  remove,
);

export default router;
