import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '../context/ThemeContext';

let NativeGlassView = null;
let checkLiquidGlass = () => false;
try {
  const glassMod = require('expo-glass-effect');
  NativeGlassView = glassMod.GlassView || null;
  checkLiquidGlass = glassMod.isLiquidGlassAvailable || (() => false);
} catch {
  NativeGlassView = null;
  checkLiquidGlass = () => false;
}

export function isNativeLiquidGlassSupported() {
  try {
    return Platform.OS === 'ios' && Boolean(NativeGlassView) && Boolean(checkLiquidGlass());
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
      <BlurView
        intensity={blurIntensity}
        tint="light"
        experimentalBlurMethod="dimezisBlurView"
        style={StyleSheet.absoluteFill}
      />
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
