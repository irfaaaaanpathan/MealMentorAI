import { Router } from 'express';
import { register, login, getMe, firebaseSync, sendOtp, verifyOtp } from '../controllers/authController.js';
import { authMiddleware } from '../middleware/auth.js';
import { validateBody, registerSchema, loginSchema } from '../middleware/validate.js';

const router = Router();

// POST /api/auth/register
router.post('/register', validateBody(registerSchema), register);

// POST /api/auth/login
router.post('/login', validateBody(loginSchema), login);

// POST /api/auth/firebase — Sync Firebase Auth user & issue Azure JWT
router.post('/firebase', firebaseSync);

// POST /api/auth/send-otp & /api/auth/verify-otp
router.post('/send-otp', sendOtp);
router.post('/verify-otp', verifyOtp);

// GET /api/auth/me (protected)
router.get('/me', authMiddleware, getMe);

export default router;
