import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { useTheme } from '../context/ThemeContext';

let cachedBlurView;
function getBlurView() {
  if (cachedBlurView !== undefined) return cachedBlurView;
  try {
    cachedBlurView = require('expo-blur').BlurView || null;
  } catch {
    cachedBlurView = null;
  }
  return cachedBlurView;
}

let cachedGlassMod;
function getGlassModule() {
  if (Platform.OS !== 'ios') return null;
  if (cachedGlassMod !== undefined) return cachedGlassMod;
  try {
    cachedGlassMod = require('expo-glass-effect');
  } catch {
    cachedGlassMod = null;
  }
  return cachedGlassMod;
}

export function isNativeLiquidGlassSupported() {
  try {
    if (Platform.OS !== 'ios') return false;
    const glassMod = getGlassModule();
    if (!glassMod || !glassMod.GlassView) return false;
    const hasLiquidGlass =
      typeof glassMod.isLiquidGlassAvailable === 'function'
        ? glassMod.isLiquidGlassAvailable()
        : false;
    const hasApi =
      typeof glassMod.isGlassEffectAPIAvailable === 'function'
        ? glassMod.isGlassEffectAPIAvailable()
        : true;
    return Boolean(hasLiquidGlass && hasApi);
  } catch {
    return false;
  }
}

/**
 * Adaptive surface supporting Light, Dark, and iOS Liquid Glass (native UIGlassEffect
 * on iOS 26+ with BlurView frosted glass fallback on earlier iOS / Android / Web).
 */
export default function GlassSurface({
  children,
  style,
  borderRadius = 20,
  tintColor,
  interactive = false,
  subtle = false,
}) {
  const {
    isGlass,
    isDark,
    glassTransparency,
    glassFillOpacity,
    glassSubtleOpacity,
    blurIntensity,
    colors,
  } = useTheme();

  if (!isGlass) {
    return (
      <View
        style={[
          {
            backgroundColor: subtle ? colors.surfaceMuted : colors.surfaceCard,
            borderRadius,
            borderWidth: isDark ? 1 : 0,
            borderColor: colors.cardBorder,
          },
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  const fillAlpha = subtle ? glassSubtleOpacity : glassFillOpacity;
  const effectiveTint = tintColor || `rgba(255, 255, 255, ${Math.min(0.68, fillAlpha * 0.72).toFixed(2)})`;
  const glassStyleMode = glassTransparency >= 55 ? 'clear' : 'regular';

  if (isNativeLiquidGlassSupported()) {
    const NativeGlassView = getGlassModule()?.GlassView;
    if (NativeGlassView) {
      return (
        <NativeGlassView
          glassEffectStyle={glassStyleMode}
          tintColor={effectiveTint}
          isInteractive={interactive}
          style={[
            styles.nativeGlassBase,
            {
              borderRadius,
              borderColor: colors.cardBorder,
            },
            style,
          ]}
        >
          {children}
        </NativeGlassView>
      );
    }
  }

  const BlurView = getBlurView();

  return (
    <View
      style={[
        styles.blurContainer,
        {
          borderRadius,
          borderColor: colors.cardBorder,
        },
        style,
      ]}
    >
      {BlurView ? (
        <BlurView
          intensity={blurIntensity}
          tint="light"
          blurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : undefined}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: tintColor || `rgba(255, 255, 255, ${fillAlpha})` },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  nativeGlassBase: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  blurContainer: {
    overflow: 'hidden',
    borderWidth: 1,
  },
});
