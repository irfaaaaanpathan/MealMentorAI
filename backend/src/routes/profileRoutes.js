import { Router } from 'express';
import { getProfile, updateProfile } from '../controllers/profileController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateBody, profileUpdateSchema } from '../middleware/validate.js';

const router = Router();

// GET /api/user/profile (protected)
router.get('/profile', authMiddleware, getProfile);

// PUT /api/user/profile (protected)
router.put('/profile', authMiddleware, validateBody(profileUpdateSchema), updateProfile);

export default router;
