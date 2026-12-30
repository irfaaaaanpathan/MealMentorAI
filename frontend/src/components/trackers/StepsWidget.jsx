import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import GlassSurface from '../GlassSurface';
import { useTheme } from '../../context/ThemeContext';
import { colors as baseColors } from '../../theme/colors';
import { typography } from '../../theme/typography';

export default function StepsWidget({
  steps = 0,
  targetSteps = 8000,
  distanceKm = 0,
  caloriesBurned = 0,
  onAddSteps,
}) {
  const { colors } = useTheme();
  const progress = Math.min(1, steps / Math.max(1, targetSteps));

  return (
    <GlassSurface borderRadius={20} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.iconCircle, { backgroundColor: '#DCFCE7' }]}>
            <MaterialIcons name="directions-walk" size={22} color="#10B981" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.textMain }]}>Steps & Activity</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>Daily metabolic motion target</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => onAddSteps && onAddSteps(500)}
          activeOpacity={0.7}
        >
          <MaterialIcons name="add" size={16} color="#10B981" />
          <Text style={styles.addBtnText}>+500</Text>
        </TouchableOpacity>
      </View>

      {/* Main Steps Display */}
      <View style={styles.metricRow}>
        <View>
          <Text style={[styles.stepNumber, { color: colors.textMain }]}>{steps.toLocaleString()}</Text>
          <Text style={[styles.stepTarget, { color: colors.textMuted }]}>of {targetSteps.toLocaleString()} daily steps</Text>
        </View>
        <View style={styles.percentPill}>
          <Text style={styles.percentText}>{Math.round(progress * 100)}%</Text>
        </View>
      </View>

      {/* Progress Track */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      {/* Sub Stats: Distance & Calories */}
      <View style={styles.subStatsRow}>
        <View style={styles.subStatItem}>
          <MaterialIcons name="straighten" size={15} color={colors.textMuted} />
          <Text style={styles.subStatLabel}>Distance:</Text>
          <Text style={styles.subStatValue}>{distanceKm} km</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.subStatItem}>
          <MaterialIcons name="local-fire-department" size={15} color="#F97316" />
          <Text style={styles.subStatLabel}>Active Burn:</Text>
          <Text style={styles.subStatValue}>{caloriesBurned} kcal</Text>
        </View>
      </View>
    </GlassSurface>
  );
}

const colors = baseColors;

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    ...typography.titleSm,
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.textMuted,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 2,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10B981',
    fontFamily: typography?.bodySm?.fontFamily || 'System',
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stepNumber: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textMain,
    fontFamily: typography?.titleMd?.fontFamily || 'System',
  },
  stepTarget: {
    ...typography.bodySm,
    color: colors.textMuted,
    marginTop: 2,
  },
  percentPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  percentText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#15803D',
    fontFamily: typography?.bodySm?.fontFamily || 'System',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 3,
  },
  subStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.04)',
  },
  subStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subStatLabel: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textMuted,
  },
  subStatValue: {
    ...typography.bodySm,
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMain,
  },
  statDivider: {
    width: 1,
    height: 14,
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
});
