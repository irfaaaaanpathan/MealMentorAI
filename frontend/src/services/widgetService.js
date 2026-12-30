import { NativeModules, Platform } from 'react-native';

const WidgetBridge = Platform.OS === 'android' ? NativeModules.WidgetBridge : null;

/**
 * Synchronize daily health stats and calorie counters with Android Home Screen Widgets
 */
export const syncWidgetsWithApp = (stats = {}) => {
  if (Platform.OS !== 'android') return;
  if (!WidgetBridge || typeof WidgetBridge.updateWidgetData !== 'function') {
    return;
  }

  try {
    const calories = Math.round(Number(stats.calories) || 0);
    const targetCalories = Math.round(Number(stats.targetCalories) || 2100);
    const steps = Math.round(Number(stats.steps) || 0);
    const targetSteps = Math.round(Number(stats.targetSteps) || 8000);
    const water = Math.round(Number(stats.water) || 0);
    const targetWater = Math.round(Number(stats.targetWater) || 8);
    const sleep = Number(stats.sleep) || 0.0;
    const targetSleep = Number(stats.targetSleep) || 8.0;
    const workout = Math.round(Number(stats.workout) || 0);

    WidgetBridge.updateWidgetData(
      calories,
      targetCalories,
      steps,
      targetSteps,
      water,
      targetWater,
      sleep,
      targetSleep,
      workout
    );
  } catch (err) {
    console.warn('Live Widget Sync Warning:', err);
  }
};

