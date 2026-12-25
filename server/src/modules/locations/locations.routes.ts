import { Router } from 'express';
import { listLocations } from './locations.controller.js';

const router = Router();

router.get('/', listLocations);

export default router;
