import { Router } from 'express';
import { getDailySummary, getTrends, getNutritionScore } from '../controllers/analyticsController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// GET /api/analytics/daily?date=YYYY-MM-DD — Daily nutrition summary (protected)
router.get('/daily', authMiddleware, getDailySummary);

// GET /api/analytics/trends?period=week|month|3months|6months — Nutrition trends (protected)
router.get('/trends', authMiddleware, getTrends);

// GET /api/analytics/score — Nutrition score (protected)
router.get('/score', authMiddleware, getNutritionScore);

export default router;
