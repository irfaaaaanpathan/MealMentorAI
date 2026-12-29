import { Router } from 'express';
import { logMeal, updateMealHandler, getMeals, getMealHistory, deleteMealHandler } from '../controllers/mealController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateBody, mealLogSchema } from '../middleware/validate.js';

const router = Router();

// POST /api/meals — Log a new meal (protected)
router.post('/', authMiddleware, validateBody(mealLogSchema), logMeal);

// PUT /api/meals/:id — Update an existing meal (protected)
router.put('/:id', authMiddleware, updateMealHandler);

// GET /api/meals?date=YYYY-MM-DD — Get meals for a date (protected)
router.get('/', authMiddleware, getMeals);

// GET /api/meals/history?limit=100&offset=0 — Get meal history (protected)
router.get('/history', authMiddleware, getMealHistory);

// DELETE /api/meals/:id — Delete a meal (protected)
router.delete('/:id', authMiddleware, deleteMealHandler);

export default router;
