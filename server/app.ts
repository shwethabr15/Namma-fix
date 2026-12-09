import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { getDatabaseStatus } from './config/db.ts';
import { env } from './config/env.ts';
import { errorHandler } from './middleware/errorHandler.ts';
import { apiRateLimiter } from './middleware/rateLimiter.ts';
import { UPLOADS_DIR } from './middleware/upload.ts';
import analyticsRoutes from './routes/analyticsRoutes.ts';
import authRoutes from './routes/authRoutes.ts';
import categoryRoutes from './routes/categoryRoutes.ts';
import complaintRoutes from './routes/complaintRoutes.ts';
import departmentRoutes from './routes/departmentRoutes.ts';
import notificationRoutes from './routes/notificationRoutes.ts';
import userRoutes from './routes/userRoutes.ts';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = new Set(
    [
      env.clientOrigin,
      process.env.APP_URL || '',
      'http://localhost:3000',
      'http://localhost:5173',
    ]
      .filter(Boolean)
      .map((o) => o.replace(/\/$/, ''))
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const normalized = origin.replace(/\/$/, '');
        if (allowedOrigins.has(normalized) || normalized.endsWith('.run.app')) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not permitted by CORS policy.'));
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(path.resolve(UPLOADS_DIR), {
      fallthrough: false,
    })
  );

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'nammafix-api',
      database: getDatabaseStatus(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', apiRateLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/departments', departmentRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/analytics', analyticsRoutes);

  app.use(errorHandler);
  return app;
}
