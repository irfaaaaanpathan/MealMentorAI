import { NativeModules, Platform } from 'react-native';

const WidgetBridge = Platform.OS === 'android' ? NativeModules.WidgetBridge : null;
const IosWidgetBridge = Platform.OS === 'ios' ? NativeModules.IosWidgetBridge : null;

/**
 * Synchronize daily nutrition macros, enabled trackers, and theme settings
 * with both Android and iOS Home Screen Widgets.
 */
export const syncWidgetsWithApp = (stats = {}) => {
  const payload = {
    calories: Math.round(Number(stats.calories) || 0),
    targetCalories: Math.round(Number(stats.targetCalories) || 2100),
    protein: Math.round(Number(stats.protein) || 0),
    targetProtein: Math.round(Number(stats.targetProtein) || 125),
    carbs: Math.round(Number(stats.carbs) || 0),
    targetCarbs: Math.round(Number(stats.targetCarbs) || 220),
    fat: Math.round(Number(stats.fat) || 0),
    targetFat: Math.round(Number(stats.targetFat) || 55),
    steps: Math.round(Number(stats.steps) || 0),
    targetSteps: Math.round(Number(stats.targetSteps) || 8000),
    water: Math.round(Number(stats.water) || 0),
    targetWater: Math.round(Number(stats.targetWater) || 8),
    sleep: Number((Number(stats.sleep) || 0).toFixed(1)),
    targetSleep: Number((Number(stats.targetSleep) || 8.0).toFixed(1)),
    workout: Math.round(Number(stats.workout) || 0),
    targetWorkout: Math.round(Number(stats.targetWorkout) || 45),
    medicineTaken: Math.round(Number(stats.medicineTaken) || 0),
    medicineTotal: Math.round(Number(stats.medicineTotal) || 0),
    weight: Number((Number(stats.weight) || 70).toFixed(1)),
    targetWeight: Number((Number(stats.targetWeight) || 68).toFixed(1)),
    enabledTrackers: Array.isArray(stats.enabledTrackers)
      ? stats.enabledTrackers
      : ['food', 'hydration', 'steps', 'workout', 'sleep', 'medicine', 'weight'],
    themeMode: stats.themeMode || 'light',
    glassTransparency: Math.round(Number(stats.glassTransparency) || 55),
    updatedAt: Date.now(),
  };

  try {
    if (Platform.OS === 'android' && WidgetBridge) {
      if (typeof WidgetBridge.updateWidgetJson === 'function') {
        WidgetBridge.updateWidgetJson(JSON.stringify(payload));
      } else if (typeof WidgetBridge.updateWidgetData === 'function') {
        WidgetBridge.updateWidgetData(
          payload.calories,
          payload.targetCalories,
          payload.steps,
          payload.targetSteps,
          payload.water,
          payload.targetWater,
          payload.sleep,
          payload.targetSleep,
          payload.workout
        );
      }
    } else if (Platform.OS === 'ios' && IosWidgetBridge) {
      if (typeof IosWidgetBridge.updateWidgetJson === 'function') {
        IosWidgetBridge.updateWidgetJson(JSON.stringify(payload));
      }
    }
  } catch (err) {
    console.warn('Live Widget Sync Warning:', err);
  }
};
