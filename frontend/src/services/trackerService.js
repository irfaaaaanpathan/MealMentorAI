import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { getLocalDateString } from '../utils/dateUtils';

export const TRACKER_DEFINITIONS = [
  {
    id: 'overview',
    name: 'All-in-One Master Overview',
    subtitle: 'Unified Bento Card: Calories, Steps, Hydration & Activity',
    icon: 'dashboard-customize',
    color: '#005C55',
    isCore: false,
    defaultEnabled: true,
  },
  {
    id: 'food',
    name: 'Food & Calories',
    subtitle: 'Calorie deficit & macronutrient breakdown',
    icon: 'restaurant',
    color: '#005C55',
    isCore: true,
    defaultEnabled: true,
  },
  {
    id: 'hydration',
    name: 'Hydration',
    subtitle: 'Daily water intake & glass tracker',
    icon: 'local-drink',
    color: '#0284C7',
    isCore: false,
    defaultEnabled: true,
  },
  {
    id: 'steps',
    name: 'Steps & Activity',
    subtitle: 'Daily walking steps & distance (Live Sensor Sync)',
    icon: 'directions-walk',
    color: '#10B981',
    isCore: false,
    defaultEnabled: true,
  },
  {
    id: 'workout',
    name: 'Workout & Burn',
    subtitle: 'Active exercise duration & burned calories',
    icon: 'fitness-center',
    color: '#F97316',
    isCore: false,
    defaultEnabled: true,
  },
  {
    id: 'sleep',
    name: 'Sleep & Recovery',
    subtitle: 'Nightly sleep duration & rest quality',
    icon: 'bedtime',
    color: '#7C4DFF',
    isCore: false,
    defaultEnabled: true,
  },
  {
    id: 'medicine',
    name: 'Medicine & Supplements',
    subtitle: 'Daily prescriptions & clinical doses',
    icon: 'medication',
    color: '#EC4899',
    isCore: false,
    defaultEnabled: true,
  },
  {
    id: 'weight',
    name: 'Weight & Body Composition',
    subtitle: 'Weight tracking towards goal BMI',
    icon: 'monitor-weight',
    color: '#F59E0B',
    isCore: false,
    defaultEnabled: true,
  },
];

export const DEFAULT_TRACKER_PREFS = {
  overview: true,
  food: true,
  hydration: true,
  steps: true,
  workout: true,
  sleep: true,
  medicine: true,
  weight: true,
};

export const DEFAULT_TRACKER_DATA = {
  hydration: {
    glasses: 0,
    target: 8,
    mlPerGlass: 250,
  },
  steps: {
    count: 0,
    target: 8000,
    distanceKm: 0,
    caloriesBurned: 0,
  },
  workout: {
    minutes: 0,
    target: 45,
    type: 'Cardio / Walk',
    calories: 0,
  },
  sleep: {
    hours: 0,
    target: 8.0,
    quality: 'Tap to log sleep',
  },
  medicine: [
    { id: 'med_1', name: 'Multivitamin', time: '09:00 AM', taken: false },
    { id: 'med_2', name: 'Omega-3', time: '01:30 PM', taken: false },
  ],
  weight: {
    current: 70.0,
    target: 68.0,
    unit: 'kg',
    lastLoggedDate: 'Tap to update',
  },
};

/**
 * Get active tracker widget visibility preferences
 */
export async function getTrackerPreferences(uid = 'guest') {
  try {
    const cached = await AsyncStorage.getItem(`mealmentor_tracker_prefs_${uid}`);
    if (cached) {
      return { ...DEFAULT_TRACKER_PREFS, ...JSON.parse(cached) };
    }
  } catch (err) {
    console.warn('Tracker preferences read error:', err);
  }
  return DEFAULT_TRACKER_PREFS;
}

/**
 * Save active tracker widget preferences
 */
export async function saveTrackerPreferences(uid = 'guest', prefs) {
  try {
    await AsyncStorage.setItem(`mealmentor_tracker_prefs_${uid}`, JSON.stringify(prefs));
    if (uid && uid !== 'guest' && db) {
      const userRef = doc(db, 'users', uid);
      await setDoc(userRef, { trackerPreferences: prefs, updatedAt: serverTimestamp() }, { merge: true });
    }
    return { success: true };
  } catch (err) {
    console.warn('Tracker preferences save error:', err);
    return { success: true, warning: err.message };
  }
}

/**
 * Get today's data for all trackers
 */
export async function getDailyTrackersData(uid = 'guest') {
  const today = getLocalDateString();
  try {
    const cached = await AsyncStorage.getItem(`mealmentor_trackers_${uid}_${today}`);
    if (cached) {
      return { ...DEFAULT_TRACKER_DATA, ...JSON.parse(cached) };
    }
  } catch (err) {
    console.warn('Trackers data read error:', err);
  }
  return DEFAULT_TRACKER_DATA;
}

/**
 * Save updated tracker data (e.g. sleep, steps, medicine, weight, workout)
 */
export async function saveDailyTrackersData(uid = 'guest', data) {
  if (!data || typeof data !== 'object') {
    return { success: false, error: 'Invalid tracker payload' };
  }
  const today = getLocalDateString();
  try {
    await AsyncStorage.setItem(`mealmentor_trackers_${uid}_${today}`, JSON.stringify(data));
    if (uid && uid !== 'guest' && db) {
      const trackerDoc = doc(db, 'users', uid, 'trackers', today);
      await setDoc(trackerDoc, { ...data, date: today, updatedAt: serverTimestamp() }, { merge: true });
    }
    return { success: true };
  } catch (err) {
    console.warn('Trackers data save error:', err);
    return { success: true, warning: err.message };
  }
}
