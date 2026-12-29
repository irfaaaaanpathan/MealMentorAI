import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
  deleteDoc,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../config/firebase';
import { getLocalDateString, normalizeMealDate } from '../utils/dateUtils';

const MEALS_CACHE_KEY = (uid) => `mealmentor_meals_${uid}`;
const DELETED_MEALS_KEY = (uid) => `mealmentor_deleted_meals_${uid}`;

async function getDeletedIds(uid) {
  try {
    const raw = await AsyncStorage.getItem(DELETED_MEALS_KEY(uid));
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

async function addDeletedId(uid, mealId) {
  if (!mealId) return;
  try {
    const current = await getDeletedIds(uid);
    const next = [mealId, ...current.filter((id) => id !== mealId)].slice(0, 100);
    await AsyncStorage.setItem(DELETED_MEALS_KEY(uid), JSON.stringify(next));
  } catch {}
}

/**
 * Save or update user health profile & clinical targets
 * Automatically caches locally so user is never blocked by network or rule permission errors
 */
export const saveUserProfile = async (uid, profileData) => {
  if (!uid) return { success: false, error: 'No user ID provided' };

  try {
    await AsyncStorage.setItem(
      `mealmentor_profile_${uid}`,
      JSON.stringify({ ...profileData, updatedAt: new Date().toISOString() })
    );
  } catch (storageErr) {
    console.warn('AsyncStorage profile cache warn:', storageErr);
  }

  try {
    const userDocRef = doc(db, 'users', uid);
    await setDoc(
      userDocRef,
      {
        ...profileData,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return { success: true };
  } catch (error) {
    console.warn('Firestore saveUserProfile warning (cached locally):', error.message);
    return { success: true, localOnly: true, warning: error.message };
  }
};

/**
 * Retrieve user profile from Firestore or local cache
 */
export const getUserProfile = async (uid) => {
  if (!uid) return null;
  try {
    const userDocRef = doc(db, 'users', uid);
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      const data = snap.data();
      AsyncStorage.setItem(`mealmentor_profile_${uid}`, JSON.stringify(data)).catch(() => {});
      return data;
    }
  } catch (error) {
    console.warn('Firestore getUserProfile warning (reading local cache):', error.message);
  }

  try {
    const cached = await AsyncStorage.getItem(`mealmentor_profile_${uid}`);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (err) {
    console.warn('AsyncStorage profile read error:', err);
  }

  return null;
};

/**
 * Log a meal entry into the user's meals collection
 */
export const logMeal = async (uid, mealData) => {
  if (!uid) return { success: false, error: 'User must be authenticated' };

  const localId = mealData.localId || mealData.id || `meal_${Date.now().toString(36)}`;
  const { id: _ignoredId, ...cleanFields } = mealData;
  const normalizedDate = normalizeMealDate(cleanFields);

  const mealPayload = {
    ...cleanFields,
    id: localId,
    localId,
    date: normalizedDate,
    createdAtIso: cleanFields.createdAtIso || new Date().toISOString(),
  };

  // Cache meal in local meals list immediately
  try {
    const stored = await AsyncStorage.getItem(MEALS_CACHE_KEY(uid));
    const list = stored ? JSON.parse(stored) : [];
    const updated = [
      mealPayload,
      ...list.filter((m) => m.id !== localId && m.localId !== localId),
    ].slice(0, 100);
    await AsyncStorage.setItem(MEALS_CACHE_KEY(uid), JSON.stringify(updated));
  } catch (err) {
    console.warn('AsyncStorage meal cache error:', err);
  }

  try {
    const mealsCol = collection(db, 'users', uid, 'meals');
    const docRef = await addDoc(mealsCol, {
      ...cleanFields,
      localId,
      date: normalizedDate,
      createdAtIso: mealPayload.createdAtIso,
      createdAt: serverTimestamp(),
    });

    // Replace temporary localId with Firestore doc.id in local cache so future updates/deletes match doc.id
    try {
      const stored = await AsyncStorage.getItem(MEALS_CACHE_KEY(uid));
      const list = stored ? JSON.parse(stored) : [];
      const syncedList = list.map((m) =>
        m.id === localId || m.localId === localId ? { ...m, id: docRef.id, localId } : m
      );
      await AsyncStorage.setItem(MEALS_CACHE_KEY(uid), JSON.stringify(syncedList));
    } catch {}

    return { success: true, id: docRef.id, localId };
  } catch (error) {
    console.warn('Firestore logMeal warning (saved locally):', error.message);
    return { success: true, id: localId, localId, localOnly: true };
  }
};

/**
 * Update an existing logged meal in local cache and Firestore
 */
export const updateMeal = async (uid, mealId, updates) => {
  if (!uid || !mealId) return { success: false, error: 'Invalid parameters' };

  const cleanUpdates = { ...updates };
  if (cleanUpdates.date) {
    cleanUpdates.date = normalizeMealDate({ date: cleanUpdates.date });
  }

  let matchedLocalId = null;
  try {
    const stored = await AsyncStorage.getItem(MEALS_CACHE_KEY(uid));
    if (stored) {
      const list = JSON.parse(stored).map((m) => {
        if (m.id === mealId || m.localId === mealId) {
          matchedLocalId = m.id;
          return { ...m, ...cleanUpdates, updatedAtIso: new Date().toISOString() };
        }
        return m;
      });
      await AsyncStorage.setItem(MEALS_CACHE_KEY(uid), JSON.stringify(list));
    }
  } catch (err) {
    console.warn('AsyncStorage updateMeal cache error:', err);
  }

  const targetDocId = matchedLocalId || mealId;
  // Skip Firestore update if document only has a temporary local ID
  if (String(targetDocId).startsWith('meal_')) {
    return { success: true, localOnly: true };
  }

  try {
    const mealDocRef = doc(db, 'users', uid, 'meals', targetDocId);
    await updateDoc(mealDocRef, {
      ...cleanUpdates,
      updatedAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.warn('Firestore updateMeal warning (updated locally):', error.message);
    return { success: true, localOnly: true };
  }
};

/**
 * Real-time listener for user profile updates with local storage fallback
 */
export const subscribeToUserProfile = (uid, callback) => {
  if (!uid) return () => {};

  AsyncStorage.getItem(`mealmentor_profile_${uid}`)
    .then((cached) => {
      if (cached) callback(JSON.parse(cached));
    })
    .catch(() => {});

  const userDocRef = doc(db, 'users', uid);
  return onSnapshot(
    userDocRef,
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        AsyncStorage.setItem(`mealmentor_profile_${uid}`, JSON.stringify(data)).catch(() => {});
        callback(data);
      }
    },
    (err) => {
      console.warn('Firestore profile listen warning (using local):', err.message);
      AsyncStorage.getItem(`mealmentor_profile_${uid}`).then((cached) => {
        if (cached) callback(JSON.parse(cached));
      });
    }
  );
};

/**
 * Real-time listener for logged meals with resilient local storage fallback
 */
export const subscribeToMeals = (uid, callback) => {
  if (!uid) return () => {};

  AsyncStorage.getItem(MEALS_CACHE_KEY(uid))
    .then((cached) => {
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          callback(parsed);
        }
      }
    })
    .catch(() => {});

  const mealsCol = collection(db, 'users', uid, 'meals');
  const q = query(mealsCol, orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    async (snapshot) => {
      const deletedIds = await getDeletedIds(uid);
      const cloudMeals = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        // Keep Firestore document ID authoritative so deletes & edits always target the right document
        const mealObj = {
          ...data,
          id: docSnap.id,
          date: normalizeMealDate(data),
        };
        if (!deletedIds.includes(mealObj.id) && !deletedIds.includes(mealObj.localId)) {
          cloudMeals.push(mealObj);
        }
      });

      // Merge any local-only unsynced meals (not yet in Firestore and not deleted)
      let localMeals = [];
      try {
        const stored = await AsyncStorage.getItem(MEALS_CACHE_KEY(uid));
        if (stored) {
          localMeals = JSON.parse(stored);
        }
      } catch (e) {}

      const combined = [...cloudMeals];
      for (const loc of localMeals) {
        if (deletedIds.includes(loc.id) || deletedIds.includes(loc.localId)) {
          continue;
        }
        const exists = combined.some(
          (m) =>
            m.id === loc.id ||
            (loc.localId && (m.localId === loc.localId || m.id === loc.localId)) ||
            (m.title === loc.title && m.time === loc.time && m.date === loc.date)
        );
        if (!exists && String(loc.id || '').startsWith('meal_')) {
          combined.push({ ...loc, date: normalizeMealDate(loc) });
        }
      }

      // Sort newest first by date then createdAtIso/createdAt
      combined.sort((a, b) => {
        const dateCmp = String(b.date || '').localeCompare(String(a.date || ''));
        if (dateCmp !== 0) return dateCmp;
        const aTime = a.createdAtIso || '';
        const bTime = b.createdAtIso || '';
        return String(bTime).localeCompare(String(aTime));
      });

      await AsyncStorage.setItem(
        MEALS_CACHE_KEY(uid),
        JSON.stringify(combined.slice(0, 100))
      ).catch(() => {});
      callback(combined);
    },
    (err) => {
      console.warn('Firestore meals listen warning (using local):', err.message);
      AsyncStorage.getItem(MEALS_CACHE_KEY(uid)).then((cached) => {
        if (cached) callback(JSON.parse(cached));
      });
    }
  );
};

