import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../config/firebase';
import { AZURE_BACKEND_URL } from './aiService';
import { getLocalDateString, normalizeMealDate } from '../utils/dateUtils';

const AZURE_BASE = AZURE_BACKEND_URL || 'https://mealmentor-api-21.azurewebsites.net';
const REQUEST_TIMEOUT = 20000;

const TOKEN_KEY = (uid) => `mealmentor_azure_token_${uid}`;
const PENDING_MEALS_KEY = (uid) => `mealmentor_pending_meals_${uid}`;

// In-memory JWT cache keyed by Firebase UID
const tokenMemoryCache = {};

async function azureFetch(endpoint, options = {}, timeout = REQUEST_TIMEOUT) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(`${AZURE_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

export function clearAzureTokenCache(uid = null) {
  if (uid) {
    delete tokenMemoryCache[uid];
    AsyncStorage.removeItem(TOKEN_KEY(uid)).catch(() => {});
  } else {
    Object.keys(tokenMemoryCache).forEach((k) => delete tokenMemoryCache[k]);
  }
}

/**
 * Exchange the active Firebase user session for a profile-scoped Azure PostgreSQL JWT.
 */
export async function syncFirebaseUserWithAzure(user) {
  if (!user?.uid) return null;

  try {
    let idToken = null;
    try {
      if (auth?.currentUser && auth.currentUser.uid === user.uid && typeof auth.currentUser.getIdToken === 'function') {
        idToken = await auth.currentUser.getIdToken();
      }
    } catch {}

    const res = await azureFetch('/api/auth/firebase', {
      method: 'POST',
      body: JSON.stringify({
        idToken,
        firebaseUid: user.uid,
        email: user.email || `${user.uid}@mealmentor.local`,
        fullName: user.name || user.displayName || 'Health Member',
        photoURL: user.photoURL || null,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      if (data.token) {
        tokenMemoryCache[user.uid] = data.token;
        await AsyncStorage.setItem(TOKEN_KEY(user.uid), data.token).catch(() => {});
        return { token: data.token, user: data.user, profile: data.profile };
      }
    }
  } catch (err) {
    console.warn('Azure auth sync notice:', err.message);
  }

  return null;
}

async function getAuthToken(uid, userObj = null) {
  if (!uid) return null;
  if (tokenMemoryCache[uid]) return tokenMemoryCache[uid];

  try {
    const stored = await AsyncStorage.getItem(TOKEN_KEY(uid));
    if (stored) {
      tokenMemoryCache[uid] = stored;
      return stored;
    }
  } catch {}

  const activeUser = userObj || (auth?.currentUser?.uid === uid
    ? {
        uid: auth.currentUser.uid,
        email: auth.currentUser.email,
        name: auth.currentUser.displayName,
        photoURL: auth.currentUser.photoURL,
      }
    : null);

  if (activeUser) {
    const synced = await syncFirebaseUserWithAzure(activeUser);
    return synced?.token || null;
  }

  return null;
}

export async function authorizedFetch(uid, endpoint, options = {}, userObj = null) {
  let token = await getAuthToken(uid, userObj);
  if (!token) return null;

  let res = await azureFetch(endpoint, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`,
    },
  });

  // Refresh JWT once if expired/rejected
  if (res.status === 401) {
    clearAzureTokenCache(uid);
    const refreshed = await syncFirebaseUserWithAzure(
      userObj || {
        uid,
        email: auth?.currentUser?.email,
        name: auth?.currentUser?.displayName,
      }
    );
    if (refreshed?.token) {
      res = await azureFetch(endpoint, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${refreshed.token}`,
        },
      });
    }
  }

  return res;
}

async function enqueuePendingMeal(uid, meal) {
  if (!uid || !meal) return;
  try {
    const raw = await AsyncStorage.getItem(PENDING_MEALS_KEY(uid));
    const list = raw ? JSON.parse(raw) : [];
    const next = [meal, ...list.filter((m) => m.id !== meal.id && m.localId !== meal.localId)].slice(0, 50);
    await AsyncStorage.setItem(PENDING_MEALS_KEY(uid), JSON.stringify(next));
  } catch {}
}

export async function flushPendingMealsToAzure(uid, userObj = null) {
  if (!uid) return;
  try {
    const raw = await AsyncStorage.getItem(PENDING_MEALS_KEY(uid));
    const pending = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(pending) || pending.length === 0) return;

    const remaining = [];
    for (const meal of pending) {
      const res = await logMealToAzure(meal, uid, userObj, true);
      if (!res?.azureSynced) {
        remaining.push(meal);
      }
    }
    await AsyncStorage.setItem(PENDING_MEALS_KEY(uid), JSON.stringify(remaining));
  } catch {}
}

/**
 * Save Meal to Azure Cloud (PostgreSQL) for a specific user profile.
 */
export async function logMealToAzure(meal, uid = null, userObj = null, skipQueue = false) {
  const localId = meal.localId || meal.id || `meal_${Date.now().toString(36)}`;
  const mealPayload = {
    id: localId,
    localId,
    title: meal.title || meal.name || 'Indian Meal',
    mealType: meal.mealType || 'Lunch',
    time: meal.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    date: meal.date ? normalizeMealDate(meal) : getLocalDateString(),
    calories: Math.round(Number(meal.calories) || 0),
    protein: Number(meal.protein) || 0,
    carbs: Number(meal.carbs) || 0,
    fat: Number(meal.fat) || 0,
    fiber: Number(meal.fiber) || 0,
    imageUri: meal.imageUri || null,
    azureSynced: false,
  };

  if (!uid) {
    return { success: true, meal: mealPayload, azureSynced: false };
  }

  try {
    const validTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
    const rawType = String(mealPayload.mealType || 'lunch').toLowerCase();
    const normalizedType = validTypes.includes(rawType) ? rawType : 'lunch';
    const remoteImageUrl =
      typeof mealPayload.imageUri === 'string' && /^https?:\/\//i.test(mealPayload.imageUri)
        ? mealPayload.imageUri
        : null;

    const azureBody = {
      externalId: localId,
      mealType: normalizedType,
      name: mealPayload.title,
      imageUrl: remoteImageUrl,
      servingSize: '1 serving',
      notes: `Logged on ${mealPayload.date} at ${mealPayload.time}`,
      date: mealPayload.date,
      time: mealPayload.time,
      items: [
        {
          foodName: mealPayload.title,
          calories: mealPayload.calories,
          protein: mealPayload.protein,
          carbs: mealPayload.carbs,
          fat: mealPayload.fat,
          fiber: mealPayload.fiber,
        },
      ],
    };

    const res = await authorizedFetch(
      uid,
      '/api/meals',
      {
        method: 'POST',
        body: JSON.stringify(azureBody),
      },
      userObj
    );

    if (res && res.ok) {
      const data = await res.json();
      mealPayload.azureSynced = true;
      mealPayload.azureId = data.meal?.id || null;
      return { success: true, meal: mealPayload, azureSynced: true };
    }
  } catch (error) {
    console.warn('Azure Cloud meal sync notice:', error.message);
  }

  if (!skipQueue) {
    await enqueuePendingMeal(uid, mealPayload);
  }
  return { success: true, meal: mealPayload, azureSynced: false };
}

/**
 * Update a logged meal on Azure PostgreSQL.
 */
export async function updateMealInAzure(uid, mealId, updates, userObj = null) {
  if (!uid || !mealId) return { success: false };
  try {
    const payload = {
      name: updates.title || updates.name,
      mealType: updates.mealType ? String(updates.mealType).toLowerCase() : undefined,
      date: updates.date,
      calories: updates.calories !== undefined ? Math.round(Number(updates.calories)) : undefined,
      protein: updates.protein !== undefined ? Number(updates.protein) : undefined,
      carbs: updates.carbs !== undefined ? Number(updates.carbs) : undefined,
      fat: updates.fat !== undefined ? Number(updates.fat) : undefined,
    };
    const res = await authorizedFetch(
      uid,
      `/api/meals/${encodeURIComponent(mealId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      userObj
    );
    if (res && res.ok) {
      return { success: true, azureSynced: true };
    }
  } catch (err) {
    console.warn('Azure update meal notice:', err.message);
  }
  return { success: false };
}

/**
 * Fetch full Meal History from Azure Cloud PostgreSQL for the signed-in profile.
 */
export async function getMealHistoryFromAzure(uid, userObj = null) {
  if (!uid) return { success: false, meals: [] };

  try {
    await flushPendingMealsToAzure(uid, userObj);

    const res = await authorizedFetch(uid, '/api/meals/history?limit=150&offset=0', { method: 'GET' }, userObj);
    if (res && res.ok) {
      const data = await res.json();
      if (Array.isArray(data.meals)) {
        const mapped = data.meals.map((m) => ({
          id: String(m.id),
          azureId: String(m.id),
          localId: m.externalId || String(m.id),
          title: m.name,
          mealType: m.mealType || 'Lunch',
          calories: m.totals?.calories ?? m.items?.[0]?.calories ?? 0,
          protein: m.totals?.protein ?? m.items?.[0]?.protein ?? 0,
          carbs: m.totals?.carbs ?? m.items?.[0]?.carbs ?? 0,
          fat: m.totals?.fat ?? m.items?.[0]?.fat ?? 0,
          fiber: m.totals?.fiber ?? m.items?.[0]?.fiber ?? 0,
          imageUri: m.imageUrl || null,
          date: m.date || normalizeMealDate({ createdAt: m.loggedAt }),
          time:
            m.time ||
            (m.loggedAt
              ? new Date(m.loggedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : 'Logged'),
          createdAtIso: m.loggedAt || new Date().toISOString(),
          azureSynced: true,
        }));
        return { success: true, meals: mapped };
      }
    }
  } catch (err) {
    console.warn('Azure fetch meal history notice:', err.message);
  }

  return { success: false, meals: [] };
}

/**
 * Delete a meal from Azure Cloud PostgreSQL.
 */
export async function deleteMealFromAzure(mealId, uid = null, userObj = null) {
  if (!uid || !mealId) return { success: false };

  // Also strip from pending queue if present
  try {
    const raw = await AsyncStorage.getItem(PENDING_MEALS_KEY(uid));
    if (raw) {
      const filtered = JSON.parse(raw).filter((m) => m.id !== mealId && m.localId !== mealId);
      await AsyncStorage.setItem(PENDING_MEALS_KEY(uid), JSON.stringify(filtered));
    }
  } catch {}

  try {
    const res = await authorizedFetch(
      uid,
      `/api/meals/${encodeURIComponent(mealId)}`,
      { method: 'DELETE' },
      userObj
    );
    return { success: Boolean(res && res.ok) };
  } catch (err) {
    console.warn('Azure delete meal notice:', err.message);
    return { success: false };
  }
}

/**
 * Get / Save Water glasses to Azure Cloud PostgreSQL.
 */
export async function getWaterFromAzure(uid, date = null, userObj = null) {
  if (!uid) return null;
  const targetDate = date || getLocalDateString();
  try {
    const res = await authorizedFetch(uid, `/api/water?date=${targetDate}`, { method: 'GET' }, userObj);
    if (res && res.ok) {
      const data = await res.json();
      return data.water?.glasses ?? 0;
    }
  } catch (err) {
    console.warn('Azure water fetch notice:', err.message);
  }
  return null;
}

export async function saveWaterToAzure(glasses, uid = null, userObj = null) {
  if (!uid) return { success: false };
  const date = getLocalDateString();
  try {
    const res = await authorizedFetch(
      uid,
      '/api/water',
      {
        method: 'POST',
        body: JSON.stringify({ glasses, date }),
      },
      userObj
    );
    return { success: Boolean(res && res.ok) };
  } catch (err) {
    console.warn('Azure water save notice:', err.message);
    return { success: false };
  }
}

/**
 * Get / Save User Profile in Azure Cloud PostgreSQL.
 */
export async function getProfileFromAzure(uid, userObj = null) {
  if (!uid) return null;
  try {
    const res = await authorizedFetch(uid, '/api/user/profile', { method: 'GET' }, userObj);
    if (res && res.ok) {
      const data = await res.json();
      return data.profile || null;
    }
  } catch (err) {
    console.warn('Azure profile fetch notice:', err.message);
  }
  return null;
}

export async function saveProfileToAzure(profileData, uid = null, userObj = null) {
  if (!uid) return { success: false };
  try {
    const res = await authorizedFetch(
      uid,
      '/api/user/profile',
      {
        method: 'PUT',
        body: JSON.stringify(profileData),
      },
      userObj
    );
    return { success: Boolean(res && res.ok) };
  } catch (err) {
    console.warn('Azure profile save notice:', err.message);
    return { success: false };
  }
}

/**
 * Get / Save Daily Trackers & Widget Preferences in Azure Cloud PostgreSQL.
 */
export async function getTrackersFromAzure(uid, date = null, userObj = null) {
  if (!uid) return null;
  const targetDate = date || getLocalDateString();
  try {
    const res = await authorizedFetch(uid, `/api/trackers?date=${targetDate}`, { method: 'GET' }, userObj);
    if (res && res.ok) {
      const data = await res.json();
      return {
        trackerData: data.trackerData || {},
        trackerPrefs: data.trackerPrefs || {},
      };
    }
  } catch (err) {
    console.warn('Azure trackers fetch notice:', err.message);
  }
  return null;
}

export async function saveTrackersToAzure(uid, { trackerData, trackerPrefs }, date = null, userObj = null) {
  if (!uid) return { success: false };
  const targetDate = date || getLocalDateString();
  try {
    const res = await authorizedFetch(
      uid,
      '/api/trackers',
      {
        method: 'PUT',
        body: JSON.stringify({ date: targetDate, trackerData, trackerPrefs }),
      },
      userObj
    );
    return { success: Boolean(res && res.ok) };
  } catch (err) {
    console.warn('Azure trackers save notice:', err.message);
    return { success: false };
  }
}
