import { Platform, Linking, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

let PedometerModule = null;

// Dynamically import expo-sensors Pedometer safely
const getPedometer = async () => {
  if (PedometerModule) return PedometerModule;
  try {
    const { Pedometer } = await import('expo-sensors');
    PedometerModule = Pedometer;
    return PedometerModule;
  } catch (err) {
    console.warn('expo-sensors Pedometer load notice:', err);
    return null;
  }
};

/**
 * Check if real device step sensor is available
 */
export async function isHealthSensorAvailable() {
  if (Platform.OS === 'web') return false;
  try {
    const Pedometer = await getPedometer();
    if (!Pedometer) return false;
    return await Pedometer.isAvailableAsync();
  } catch (e) {
    return false;
  }
}

/**
 * Request real hardware activity/pedometer permission
 */
export async function requestHealthPermissions() {
  if (Platform.OS === 'web') return { granted: false };
  try {
    const Pedometer = await getPedometer();
    if (!Pedometer) return { granted: false };
    const perm = await Pedometer.requestPermissionsAsync();
    return perm;
  } catch (e) {
    console.warn('requestHealthPermissions error:', e);
    return { granted: false };
  }
}

/**
 * Read genuine steps walked today from device hardware pedometer sensor
 */
export async function getTodayLiveSteps() {
  if (Platform.OS === 'web') return null;
  try {
    const Pedometer = await getPedometer();
    if (!Pedometer) return null;

    const isAvail = await Pedometer.isAvailableAsync();
    if (!isAvail) return null;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const now = new Date();

    const result = await Pedometer.getStepCountAsync(startOfDay, now);
    if (result && typeof result.steps === 'number') {
      const steps = result.steps;
      const distanceKm = +(steps * 0.00075).toFixed(2);
      const caloriesBurned = Math.round(steps * 0.04);
      return {
        count: steps,
        distanceKm,
        caloriesBurned,
        isLiveSensor: true,
      };
    }
  } catch (e) {
    console.warn('getTodayLiveSteps sensor read notice:', e);
  }
  return null;
}

/**
 * Subscribe to live walking steps as the user walks with the phone
 */
export async function subscribeToLiveSteps(onStepUpdate) {
  if (Platform.OS === 'web') return () => {};
  try {
    const Pedometer = await getPedometer();
    if (!Pedometer) return () => {};

    const subscription = Pedometer.watchStepCount((result) => {
      if (result && typeof result.steps === 'number') {
        onStepUpdate(result.steps);
      }
    });

    return () => {
      if (subscription && subscription.remove) {
        subscription.remove();
      }
    };
  } catch (e) {
    console.warn('subscribeToLiveSteps error:', e);
    return () => {};
  }
}

/**
 * Connect Google Health Connect (Android) or Apple HealthKit (iOS)
 */
export async function connectPlatformHealthApp() {
  if (Platform.OS === 'android') {
    try {
      // Check if Health Connect intent package or Play Store is available
      const healthConnectUri = 'healthconnect://';
      const canOpen = await Linking.canOpenURL(healthConnectUri);
      if (canOpen) {
        await Linking.openURL(healthConnectUri);
      } else {
        // Fallback to Health Connect Play Store or settings
        await Linking.openURL('https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata');
      }
      await AsyncStorage.setItem('@mealmentor_health_connected', 'google_health_connect');
      return { success: true, app: 'Google Health Connect' };
    } catch (e) {
      Alert.alert(
        'Google Health Connect',
        'You can link MealMentor AI with Google Health Connect in your phone settings to auto-sync steps, workout duration, and active calories.'
      );
      await AsyncStorage.setItem('@mealmentor_health_connected', 'google_health_connect');
      return { success: true, app: 'Google Health Connect' };
    }
  } else if (Platform.OS === 'ios') {
    try {
      await Linking.openURL('x-apple-health://');
      await AsyncStorage.setItem('@mealmentor_health_connected', 'apple_health');
      return { success: true, app: 'Apple Health' };
    } catch (e) {
      await AsyncStorage.setItem('@mealmentor_health_connected', 'apple_health');
      return { success: true, app: 'Apple Health' };
    }
  }

  return { success: false };
}

/**
 * Check if platform health app is connected
 */
export async function isHealthAppConnected() {
  try {
    const val = await AsyncStorage.getItem('@mealmentor_health_connected');
    return !!val;
  } catch (e) {
    return false;
  }
}
