import { registerRootComponent } from 'expo';

import App from './App';

// Protect Release builds (iOS & Android) from hard-crashing on non-fatal async/effect JS exceptions
try {
  const errorUtils = global?.ErrorUtils;
  if (errorUtils && typeof errorUtils.getGlobalHandler === 'function' && typeof errorUtils.setGlobalHandler === 'function') {
    const defaultHandler = errorUtils.getGlobalHandler();
    errorUtils.setGlobalHandler((error, isFatal) => {
      try {
        console.warn('MealMentor Global Error Guard:', error?.message || error, 'isFatal=', isFatal);
      } catch {}
      if (typeof __DEV__ !== 'undefined' && __DEV__ && typeof defaultHandler === 'function') {
        defaultHandler(error, isFatal);
      }
    });
  }
} catch {}

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
