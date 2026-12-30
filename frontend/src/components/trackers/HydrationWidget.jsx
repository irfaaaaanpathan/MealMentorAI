import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import GlassSurface from '../GlassSurface';
import { useTheme } from '../../context/ThemeContext';
import { colors as baseColors } from '../../theme/colors';
import { typography } from '../../theme/typography';

export default function HydrationWidget({
  waterGlasses = 5,
  targetGlasses = 8,
  mlPerGlass = 250,
  onUpdateWater,
}) {
  const { colors } = useTheme();
  const currentMl = waterGlasses * mlPerGlass;
  const targetMl = targetGlasses * mlPerGlass;
  const progress = Math.min(1, waterGlasses / Math.max(1, targetGlasses));

  return (
    <GlassSurface borderRadius={20} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.iconCircle, { backgroundColor: '#E0F2FE' }]}>
            <MaterialIcons name="local-drink" size={22} color="#0284C7" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.textMain }]}>Hydration</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {currentMl.toLocaleString()} ml of {targetMl.toLocaleString()} ml target
            </Text>
          </View>
        </View>

        <View style={[styles.countBadge, { backgroundColor: colors.surfaceContainerLow }]}>
          <Text style={styles.countNumber}>{waterGlasses}</Text>
          <Text style={[styles.countTotal, { color: colors.textMuted }]}>/{targetGlasses} glasses</Text>
        </View>
      </View>

      {/* Visual Glass Fill Indicators */}
      <View style={styles.glassesRow}>
        {Array.from({ length: targetGlasses }).map((_, idx) => {
          const isFilled = idx < waterGlasses;
          return (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.7}
              onPress={() => onUpdateWater && onUpdateWater(idx + 1 === waterGlasses ? idx : idx + 1)}
              style={[styles.glassPill, isFilled && styles.glassPillFilled]}
            >
              <MaterialIcons
                name="water-drop"
                size={14}
                color={isFilled ? '#0284C7' : '#CBD5E1'}
              />
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Progress Bar & Quick Actions */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <View style={styles.actionRow}>
        <Text style={styles.pacingText}>
          {progress >= 1 ? 'Optimal hydration goal achieved!' : `${Math.max(0, targetGlasses - waterGlasses)} glasses left to drink`}
        </Text>
        <View style={styles.btnRow}>
          <TouchableOpacity
            style={styles.stepBtn}
            onPress={() => onUpdateWater && onUpdateWater(Math.max(0, waterGlasses - 1))}
            activeOpacity={0.7}
          >
            <MaterialIcons name="remove" size={16} color="#0284C7" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.stepBtn, styles.stepBtnAdd]}
            onPress={() => onUpdateWater && onUpdateWater(waterGlasses + 1)}
            activeOpacity={0.7}
          >
            <MaterialIcons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addBtnText}>+250ml</Text>
          </TouchableOpacity>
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
  countBadge: {
    alignItems: 'flex-end',
  },
  countNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0284C7',
    fontFamily: typography?.titleMd?.fontFamily || 'System',
  },
  countTotal: {
    ...typography.labelCaps,
    fontSize: 10,
    color: colors.textMuted,
  },
  glassesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
    gap: 6,
  },
  glassPill: {
    flex: 1,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.12)',
  },
  glassPillFilled: {
    backgroundColor: '#E0F2FE',
    borderColor: '#0284C7',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
    marginTop: 4,
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#0284C7',
    borderRadius: 3,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pacingText: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F0F9FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepBtnAdd: {
    width: 'auto',
    paddingHorizontal: 12,
    flexDirection: 'row',
    backgroundColor: '#0284C7',
    gap: 4,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    fontFamily: typography?.bodySm?.fontFamily || 'System',
  },
});
