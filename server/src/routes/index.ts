import { Router, type Express } from 'express';
import { healthRouter } from './health.js';

export function registerRoutes(app: Express): void {
  app.use('/healthz', healthRouter);

  const apiV1Router = Router();
  app.use('/api/v1', apiV1Router);
}
