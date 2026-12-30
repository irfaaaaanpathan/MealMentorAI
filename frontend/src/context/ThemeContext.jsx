import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors as baseColors } from '../theme/colors';

const THEME_STORAGE_KEY = 'mealmentor_theme_settings_v1';

export const THEME_MODES = [
  {
    id: 'light',
    label: 'Light',
    subtitle: 'Crisp clinical white',
    icon: 'light-mode',
  },
  {
    id: 'dark',
    label: 'Dark',
    subtitle: 'Low-glare obsidian',
    icon: 'dark-mode',
  },
  {
    id: 'glass',
    label: 'Liquid Glass',
    subtitle: 'iOS translucent depth',
    icon: 'auto-awesome',
  },
];

export const GLASS_LEVEL_PRESETS = [
  { value: 25, label: 'Frosted', desc: 'Dense matte blur' },
  { value: 50, label: 'Balanced', desc: 'iOS Liquid Glass' },
  { value: 75, label: 'Airy', desc: 'High translucency' },
  { value: 90, label: 'Crystal', desc: 'Ultra clear rim' },
];

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeMode, setThemeModeState] = useState('light');
  const [glassTransparency, setGlassTransparencyState] = useState(55);

  useEffect(() => {
    let mounted = true;
    try {
      AsyncStorage.getItem(THEME_STORAGE_KEY)
        .then((raw) => {
          if (!mounted || !raw) return;
          try {
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return;
            if (parsed.mode && ['light', 'dark', 'glass'].includes(parsed.mode)) {
              setThemeModeState(parsed.mode);
            }
            if (typeof parsed.glassTransparency === 'number') {
              const clamped = Math.min(95, Math.max(15, Math.round(parsed.glassTransparency)));
              setGlassTransparencyState(clamped);
            }
          } catch {}
        })
        .catch(() => {});
    } catch {}
    return () => {
      mounted = false;
    };
  }, []);

  const persist = useCallback((nextMode, nextTransparency) => {
    AsyncStorage.setItem(
      THEME_STORAGE_KEY,
      JSON.stringify({ mode: nextMode, glassTransparency: nextTransparency })
    ).catch(() => {});
  }, []);

  const setThemeMode = useCallback(
    (nextMode) => {
      if (!['light', 'dark', 'glass'].includes(nextMode)) return;
      setThemeModeState(nextMode);
      persist(nextMode, glassTransparency);
    },
    [glassTransparency, persist]
  );

  const setGlassTransparency = useCallback(
    (val) => {
      const clamped = Math.min(95, Math.max(15, Math.round(Number(val) || 55)));
      setGlassTransparencyState(clamped);
      persist(themeMode, clamped);
    },
    [themeMode, persist]
  );

  const value = useMemo(() => {
    const isDark = themeMode === 'dark';
    const isGlass = themeMode === 'glass';
    // Higher transparency (15..95) -> lower white fill opacity & lighter blur intensity
    const ratio = glassTransparency / 100;
    const glassFillOpacity = +(Math.max(0.2, 0.9 - ratio * 0.68)).toFixed(2);
    const glassSubtleOpacity = +(Math.max(0.14, 0.72 - ratio * 0.54)).toFixed(2);
    const blurIntensity = Math.round(Math.max(14, 84 - ratio * 60));

    const palette = isDark
      ? {
          ...baseColors,
          background: '#091114',
          bgCreamSurface: '#091114',
          surface: '#0F1B20',
          surfaceBackground: '#0F1B20',
          surfaceCard: '#132228',
          surfaceMuted: '#172A31',
          surfaceContainerLowest: '#0F1B20',
          surfaceContainerLow: '#172A31',
          surfaceContainer: '#1D333B',
          surfaceContainerHigh: '#233D47',
          surfaceContainerHighest: '#294853',
          textMain: '#F1F5F9',
          textMuted: '#94A3B8',
          onSurface: '#F1F5F9',
          onSurfaceVariant: '#CBD5E1',
          onBackground: '#F1F5F9',
          primary: '#2DD4BF',
          primaryContainer: '#0F766E',
          mintLight: 'rgba(45, 212, 191, 0.16)',
          cardBorder: 'rgba(148, 163, 184, 0.16)',
          divider: 'rgba(148, 163, 184, 0.14)',
          navBackground: 'rgba(15, 27, 32, 0.96)',
          topBarBackground: '#0F1B20',
          ringTrack: '#233D47',
          statusBarStyle: 'light-content',
        }
      : isGlass
        ? {
            ...baseColors,
            background: 'transparent',
            bgCreamSurface: 'transparent',
            surface: `rgba(255, 255, 255, ${glassFillOpacity})`,
            surfaceBackground: `rgba(255, 255, 255, ${glassFillOpacity})`,
            surfaceCard: `rgba(255, 255, 255, ${glassFillOpacity})`,
            surfaceMuted: `rgba(255, 255, 255, ${glassSubtleOpacity})`,
            surfaceContainerLowest: `rgba(255, 255, 255, ${glassFillOpacity})`,
            surfaceContainerLow: `rgba(241, 245, 249, ${glassSubtleOpacity})`,
            surfaceContainer: `rgba(226, 232, 240, ${glassSubtleOpacity})`,
            surfaceContainerHigh: 'rgba(203, 213, 225, 0.45)',
            cardBorder: `rgba(255, 255, 255, ${Math.min(0.92, glassFillOpacity + 0.28).toFixed(2)})`,
            divider: 'rgba(15, 23, 42, 0.08)',
            navBackground: `rgba(255, 255, 255, ${Math.min(0.88, glassFillOpacity + 0.12).toFixed(2)})`,
            topBarBackground: `rgba(255, 255, 255, ${Math.min(0.88, glassFillOpacity + 0.14).toFixed(2)})`,
            ringTrack: 'rgba(148, 163, 184, 0.25)',
            statusBarStyle: 'dark-content',
          }
        : {
            ...baseColors,
            navBackground: 'rgba(255, 255, 255, 0.98)',
            topBarBackground: '#FFFFFF',
            ringTrack: baseColors.surfaceContainerHigh,
            statusBarStyle: 'dark-content',
          };

    return {
      themeMode,
      isDark,
      isGlass,
      glassTransparency,
      glassFillOpacity,
      glassSubtleOpacity,
      blurIntensity,
      colors: palette,
      setThemeMode,
      setGlassTransparency,
    };
  }, [themeMode, glassTransparency, setThemeMode, setGlassTransparency]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      themeMode: 'light',
      isDark: false,
      isGlass: false,
      glassTransparency: 55,
      glassFillOpacity: 0.52,
      glassSubtleOpacity: 0.42,
      blurIntensity: 48,
      colors: {
        ...baseColors,
        navBackground: 'rgba(255, 255, 255, 0.98)',
        topBarBackground: '#FFFFFF',
        ringTrack: baseColors.surfaceContainerHigh,
        statusBarStyle: 'dark-content',
      },
      setThemeMode: () => {},
      setGlassTransparency: () => {},
    };
  }
  return ctx;
}
