import { Router } from 'express';
import { getTrackers, saveTrackers } from '../controllers/trackerController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/', authMiddleware, getTrackers);
router.put('/', authMiddleware, saveTrackers);

export default router;
