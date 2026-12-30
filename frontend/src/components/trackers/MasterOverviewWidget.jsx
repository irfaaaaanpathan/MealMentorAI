import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import GlassSurface from '../GlassSurface';
import { useTheme } from '../../context/ThemeContext';
import { colors as baseColors } from '../../theme/colors';
import { typography } from '../../theme/typography';

export default function MasterOverviewWidget({
  caloriesConsumed = 0,
  caloriesTarget = 2100,
  stepsCount = 0,
  stepsTarget = 8000,
  waterGlasses = 0,
  waterTarget = 8,
  sleepHours = 0,
  onNavigateToScan,
  onUpdateWater,
  onConnectHealth,
}) {
  const { colors, isDark } = useTheme();
  const caloriesRemaining = Math.max(0, caloriesTarget - caloriesConsumed);
  const caloriesPct = Math.min(100, Math.round((caloriesConsumed / (caloriesTarget || 1)) * 100));
  const stepsPct = Math.min(100, Math.round((stepsCount / (stepsTarget || 1)) * 100));
  const waterPct = Math.min(100, Math.round((waterGlasses / (waterTarget || 1)) * 100));
  const cellBg = isDark ? colors.surfaceMuted : colors.surfaceContainerLow;
  const trackBg = colors.ringTrack || '#E2E8F0';

  return (
    <GlassSurface borderRadius={22} style={styles.cardContainer}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <View style={styles.titleRow}>
          <View style={[styles.masterIconCircle, { backgroundColor: colors.mintLight }]}>
            <MaterialIcons name="dashboard-customize" size={18} color={colors.primary} />
          </View>
          <View>
            <Text style={[styles.cardTitle, { color: colors.textMain }]}>Daily Master Overview</Text>
            <Text style={[styles.cardSub, { color: colors.textMuted }]}>Unified Health & Metabolic Tracking</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.syncPill} onPress={onConnectHealth} activeOpacity={0.8}>
          <MaterialIcons name="favorite" size={12} color="#10B981" />
          <Text style={styles.syncPillText}>Health Sync</Text>
        </TouchableOpacity>
      </View>

      {/* 2x2 Bento Matrix */}
      <View style={styles.bentoMatrix}>
        {/* Cell 1: Calories */}
        <TouchableOpacity
          style={[styles.bentoCell, { backgroundColor: cellBg, borderColor: colors.cardBorder }]}
          onPress={onNavigateToScan}
          activeOpacity={0.85}
        >
          <View style={styles.cellTop}>
            <View style={[styles.cellIcon, { backgroundColor: 'rgba(0, 92, 85, 0.1)' }]}>
              <MaterialIcons name="local-fire-department" size={16} color={colors.primary} />
            </View>
            <Text style={styles.cellBadge}>{caloriesRemaining} left</Text>
          </View>
          <Text style={[styles.cellValue, { color: colors.textMain }]}>{caloriesConsumed}</Text>
          <Text style={[styles.cellLabel, { color: colors.textMuted }]}>kcal eaten of {caloriesTarget}</Text>
          <View style={[styles.cellProgressTrack, { backgroundColor: trackBg }]}>
            <View style={[styles.cellProgressFill, { width: `${caloriesPct}%`, backgroundColor: '#10B981' }]} />
          </View>
        </TouchableOpacity>

        {/* Cell 2: Steps */}
        <View style={[styles.bentoCell, { backgroundColor: cellBg, borderColor: colors.cardBorder }]}>
          <View style={styles.cellTop}>
            <View style={[styles.cellIcon, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
              <MaterialIcons name="directions-walk" size={16} color="#10B981" />
            </View>
            <Text style={[styles.cellBadge, { color: '#059669', backgroundColor: '#ECFDF5' }]}>
              {stepsPct}%
            </Text>
          </View>
          <Text style={[styles.cellValue, { color: colors.textMain }]}>{stepsCount.toLocaleString()}</Text>
          <Text style={[styles.cellLabel, { color: colors.textMuted }]}>steps of {stepsTarget.toLocaleString()}</Text>
          <View style={[styles.cellProgressTrack, { backgroundColor: trackBg }]}>
            <View style={[styles.cellProgressFill, { width: `${stepsPct}%`, backgroundColor: '#10B981' }]} />
          </View>
        </View>

        {/* Cell 3: Water */}
        <View style={[styles.bentoCell, { backgroundColor: cellBg, borderColor: colors.cardBorder }]}>
          <View style={styles.cellTop}>
            <View style={[styles.cellIcon, { backgroundColor: 'rgba(2, 132, 199, 0.12)' }]}>
              <MaterialIcons name="local-drink" size={16} color="#0284C7" />
            </View>
            {onUpdateWater && (
              <TouchableOpacity
                onPress={() => onUpdateWater(waterGlasses + 1)}
                style={styles.quickAddWater}
                activeOpacity={0.7}
              >
                <MaterialIcons name="add" size={12} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>
          <Text style={[styles.cellValue, { color: colors.textMain }]}>{waterGlasses}</Text>
          <Text style={[styles.cellLabel, { color: colors.textMuted }]}>
            glasses of {waterTarget} ({(waterGlasses * 250 / 1000).toFixed(1)} L)
          </Text>
          <View style={[styles.cellProgressTrack, { backgroundColor: trackBg }]}>
            <View style={[styles.cellProgressFill, { width: `${waterPct}%`, backgroundColor: '#0284C7' }]} />
          </View>
        </View>

        {/* Cell 4: Sleep / Recovery */}
        <View style={[styles.bentoCell, { backgroundColor: cellBg, borderColor: colors.cardBorder }]}>
          <View style={styles.cellTop}>
            <View style={[styles.cellIcon, { backgroundColor: 'rgba(124, 77, 255, 0.12)' }]}>
              <MaterialIcons name="bedtime" size={16} color="#7C4DFF" />
            </View>
            <Text style={[styles.cellBadge, { color: '#6D28D9', backgroundColor: '#F5F3FF' }]}>
              {sleepHours >= 7 ? 'Rest' : 'Active'}
            </Text>
          </View>
          <Text style={[styles.cellValue, { color: colors.textMain }]}>{sleepHours > 0 ? `${sleepHours}h` : '0h'}</Text>
          <Text style={[styles.cellLabel, { color: colors.textMuted }]}>rest recorded</Text>
          <View style={[styles.cellProgressTrack, { backgroundColor: trackBg }]}>
            <View
              style={[
                styles.cellProgressFill,
                { width: `${Math.min(100, Math.round((sleepHours / 8) * 100))}%`, backgroundColor: '#7C4DFF' },
              ]}
            />
          </View>
        </View>
      </View>
    </GlassSurface>
  );
}

const colors = baseColors;

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.08)',
    elevation: 2,
    shadowColor: '#005C55',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  masterIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 92, 85, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textMain,
  },
  cardSub: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  syncPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  bentoMatrix: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  bentoCell: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cellTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cellIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#005C55',
    backgroundColor: '#E0F2F1',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  quickAddWater: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textMain,
  },
  cellLabel: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: 8,
  },
  cellProgressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  cellProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
