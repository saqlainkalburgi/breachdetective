import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { createApiRouter } from './routes/api.js';
import { createAuthRouter } from './routes/auth.js';
import { createEconomyRouter } from './routes/economy.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

export function createApp({ fetchImpl = fetch, verifyIdTokenImpl, waitForDb } = {}) {
  const app = express();

  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    // Allow Firebase Auth Google Sign-In popup to communicate back cleanly
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '1mb' }));

  if (waitForDb) {
    app.use('/api', async (req, _res, next) => {
      if (req.path !== '/auth/config' && req.path !== '/health') {
        await waitForDb();
      }
      next();
    });
  }

  app.use('/api/auth', createAuthRouter({ verifyIdTokenImpl }));
  app.use('/api/economy', createEconomyRouter({ fetchImpl }));
  app.use('/api', createApiRouter({ fetchImpl }));

  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
      error: err.message || 'Internal server error',
      retryAfter: err.retryAfter,
    });
  });

  return app;
}
