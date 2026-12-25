import { Router } from 'express';
import { validateQuery } from '../../middleware/validate.js';
import { searchDonors } from './donors.controller.js';
import { donorSearchQuerySchema } from './donors.validation.js';

const router = Router();

router.get('/search', validateQuery(donorSearchQuerySchema), searchDonors);

export default router;
