import { NativeModules, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authorizedFetch } from './azureStorageService';

const SEEN_NOTIFS_KEY = (uid) => `mealmentor_seen_notif_ids_${uid}`;

/**
 * Ask Android 13+ permission for system heads-up notifications cleanly (never throws).
 */
export async function requestAndroidPushPermission() {
  try {
    if (Platform.OS !== 'android') return false;
    const bridge = NativeModules.NotificationBridge;
    if (bridge && typeof bridge.requestNotificationPermission === 'function') {
      return await bridge.requestNotificationPermission();
    }
  } catch {}
  return false;
}

/**
 * Fetch pushed & in-app notifications from Azure PostgreSQL for the signed-in user.
 */
export async function fetchUserNotifications(uid, userObj = null) {
  if (!uid) return { notifications: [], unreadCount: 0 };
  try {
    const res = await authorizedFetch(uid, '/api/notifications', { method: 'GET' }, userObj);
    if (res && res.ok) {
      const data = await res.json();
      return {
        notifications: Array.isArray(data.notifications) ? data.notifications : [],
        unreadCount: Number(data.unreadCount || 0),
      };
    }
  } catch (err) {
    console.warn('Fetch notifications notice:', err.message);
  }
  return null;
}

/**
 * Mark a single notification as read in Azure PostgreSQL.
 */
export async function markNotificationRead(uid, notificationId, userObj = null) {
  if (!uid || !notificationId) return false;
  try {
    const res = await authorizedFetch(
      uid,
      `/api/notifications/${notificationId}/read`,
      { method: 'POST' },
      userObj
    );
    return !!(res && res.ok);
  } catch {
    return false;
  }
}

/**
 * Mark all notifications visible to this user as read.
 */
export async function markAllNotificationsRead(uid, userObj = null) {
  if (!uid) return false;
  try {
    const res = await authorizedFetch(uid, '/api/notifications/read-all', { method: 'POST' }, userObj);
    return !!(res && res.ok);
  } catch {
    return false;
  }
}

/**
 * Trigger a real Android system notification popup once per new unread notification ID.
 */
export async function triggerNativePopupIfNew(uid, notifications = []) {
  if (Platform.OS !== 'android' || !uid || !Array.isArray(notifications) || notifications.length === 0) return;

  try {
    const raw = await AsyncStorage.getItem(SEEN_NOTIFS_KEY(uid));
    const seenIds = new Set(raw ? JSON.parse(raw) : []);
    const unreadNew = notifications.filter((n) => n?.id && !n.is_read && !seenIds.has(String(n.id)));

    if (unreadNew.length === 0) return;

    const bridge = NativeModules.NotificationBridge;
    for (const n of unreadNew) {
      if (Platform.OS === 'android' && bridge && typeof bridge.showNotification === 'function') {
        await bridge.showNotification(
          String(n.id),
          String(n.title || 'MealMentor AI'),
          String(n.body || ''),
          String(n.category || 'announcement')
        );
      }
      seenIds.add(String(n.id));
    }

    // Keep most recent 150 IDs
    const trimmed = Array.from(seenIds).slice(-150);
    await AsyncStorage.setItem(SEEN_NOTIFS_KEY(uid), JSON.stringify(trimmed));
  } catch {}
}
