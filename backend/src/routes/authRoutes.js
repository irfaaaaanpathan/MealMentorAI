import { Router } from 'express';
import { register, login, getMe } from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateBody, registerSchema, loginSchema } from '../middleware/validate.js';

const router = Router();

// POST /api/auth/register
router.post('/register', validateBody(registerSchema), register);

// POST /api/auth/login
router.post('/login', validateBody(loginSchema), login);

// GET /api/auth/me (protected)
router.get('/me', authMiddleware, getMe);

export default router;
