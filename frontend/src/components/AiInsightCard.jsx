import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import GlassSurface from './GlassSurface';
import { useTheme } from '../context/ThemeContext';
import { colors as baseColors } from '../theme/colors';
import { typography } from '../theme/typography';

export default function AiInsightCard({
  title = 'AI Insight',
  badge = 'Proactive',
  message = 'Your fat intake is slightly below optimal for sustained energy today. Adding half an avocado or a handful of almonds to your next meal will bridge this gap perfectly.',
  actionText = 'View Snack Options',
  onActionPress,
}) {
  const { colors, isDark, isGlass, glassFillOpacity } = useTheme();
  const cardBg = isDark
    ? '#112523'
    : isGlass
      ? `rgba(240, 253, 244, ${Math.min(0.84, glassFillOpacity + 0.08).toFixed(2)})`
      : '#F0FDF4';

  return (
    <GlassSurface
      borderRadius={20}
      tintColor={isGlass ? cardBg : undefined}
      style={[
        styles.card,
        !isGlass && { backgroundColor: cardBg },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <MaterialIcons name="lightbulb" size={20} color="#FFFFFF" />
        </View>
        <View style={styles.titleArea}>
          <View style={styles.titleBadgeRow}>
            <Text style={[styles.title, { color: colors.onSurface }]}>{title}</Text>
            <View style={styles.pillBadge}>
              <Text style={styles.pillText}>{badge}</Text>
            </View>
          </View>
          <Text style={[styles.message, { color: colors.onSurfaceVariant }]}>{message}</Text>

          {actionText && (
            <TouchableOpacity
              style={[
                styles.actionButton,
                { backgroundColor: isDark ? colors.surfaceMuted : '#FFFFFF' },
              ]}
              onPress={onActionPress}
              activeOpacity={0.8}
            >
              <Text style={[styles.actionButtonText, { color: colors.primary }]}>{actionText}</Text>
              <MaterialIcons name="arrow-forward" size={16} color={colors.primary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </GlassSurface>
  );
}

const colors = baseColors;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F0FDF4',
    borderRadius: 20,
    padding: 18,
    borderWidth: 0,
    elevation: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    elevation: 2,
  },
  titleArea: {
    flex: 1,
    marginLeft: 12,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  title: {
    ...typography.headlineSm,
    fontSize: 15,
    fontWeight: '700',
    color: colors.onSurface,
  },
  pillBadge: {
    backgroundColor: colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  pillText: {
    ...typography.labelCaps,
    fontSize: 9,
    color: colors.onSecondaryContainer,
    fontWeight: '700',
  },
  message: {
    ...typography.bodyMd,
    color: colors.onSurfaceVariant,
    lineHeight: 20,
  },
  actionButton: {
    alignSelf: 'flex-start',
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 0,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    gap: 6,
  },
  actionButtonText: {
    ...typography.labelCaps,
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
    textTransform: 'none',
  },
});