/**
 * Delete a meal from the user's collection
 */
export const deleteMeal = async (uid, mealId) => {
  if (!uid || !mealId) return { success: false, error: 'Invalid parameters' };

  await addDeletedId(uid, mealId);

  try {
    const stored = await AsyncStorage.getItem(MEALS_CACHE_KEY(uid));
    if (stored) {
      const parsed = JSON.parse(stored);
      const target = parsed.find((m) => m.id === mealId || m.localId === mealId);
      if (target?.localId) await addDeletedId(uid, target.localId);
      if (target?.id) await addDeletedId(uid, target.id);
      const list = parsed.filter((m) => m.id !== mealId && m.localId !== mealId);
      await AsyncStorage.setItem(MEALS_CACHE_KEY(uid), JSON.stringify(list));
    }
  } catch (err) {
    console.warn('AsyncStorage deleteMeal cache error:', err);
  }

  if (String(mealId).startsWith('meal_')) {
    return { success: true, localOnly: true };
  }

  try {
    const mealDocRef = doc(db, 'users', uid, 'meals', mealId);
    await deleteDoc(mealDocRef);
    return { success: true };
  } catch (error) {
    console.warn('Firestore deleteMeal error (removed locally):', error.message);
    return { success: true };
  }
};

/**
 * Save daily water intake (glasses) for the user
 */
