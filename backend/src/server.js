import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

// AI Services (direct routes — kept for backward compatibility with frontend)
import { chatWithDietitian, analyzeFoodImage, analyzeLabReport } from './services/geminiService.js';
import { uploadToBlob } from './config/blob-storage.js';

// Modular Routes
import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import mealRoutes from './routes/mealRoutes.js';
import waterRoutes from './routes/waterRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import trackerRoutes from './routes/trackerRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import releasesRoutes from './routes/releasesRoutes.js';
import { serveAdminDashboard } from './controllers/adminController.js';
import { serveDownloadsPortal, servePublicDownload } from './controllers/releasesController.js';
import * as MealModel from './models/mealModel.js';
import { ensureSchema } from './database/ensureSchema.js';

// Optional auth for AI routes (attach user if token present)
import { optionalAuth } from './middleware/auth.js';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5001;

// --- Middleware ---

// CORS — allow all origins in development
app.use(
  cors({
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsing — 10MB limit for base64 images
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting — 30 AI requests per minute per IP
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { error: 'Too many AI requests. Please wait a moment and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// General rate limiter for auth routes (prevent brute force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 80,
  message: { error: 'Too many authentication attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// --- Routes ---

/**
 * Health check
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'MealMentor AI Backend',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
    geminiConfigured: !!process.env.GEMINI_API_KEY,
    modules: {
      auth: true,
      profile: true,
      meals: true,
      water: true,
      reports: true,
      analytics: true,
      notifications: true,
      adminDashboard: true,
      aiChat: true,
      foodVision: true,
      labAnalysis: true,
    },
  });
});

// --- Auth & Profile Routes ---
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/user', profileRoutes);

// --- Feature Routes ---
app.use('/api/meals', mealRoutes);
app.use('/api/water', waterRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/trackers', trackerRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/releases', releasesRoutes);
app.get('/admin', serveAdminDashboard);
app.get('/downloads', serveDownloadsPortal);
app.get('/download', servePublicDownload);
app.get('/app', servePublicDownload);
app.get('/', servePublicDownload);

// --- AI Routes (kept for backward compatibility with existing frontend) ---

/**
 * AI Dietitian Chat
 * POST /api/ai/chat
 * Body: { message: string, userContext?: object, conversationHistory?: array, recentMeals?: array }
 */
app.post('/api/ai/chat', aiLimiter, optionalAuth, async (req, res) => {
  try {
    const { message, userContext, conversationHistory, recentMeals } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    if (message.length > 2000) {
      return res.status(400).json({ error: 'Message too long. Maximum 2000 characters.' });
    }

    let mealContext = Array.isArray(recentMeals) ? recentMeals : [];
    // If no meals were passed in payload but user is authenticated, retrieve today's meals from database
    if (mealContext.length === 0 && req.user?.id) {
      try {
        const today = new Date().toISOString().split('T')[0];
        const dbMeals = await MealModel.getMealsByDate(req.user.id, today);
        if (dbMeals && dbMeals.length > 0) {
          mealContext = dbMeals;
        }
      } catch (dbErr) {
        // Silently continue with empty meal list
      }
    }

    const result = await chatWithDietitian(
      userContext || null,
      message.trim(),
      conversationHistory || [],
      mealContext
    );

    if (result.success) {
      res.json({ success: true, response: result.text });
    } else {
      res.status(502).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Chat endpoint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Food Image Analysis
 * POST /api/ai/analyze-food
 * Body: { image: string (base64), userContext?: object }
 */
app.post('/api/ai/analyze-food', aiLimiter, optionalAuth, async (req, res) => {
  try {
    const { image, userContext } = req.body;

    if (!image || typeof image !== 'string') {
      return res.status(400).json({ error: 'Base64 image data is required' });
    }

    // Basic size check (base64 is ~33% larger than binary)
    if (image.length > 15 * 1024 * 1024) {
      return res.status(400).json({ error: 'Image too large. Maximum 10MB.' });
    }

    // Run Azure Blob Storage upload and AI Vision concurrently for instant response time
    const cleanBase64 = image.replace(/^data:image\/\w+;base64,/, '').trim();
    const imageBuffer = Buffer.from(cleanBase64, 'base64');

    const [blobResult, aiResult] = await Promise.allSettled([
      uploadToBlob(imageBuffer, 'meal-scan.jpg', 'meals'),
      analyzeFoodImage(image, userContext || null),
    ]);

    let imageUrl = null;
    if (blobResult.status === 'fulfilled' && blobResult.value) {
      imageUrl = blobResult.value;
    } else if (blobResult.status === 'rejected') {
      console.warn('Azure blob upload notice:', blobResult.reason?.message);
    }

    if (aiResult.status === 'fulfilled') {
      const result = aiResult.value;
      if (result.success) {
        res.json({
          success: true,
          data: {
            ...result.data,
            imageUrl: imageUrl || null,
          },
        });
      } else {
        res.status(502).json({ success: false, error: result.error });
      }
    } else {
      console.error('Food analysis error:', aiResult.reason);
      res.status(502).json({ success: false, error: aiResult.reason?.message || 'Food analysis failed' });
    }
  } catch (error) {
    console.error('Food analysis endpoint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Lab Report Analysis
 * POST /api/ai/analyze-lab
 * Body: { reportText: string, userContext?: object }
 */
app.post('/api/ai/analyze-lab', aiLimiter, optionalAuth, async (req, res) => {
  try {
    const { reportText, userContext } = req.body;

    if (!reportText || typeof reportText !== 'string' || !reportText.trim()) {
      return res.status(400).json({ error: 'Lab report text is required' });
    }

    const result = await analyzeLabReport(reportText.trim(), userContext || null);

    if (result.success) {
      res.json({ success: true, data: result.data });
    } else {
      res.status(502).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Lab analysis endpoint error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// --- 404 handler ---
app.use((req, res) => {
  res.status(404).json({ error: `Endpoint not found: ${req.method} ${req.path}` });
});

// --- Global error handler ---
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);

  // Handle multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File too large. Maximum size is 10MB.' });
  }
  if (err.message && err.message.includes('Only PDF')) {
    return res.status(400).json({ error: err.message });
  }

  res.status(500).json({ error: 'Internal server error' });
});

// --- Start server ---
ensureSchema().catch(() => {});
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  MealMentor AI Backend v2.0`);
  console.log(`  ─────────────────────────────────────`);
  console.log(`  Server:    http://localhost:${PORT}`);
  console.log(`  Health:    http://localhost:${PORT}/api/health`);
  console.log(`  Gemini:    ${process.env.GEMINI_API_KEY ? 'Configured' : 'NOT configured'}`);
  console.log(`  Azure Blob: ${process.env.AZURE_STORAGE_CONNECTION_STRING ? 'Configured' : 'NOT configured'}`);
  console.log(`  ─────────────────────────────────────`);
  console.log(`  Routes:`);
  console.log(`    POST /api/auth/register`);
  console.log(`    POST /api/auth/login`);
  console.log(`    GET  /api/auth/me`);
  console.log(`    GET  /api/user/profile`);
  console.log(`    PUT  /api/user/profile`);
  console.log(`    POST /api/meals`);
  console.log(`    GET  /api/meals?date=YYYY-MM-DD`);
  console.log(`    GET  /api/meals/history`);
  console.log(`    DEL  /api/meals/:id`);
  console.log(`    GET  /api/water`);
  console.log(`    POST /api/water`);
  console.log(`    POST /api/reports/upload`);
  console.log(`    POST /api/reports/analyze`);
  console.log(`    GET  /api/reports`);
  console.log(`    GET  /api/reports/:id`);
  console.log(`    DEL  /api/reports/:id`);
  console.log(`    GET  /api/analytics/daily`);
  console.log(`    GET  /api/analytics/trends`);
  console.log(`    GET  /api/analytics/score`);
  console.log(`    GET  /api/notifications`);
  console.log(`    GET  /admin`);
  console.log(`    GET  /download`);
  console.log(`    GET  /downloads`);
  console.log(`    GET  /api/releases`);
  console.log(`    POST /api/ai/chat`);
  console.log(`    POST /api/ai/analyze-food`);
  console.log(`    POST /api/ai/analyze-lab`);
  console.log(`  ─────────────────────────────────────\n`);
});
