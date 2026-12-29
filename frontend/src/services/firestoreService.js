import {
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
} from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../config/firebase';

/**
 * Save or update user health profile & clinical targets
 * Automatically caches locally so user is never blocked by network or rule permission errors
 */
export const saveUserProfile = async (uid, profileData) => {
  if (!uid) return { success: false, error: 'No user ID provided' };

  // Always cache locally in AsyncStorage for resilient offline/multiplatform experience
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
    // Return success since profile is safely cached locally and available immediately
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
      // Keep local cache fresh
      AsyncStorage.setItem(`mealmentor_profile_${uid}`, JSON.stringify(data)).catch(() => {});
      return data;
    }
  } catch (error) {
    console.warn('Firestore getUserProfile warning (reading local cache):', error.message);
  }

  // Fallback to local cache if Firestore call failed or permission was denied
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

  const localId = `meal_${Date.now()}`;
  const mealPayload = {
    id: localId,
    ...mealData,
    createdAt: new Date().toISOString(),
  };

  // Cache meal in local meals list
  try {
    const stored = await AsyncStorage.getItem(`mealmentor_meals_${uid}`);
    const list = stored ? JSON.parse(stored) : [];
    list.unshift(mealPayload);
    await AsyncStorage.setItem(`mealmentor_meals_${uid}`, JSON.stringify(list.slice(0, 50)));
  } catch (err) {
    console.warn('AsyncStorage meal cache error:', err);
  }

  try {
    const mealsCol = collection(db, 'users', uid, 'meals');
    const docRef = await addDoc(mealsCol, {
      ...mealData,
      createdAt: serverTimestamp(),
    });
    return { success: true, id: docRef.id };
  } catch (error) {
    console.warn('Firestore logMeal warning (saved locally):', error.message);
    return { success: true, id: localId, localOnly: true };
  }
};

/**
 * Real-time listener for user profile updates with local storage fallback
 */
export const subscribeToUserProfile = (uid, callback) => {
  if (!uid) return () => {};

  // First check local cache to immediately populate UI without delay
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
 * Real-time listener for recently logged meals with resilient local storage fallback
 */
export const subscribeToMeals = (uid, callback) => {
  if (!uid) return () => {};

  // Immediately read local cached meals so UI is never empty
  AsyncStorage.getItem(`mealmentor_meals_${uid}`)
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
  const q = query(mealsCol, orderBy('createdAt', 'desc'), limit(30));
  return onSnapshot(
    q,
    async (snapshot) => {
      const cloudMeals = [];
      snapshot.forEach((doc) => {
        cloudMeals.push({ id: doc.id, ...doc.data() });
      });

      // Merge with local meals so newly logged items are never erased if cloud is empty or syncing
      let localMeals = [];
      try {
        const stored = await AsyncStorage.getItem(`mealmentor_meals_${uid}`);
        if (stored) {
          localMeals = JSON.parse(stored);
        }
      } catch (e) {}

      const combined = [...cloudMeals];
      for (const loc of localMeals) {
        const exists = combined.some(
          (m) =>
            m.id === loc.id ||
            (m.title === loc.title && m.time === loc.time && m.date === loc.date)
        );
        if (!exists) {
          combined.push(loc);
        }
      }

      await AsyncStorage.setItem(
        `mealmentor_meals_${uid}`,
        JSON.stringify(combined.slice(0, 50))
      ).catch(() => {});
      callback(combined);
    },
    (err) => {
      console.warn('Firestore meals listen warning (using local):', err.message);
      AsyncStorage.getItem(`mealmentor_meals_${uid}`).then((cached) => {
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

  // Update local cache
  try {
    const stored = await AsyncStorage.getItem(`mealmentor_meals_${uid}`);
    if (stored) {
      const list = JSON.parse(stored).filter((m) => m.id !== mealId);
      await AsyncStorage.setItem(`mealmentor_meals_${uid}`, JSON.stringify(list));
    }
  } catch (err) {
    console.warn('AsyncStorage deleteMeal cache error:', err);
  }

  try {
    const mealDocRef = doc(db, 'users', uid, 'meals', mealId);
    const { deleteDoc } = await import('firebase/firestore');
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
  const today = new Date().toISOString().split('T')[0];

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
  const today = new Date().toISOString().split('T')[0];

  // Immediately notify from local storage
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
      snapshot.forEach((doc) => {
        messages.push({ id: doc.id, ...doc.data() });
      });
      callback(messages);
    },
    (err) => console.warn('Firestore chat listen warning:', err.message)
  );
};
