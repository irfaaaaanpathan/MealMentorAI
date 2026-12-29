import { Router } from 'express';
import { getWaterLog, updateWaterLog } from '../controllers/waterController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateBody, waterLogSchema } from '../middleware/validate.js';

const router = Router();

// GET /api/water?date=YYYY-MM-DD — Get water log (protected)
router.get('/', authMiddleware, getWaterLog);

// POST /api/water — Update water intake (protected)
router.post('/', authMiddleware, validateBody(waterLogSchema), updateWaterLog);

export default router;
