import React from 'react';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import ErrorBoundary from './src/components/ErrorBoundary';
import { ThemeProvider } from './src/context/ThemeContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  const safeInitialMetrics =
    initialWindowMetrics && typeof initialWindowMetrics === 'object'
      ? initialWindowMetrics
      : undefined;

  return (
    <ErrorBoundary>
      <SafeAreaProvider initialMetrics={safeInitialMetrics}>
        <ThemeProvider>
          <AppNavigator />
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
