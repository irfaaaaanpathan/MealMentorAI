import { query } from '../config/database.js';
import { ensureSchema } from '../database/ensureSchema.js';

/**
 * Create a push/in-app notification for all users (targetUserId = null) or one specific user.
 */
export async function createNotification({
  targetUserId = null,
  title,
  body,
  category = 'announcement',
  createdBy = 'MealMentor Admin',
}) {
  await ensureSchema();
  const result = await query(
    `INSERT INTO notifications (target_user_id, title, body, category, created_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, target_user_id, title, body, category, created_by, created_at`,
    [targetUserId || null, title.trim(), body.trim(), category || 'announcement', createdBy]
  );
  return result.rows[0];
}

/**
 * Fetch unread notifications visible to a given user.
 * New users ONLY receive broadcasts created on or after their account creation timestamp (u.created_at),
 * and read notifications are hidden once marked as read.
 */
export async function getUserNotifications(userId, limit = 50) {
  await ensureSchema();
  const result = await query(
    `SELECT
       n.id,
       n.target_user_id,
       n.title,
       n.body,
       n.category,
       n.created_by,
       n.created_at,
       false AS is_read,
       NULL::timestamp AS read_at
     FROM notifications n
     INNER JOIN users u ON u.id = $1
     LEFT JOIN notification_reads nr
       ON nr.notification_id = n.id AND nr.user_id = $1
     WHERE nr.read_at IS NULL
       AND (
         n.target_user_id = $1
         OR (n.target_user_id IS NULL AND n.created_at >= u.created_at)
       )
     ORDER BY n.created_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

/**
 * Mark a single notification as read for a user.
 */
export async function markAsRead(userId, notificationId) {
  await ensureSchema();
  await query(
    `INSERT INTO notification_reads (notification_id, user_id)
     VALUES ($1, $2)
     ON CONFLICT (notification_id, user_id) DO NOTHING`,
    [notificationId, userId]
  );
  return true;
}

/**
 * Mark all notifications visible to a user as read.
 */
export async function markAllAsRead(userId) {
  await ensureSchema();
  await query(
    `INSERT INTO notification_reads (notification_id, user_id)
     SELECT n.id, $1
     FROM notifications n
     INNER JOIN users u ON u.id = $1
     WHERE n.target_user_id = $1
        OR (n.target_user_id IS NULL AND n.created_at >= u.created_at)
     ON CONFLICT (notification_id, user_id) DO NOTHING`,
    [userId]
  );
  return true;
}

/**
 * Save or refresh an Expo/FCM push token for a user.
 */
export async function savePushToken(userId, token, platform = 'android') {
  await ensureSchema();
  const result = await query(
    `INSERT INTO push_tokens (user_id, token, platform, updated_at)
     VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
     ON CONFLICT (user_id, token)
     DO UPDATE SET platform = EXCLUDED.platform, updated_at = CURRENT_TIMESTAMP
     RETURNING id, user_id, token, platform, updated_at`,
    [userId, token, platform]
  );
  return result.rows[0];
}

/**
 * Fetch registered device push tokens for a target user (or all users if null).
 */
export async function getPushTokensForTarget(targetUserId = null) {
  await ensureSchema();
  if (targetUserId) {
    const res = await query(
      `SELECT token, platform FROM push_tokens WHERE user_id = $1`,
      [targetUserId]
    );
    return res.rows;
  }
  const res = await query(`SELECT DISTINCT token, platform FROM push_tokens`);
  return res.rows;
}

/**
 * List notifications for the Admin Dashboard, including target user details and read counts.
 */
export async function getRecentAdminNotifications(limit = 50) {
  await ensureSchema();
  const res = await query(
    `SELECT
       n.id,
       n.target_user_id,
       n.title,
       n.body,
       n.category,
       n.created_by,
       n.created_at,
       u.full_name AS target_user_name,
       u.email AS target_user_email,
       COUNT(nr.user_id)::int AS read_count
     FROM notifications n
     LEFT JOIN users u ON u.id = n.target_user_id
     LEFT JOIN notification_reads nr ON nr.notification_id = n.id
     GROUP BY n.id, u.full_name, u.email
     ORDER BY n.created_at DESC
     LIMIT $1`,
    [limit]
  );
  return res.rows;
}

/**
 * Delete a notification by ID (admin).
 */
export async function deleteNotification(id) {
  await ensureSchema();
  const res = await query(`DELETE FROM notifications WHERE id = $1 RETURNING id`, [id]);
  return res.rowCount > 0;
}
