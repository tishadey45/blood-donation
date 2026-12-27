import express, { Router, type Request } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { createRateLimiter } from '../../middleware/rate-limit.js';
import { validateBody, validateQuery } from '../../middleware/validate.js';
import { paginationQuerySchema } from '../../lib/pagination.js';
import {
  createFunding,
  getSummary,
  handleSslCommerzIpn,
  listFunds,
  verifyFunding,
} from './funding.controller.js';
import {
  createFundingSchema,
  sslCommerzIpnSchema,
  verifyFundingSchema,
} from './funding.validation.js';

const router = Router();

function clientIp(req: Request): string {
  return req.ip ?? req.socket.remoteAddress ?? 'unknown';
}

const ipnRateLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 300,
  keyGenerator: clientIp,
  message: 'Too many payment callback requests',
});

const verificationRateLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 60,
  keyGenerator: (req) => (req.auth ? `user:${req.auth.id}` : `ip:${clientIp(req)}`),
  message: 'Too many payment verification requests',
});

router.get('/summary', authenticate, getSummary);
router.get('/', authenticate, validateQuery(paginationQuerySchema), listFunds);
router.post('/give', authenticate, validateBody(createFundingSchema), createFunding);
router.post(
  '/verify',
  authenticate,
  verificationRateLimiter,
  validateBody(verifyFundingSchema),
  verifyFunding,
);
router.post(
  '/sslcommerz/ipn',
  ipnRateLimiter,
  express.urlencoded({ extended: false, limit: '100kb' }),
  validateBody(sslCommerzIpnSchema),
  handleSslCommerzIpn,
);

export default router;
