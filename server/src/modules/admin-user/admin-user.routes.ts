import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole } from '../../middleware/authorize.js';
import { validateBody, validateParams, validateQuery } from '../../middleware/validate.js';
import { listUsers, updateRole, updateStatus } from './admin-user.controller.js';
import {
  adminUserIdParamSchema,
  adminUserListQuerySchema,
  adminUserRoleUpdateSchema,
  adminUserStatusUpdateSchema,
} from './admin-user.validation.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/', validateQuery(adminUserListQuerySchema), listUsers);
router.patch(
  '/:id/status',
  validateParams(adminUserIdParamSchema),
  validateBody(adminUserStatusUpdateSchema),
  updateStatus,
);
router.patch(
  '/:id/role',
  validateParams(adminUserIdParamSchema),
  validateBody(adminUserRoleUpdateSchema),
  updateRole,
);

export default router;
