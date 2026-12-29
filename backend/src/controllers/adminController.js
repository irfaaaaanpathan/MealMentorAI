import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { query } from '../config/database.js';
import { ensureSchema } from '../database/ensureSchema.js';
import { generateToken, verifyToken } from '../middleware/auth.js';
import * as NotificationModel from '../models/notificationModel.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function safeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Middleware verifying the owner admin JWT.
 */
export function adminAuthMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Admin authentication required.' });
    }
    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    if (!decoded || decoded.role !== 'admin') {
      return res.status(403).json({ error: 'Owner admin access required.' });
    }
    req.admin = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired admin session.' });
  }
}

/**
 * Serve the HTML App Creator Admin Dashboard at GET /admin
 */
export function serveAdminDashboard(req, res) {
  const viewPath = path.join(__dirname, '..', 'views', 'adminDashboard.html');
  res.sendFile(viewPath);
}

/**
 * POST /api/admin/login
 * Body: { passcode: string }
 */
export async function adminLogin(req, res) {
  try {
    const expected = process.env.ADMIN_PASSCODE;
    if (!expected) {
      return res.status(503).json({
        error: 'ADMIN_PASSCODE is not configured on the server.',
      });
    }

    const { passcode } = req.body || {};
    if (!passcode || !safeCompare(passcode.trim(), expected.trim())) {
      return res.status(401).json({ error: 'Invalid admin passcode.' });
    }

    const token = generateToken({
      id: 'admin-owner',
      email: 'owner@mealmentor.ai',
      role: 'admin',
    });

    res.json({
      success: true,
      token,
      owner: {
        name: 'MealMentor AI Owner',
        role: 'App Creator',
      },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Admin login failed.' });
  }
}

/**
 * GET /api/admin/overview
 * Returns full KPIs, users, recent meals, health reports, trackers, and sent notifications.
 */
export async function getAdminOverview(req, res) {
  try {
    await ensureSchema();

    const [
      kpiRes,
      usersRes,
      mealsRes,
      reportsRes,
      trackersRes,
      notificationsList,
    ] = await Promise.all([
      query(`
        SELECT
          (SELECT COUNT(*)::int FROM users) AS total_users,
          (SELECT COUNT(*)::int FROM users WHERE onboarding_completed = true) AS verified_users,
          (SELECT COUNT(*)::int FROM meals) AS total_meals,
          (SELECT COUNT(*)::int FROM meals WHERE logged_at::date = CURRENT_DATE) AS meals_today,
          (SELECT COUNT(DISTINCT user_id)::int FROM meals WHERE logged_at >= CURRENT_TIMESTAMP - INTERVAL '7 days') AS active_users_7d,
          (SELECT COUNT(*)::int FROM health_reports) AS total_reports,
          (SELECT COUNT(*)::int FROM daily_trackers) AS total_trackers,
          (SELECT COALESCE(SUM(glasses), 0)::bigint * 250 FROM water_logs) AS total_water_ml,
          (SELECT COUNT(*)::int FROM notifications) AS total_notifications,
          (SELECT COUNT(*)::int FROM push_tokens) AS registered_push_devices
      `),
      query(`
        SELECT
          u.id,
          u.full_name AS name,
          u.email,
          u.firebase_uid,
          u.age,
          u.gender,
          u.height_cm,
          u.weight_kg,
          u.activity_level,
          COALESCE(u.diet_type, u.regional_diet) AS dietary_preference,
          u.health_goal,
          u.daily_calorie_target AS daily_calorie_goal,
          u.onboarding_completed AS is_verified,
          u.created_at,
          u.updated_at,
          COUNT(DISTINCT m.id)::int AS meal_count,
          COUNT(DISTINCT hr.id)::int AS report_count,
          MAX(m.logged_at) AS last_meal_at
        FROM users u
        LEFT JOIN meals m ON m.user_id = u.id
        LEFT JOIN health_reports hr ON hr.user_id = u.id
        GROUP BY u.id
        ORDER BY u.created_at DESC
        LIMIT 200
      `),
      query(`
        SELECT
          m.id,
          m.user_id,
          u.full_name AS user_name,
          u.email AS user_email,
          m.name AS meal_name,
          m.meal_type,
          COALESCE(SUM(ne.calories), 0)::int AS calories,
          COALESCE(SUM(ne.protein), 0)::numeric(6,1) AS protein_g,
          COALESCE(SUM(ne.carbs), 0)::numeric(6,1) AS carbs_g,
          COALESCE(SUM(ne.fat), 0)::numeric(6,1) AS fat_g,
          COALESCE(m.confidence, 'manual') AS source,
          m.logged_at
        FROM meals m
        LEFT JOIN users u ON u.id = m.user_id
        LEFT JOIN nutrition_entries ne ON ne.meal_id = m.id
        GROUP BY m.id, u.full_name, u.email
        ORDER BY m.logged_at DESC
        LIMIT 60
      `),
      query(`
        SELECT
          hr.id,
          hr.user_id,
          u.full_name AS user_name,
          u.email AS user_email,
          hr.report_name,
          hr.status,
          hr.summary,
          hr.uploaded_at
        FROM health_reports hr
        LEFT JOIN users u ON u.id = hr.user_id
        ORDER BY hr.uploaded_at DESC
        LIMIT 40
      `),
      query(`
        SELECT
          dt.id,
          dt.user_id,
          u.full_name AS user_name,
          u.email AS user_email,
          dt.date,
          dt.tracker_data,
          dt.updated_at
        FROM daily_trackers dt
        LEFT JOIN users u ON u.id = dt.user_id
        ORDER BY dt.date DESC, dt.updated_at DESC
        LIMIT 50
      `),
      NotificationModel.getRecentAdminNotifications(60),
    ]);

    const normalizedTrackers = (trackersRes.rows || []).map((row) => {
      const td = row.tracker_data || {};
      return {
        id: row.id,
        user_id: row.user_id,
        user_name: row.user_name,
        user_email: row.user_email,
        date: row.date,
        steps: td?.steps?.count ?? td?.steps ?? 0,
        sleep_hours: td?.sleep?.hours ?? td?.sleepHours ?? 0,
        water_glasses: td?.hydration?.glasses ?? td?.waterGlasses ?? 0,
        weight_kg: td?.weight?.current ?? td?.weightKg ?? '—',
        glucose_mg_dl: td?.glucose?.value ?? td?.glucoseMgDl ?? '—',
        mood: td?.mood?.label ?? td?.mood?.value ?? td?.mood ?? '—',
        updated_at: row.updated_at,
      };
    });

    const k = kpiRes.rows[0] || {};
    res.json({
      generatedAt: new Date().toISOString(),
      kpis: {
        totalUsers: k.total_users || 0,
        verifiedUsers: k.verified_users || 0,
        totalMeals: k.total_meals || 0,
        mealsToday: k.meals_today || 0,
        activeUsers7d: k.active_users_7d || 0,
        totalReports: k.total_reports || 0,
        totalTrackers: k.total_trackers || 0,
        totalWaterLiters: Number(((Number(k.total_water_ml || 0)) / 1000).toFixed(1)),
        totalNotifications: k.total_notifications || 0,
        registeredPushDevices: k.registered_push_devices || 0,
      },
      users: usersRes.rows,
      meals: mealsRes.rows,
      reports: reportsRes.rows,
      trackers: normalizedTrackers,
      notifications: notificationsList,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
}

/**
 * POST /api/admin/notifications
 * Body: { title, body, category?, targetUserId? }
 */
export async function sendAdminNotification(req, res) {
  try {
    const { title, body, category = 'announcement', targetUserId = null } = req.body || {};

    if (!title || !title.trim() || !body || !body.trim()) {
      return res.status(400).json({ error: 'Notification title and body are required.' });
    }

    const normalizedTarget =
      targetUserId && targetUserId !== 'all' ? String(targetUserId).trim() : null;

    const notification = await NotificationModel.createNotification({
      targetUserId: normalizedTarget,
      title: title.trim(),
      body: body.trim(),
      category: String(category || 'announcement').trim(),
      createdBy: 'MealMentor Admin',
    });

    // Best-effort dispatch via Expo Push API for any registered ExponentPushToken devices
    let pushDispatched = 0;
    try {
      const tokens = await NotificationModel.getPushTokensForTarget(normalizedTarget);
      const expoTokens = tokens
        .map((t) => t.token)
        .filter((tok) => tok && tok.startsWith('ExponentPushToken'));

      if (expoTokens.length > 0 && typeof fetch === 'function') {
        const messages = expoTokens.map((to) => ({
          to,
          sound: 'default',
          title: notification.title,
          body: notification.body,
          data: {
            notificationId: notification.id,
            category: notification.category,
          },
        }));
        const pushRes = await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(messages),
        });
        if (pushRes.ok) {
          pushDispatched = expoTokens.length;
        }
      }
    } catch (pushErr) {
      console.warn('Expo push relay warning (in-app + Android poll delivery still queued):', pushErr.message);
    }

    res.status(201).json({
      success: true,
      notification,
      pushDispatched,
    });
  } catch (error) {
    console.error('Send admin notification error:', error);
    res.status(500).json({ error: 'Failed to send push notification.' });
  }
}

/**
 * DELETE /api/admin/notifications/:id
 */
export async function removeAdminNotification(req, res) {
  try {
    const deleted = await NotificationModel.deleteNotification(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Notification not found.' });
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ error: 'Failed to delete notification.' });
  }
}
