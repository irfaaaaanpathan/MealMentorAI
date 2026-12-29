import * as NotificationModel from '../models/notificationModel.js';

/**
 * GET /api/notifications
 * Fetch in-app + pushed notifications for the authenticated user.
 */
export async function listNotifications(req, res) {
  try {
    const notifications = await NotificationModel.getUserNotifications(req.user.id, 60);
    const unreadCount = notifications.reduce((acc, item) => acc + (item.is_read ? 0 : 1), 0);
    res.json({
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error('List notifications error:', error);
    res.status(500).json({ error: 'Failed to load notifications' });
  }
}

/**
 * POST /api/notifications/:id/read
 */
export async function markNotificationRead(req, res) {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: 'Notification ID is required' });
    }
    await NotificationModel.markAsRead(req.user.id, id);
    res.json({ success: true });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ error: 'Failed to update notification status' });
  }
}

/**
 * POST /api/notifications/read-all
 */
export async function markAllNotificationsRead(req, res) {
  try {
    await NotificationModel.markAllAsRead(req.user.id);
    res.json({ success: true });
  } catch (error) {
    console.error('Mark all notifications read error:', error);
    res.status(500).json({ error: 'Failed to mark all notifications as read' });
  }
}

/**
 * POST /api/notifications/register-token
 */
export async function registerPushToken(req, res) {
  try {
    const { token, platform } = req.body;
    if (!token || typeof token !== 'string') {
      return res.status(400).json({ error: 'Push token is required' });
    }
    const saved = await NotificationModel.savePushToken(
      req.user.id,
      token.trim(),
      platform || 'android'
    );
    res.json({ success: true, token: saved });
  } catch (error) {
    console.error('Register push token error:', error);
    res.status(500).json({ error: 'Failed to register push token' });
  }
}
