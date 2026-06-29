import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import { config } from './config/env.js';
import { apiLimiter } from './middleware/rateLimit.middleware.js';
import { notFound, errorHandler } from './middleware/error.middleware.js';
import authRoutes from './routes/auth.routes.js';
import subscriptionRoutes from './routes/subscription.routes.js';

/**
 * Builds and returns the configured Express application. Kept separate from
 * server bootstrap so it can be imported directly in tests without binding
 * to a port.
 */
export function createApp() {
  const app = express();

  // Trust the first proxy hop (needed for secure cookies + correct IPs behind
  // load balancers / platforms like Render, Railway, Heroku).
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: config.clientUrl,
      credentials: true, // allow the browser to send/receive auth cookies
    })
  );
  app.use(express.json({ limit: '10kb' }));
  app.use(express.urlencoded({ extended: true, limit: '10kb' }));
  app.use(cookieParser());
  app.use(morgan(config.isProd ? 'combined' : 'dev'));

  // Health check (used by uptime monitors / orchestrators).
  app.get('/api/health', (_req, res) =>
    res.json({ success: true, status: 'ok', uptime: process.uptime() })
  );

  app.use('/api', apiLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/subscriptions', subscriptionRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