export const saveWaterIntake = async (uid, glasses) => {
  if (!uid) return { success: false, error: 'User must be authenticated' };
  const today = getLocalDateString();

  try {
    await AsyncStorage.setItem(`mealmentor_water_${uid}_${today}`, String(glasses));
  } catch (err) {
    console.warn('AsyncStorage saveWater error:', err);
  }

  try {
    const waterDocRef = doc(db, 'users', uid, 'water', today);
    await setDoc(
      waterDocRef,
      {
        glasses,
        date: today,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return { success: true };
  } catch (error) {
    console.warn('Firestore saveWaterIntake warning (saved locally):', error.message);
    return { success: true };
  }
};

/**
 * Real-time listener for today's water intake
 */
export const subscribeToWaterIntake = (uid, callback) => {
  if (!uid) return () => {};
  const today = getLocalDateString();

  AsyncStorage.getItem(`mealmentor_water_${uid}_${today}`)
    .then((val) => {
      if (val !== null) callback(parseInt(val, 10) || 0);
    })
    .catch(() => {});

  const waterDocRef = doc(db, 'users', uid, 'water', today);
  return onSnapshot(
    waterDocRef,
    (docSnap) => {
      if (docSnap.exists()) {
        const val = docSnap.data().glasses || 0;
        AsyncStorage.setItem(`mealmentor_water_${uid}_${today}`, String(val)).catch(() => {});
        callback(val);
      } else {
        callback(0);
      }
    },
    (err) => {
      console.warn('Firestore water listen warning (using local):', err.message);
      AsyncStorage.getItem(`mealmentor_water_${uid}_${today}`).then((val) => {
        if (val !== null) callback(parseInt(val, 10) || 0);
      });
    }
  );
};

/**
 * Save an AI chat message to user's chat subcollection
 */
export const saveChatMessage = async (uid, message) => {
  if (!uid) return { success: false, error: 'User must be authenticated' };
  try {
    const chatCol = collection(db, 'users', uid, 'chats');
    const docRef = await addDoc(chatCol, {
      ...message,
      createdAt: serverTimestamp(),
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.warn('Firestore saveChatMessage warning:', error.message);
    return { success: true, id: `chat_${Date.now()}` };
  }
};

/**
 * Subscribe to recent AI chat messages
 */
export const subscribeToChatMessages = (uid, callback) => {
  if (!uid) return () => {};
  const chatCol = collection(db, 'users', uid, 'chats');
  const q = query(chatCol, orderBy('createdAt', 'asc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const messages = [];
      snapshot.forEach((docSnap) => {
        messages.push({ ...docSnap.data(), id: docSnap.id });
      });
      callback(messages);
    },
    (err) => console.warn('Firestore chat listen warning:', err.message)
  );
};
