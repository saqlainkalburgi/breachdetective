import express from 'express';
import { createRateLimiter } from '../middleware/rateLimit.js';
import {
  calculateCategoryImpact,
  getFullEconomyOverview,
} from '../services/economyService.js';

export function createEconomyRouter({ fetchImpl = fetch } = {}) {
  const router = express.Router();
  const limiter = createRateLimiter({ windowMs: 60_000, max: 60 });

  router.use(limiter);

  router.get('/overview', async (_req, res, next) => {
    try {
      const overview = await getFullEconomyOverview({ fetchImpl });
      res.json(overview);
    } catch (err) {
      next(err);
    }
  });

  router.post('/calculate', (req, res, next) => {
    try {
      const { categoryId, startYear, endYear } = req.body || {};
      if (!categoryId || startYear === undefined || endYear === undefined) {
        return res.status(400).json({
          error: 'categoryId, startYear, and endYear are required.',
        });
      }
      const result = calculateCategoryImpact({ categoryId, startYear, endYear });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
