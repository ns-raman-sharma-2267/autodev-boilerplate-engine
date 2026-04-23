import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';

import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { boilerplateRouter } from './routes/boilerplateRoutes.js';
import { healthRouter } from './routes/healthRoutes.js';
import { swaggerRouter } from './routes/swaggerRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(morgan('dev'));

  app.use('/api/health', healthRouter);
  app.use('/api/docs', swaggerRouter);
  app.use('/api/boilerplates', boilerplateRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
