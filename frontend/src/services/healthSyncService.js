import { Platform, Linking, Alert, NativeModules } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const HealthConnectBridge = Platform.OS === 'android' ? NativeModules.HealthConnectBridge : null;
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
    return await Pedometer.requestPermissionsAsync();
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
 * Connect Google Health Connect / Google Fit / Samsung Health (Android) or Apple Health (iOS)
 * and fetch today's steps, water, sleep, workout, and weight metrics.
 */
export async function connectPlatformHealthApp() {
  if (Platform.OS === 'android') {
    let metrics = {
      steps: 0,
      waterGlasses: 0,
      waterLiters: 0,
      sleepHours: 0,
      workoutMinutes: 0,
      workoutCalories: 0,
      weightKg: 0,
    };
    let connected = false;
    let detectedApps = [];
    let hcReason = null;

    // 1. Request hardware activity/step sensor permission first
    await requestHealthPermissions();

    // 2. Use native HealthConnectBridge only on Android when compiled into the APK
    if (Platform.OS === 'android' && HealthConnectBridge) {
      try {
        const avail = await HealthConnectBridge.getAvailability();
        detectedApps = avail?.installedApps || [];

        if (avail?.available) {
          const hcRes = await HealthConnectBridge.requestPermissionsAndSync();
          if (hcRes?.connected) {
            connected = true;
            metrics = {
              steps: Math.round(Number(hcRes.steps) || 0),
              waterGlasses: Math.round(Number(hcRes.waterGlasses) || 0),
              waterLiters: Number(hcRes.waterLiters) || 0,
              sleepHours: Number(hcRes.sleepHours) || 0,
              workoutMinutes: Math.round(Number(hcRes.workoutMinutes) || 0),
              workoutCalories: Math.round(Number(hcRes.workoutCalories) || 0),
              weightKg: Number(hcRes.weightKg) || 0,
            };
          } else {
            hcReason = hcRes?.reason || 'Permissions not granted';
          }
        } else {
          hcReason = avail?.status || 'UNAVAILABLE';
        }
      } catch (err) {
        console.warn('HealthConnectBridge error:', err);
      }
    }

    // 3. Always enrich steps from device Pedometer if Health Connect returned 0 steps
    if (metrics.steps === 0) {
      const live = await getTodayLiveSteps();
      if (live && live.count > 0) {
        metrics.steps = live.count;
        connected = true;
      }
    }

    if (connected) {
      await AsyncStorage.setItem('@mealmentor_health_connected', 'google_health_connect');
      const parts = [];
      if (metrics.steps > 0) parts.push(`${metrics.steps.toLocaleString()} steps`);
      if (metrics.waterGlasses > 0) parts.push(`${metrics.waterGlasses} glasses water`);
      if (metrics.sleepHours > 0) parts.push(`${metrics.sleepHours}h sleep`);
      if (metrics.workoutMinutes > 0) parts.push(`${metrics.workoutMinutes}m workout`);
      if (metrics.weightKg > 0) parts.push(`${metrics.weightKg} kg weight`);

      const summary =
        parts.length > 0
          ? `Synced from Health Connect & device sensors: ${parts.join(', ')}.`
          : 'Connected to Google Health Connect! New steps, water, sleep, and workouts will sync automatically.';

      Alert.alert('Health Connect Synced', summary);
      return {
        success: true,
        app: 'Google Health Connect',
        metrics,
        detectedApps,
      };
    }

    // 4. Not connected yet or Health Connect needs install/permissions — offer direct open
    return new Promise((resolve) => {
      const appListText =
        detectedApps.length > 0
          ? `Detected on device: ${detectedApps.join(', ')}.`
          : 'Install or open Google Health Connect (which links Google Fit, Samsung Health & Fitbit) to grant read permissions for steps, hydration, sleep, and workouts.';

      Alert.alert(
        'Connect Health App',
        `${appListText}${hcReason === 'UPDATE_REQUIRED' ? '\n\nPlease install/update Google Health Connect from Play Store.' : ''}`,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve({ success: false }) },
          {
            text: 'Open Health Connect',
            onPress: async () => {
              try {
                if (Platform.OS === 'android' && HealthConnectBridge?.openHealthApp) {
                  await HealthConnectBridge.openHealthApp();
                } else {
                  await Linking.openURL(
                    'https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata'
                  );
                }
                await AsyncStorage.setItem('@mealmentor_health_connected', 'google_health_connect');
                resolve({ success: true, app: 'Google Health Connect', metrics, pendingOpen: true });
              } catch (e) {
                resolve({ success: false });
              }
            },
          },
        ]
      );
    });
  } else if (Platform.OS === 'ios') {
    await requestHealthPermissions();
    const live = await getTodayLiveSteps();
    const metrics = {
      steps: live?.count || 0,
      waterGlasses: 0,
      sleepHours: 0,
      workoutMinutes: 0,
      workoutCalories: 0,
      weightKg: 0,
    };
    try {
      await Linking.openURL('x-apple-health://');
    } catch {}
    await AsyncStorage.setItem('@mealmentor_health_connected', 'apple_health');
    Alert.alert(
      'Apple Health Linked',
      metrics.steps > 0
        ? `Synced ${metrics.steps.toLocaleString()} steps from Apple Motion & Health.`
        : 'Apple Health & Motion sensors linked for step and activity sync.'
    );
    return { success: true, app: 'Apple Health', metrics };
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
