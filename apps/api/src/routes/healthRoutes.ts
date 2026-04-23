import { Router } from 'express';

import { HealthController } from '../controllers/healthController.js';

export const healthRouter = Router();

/**
 * GET /api/health
 * Returns API liveness and service metadata.
 */
healthRouter.get('/', HealthController.check);
