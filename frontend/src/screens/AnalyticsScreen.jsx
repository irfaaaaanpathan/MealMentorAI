import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { getLocalDateString, normalizeMealDate } from '../utils/dateUtils';

const { width } = Dimensions.get('window');
const CHART_WIDTH = width - 72;
const CHART_HEIGHT = 160;

export default function AnalyticsScreen({ meals = [], userProfile = null, onNavigateToScan }) {
  const [selectedRange, setSelectedRange] = useState('Week'); // 'Day' | 'Week' | 'Month'

  const targetCalories = Number(userProfile?.dailyCalorieTarget) || 2100;
  const targetProtein = Number(userProfile?.dailyProteinTarget || userProfile?.macroGrams?.protein) || 125;
  const targetCarbs = Number(userProfile?.dailyCarbsTarget || userProfile?.macroGrams?.carbs) || 220;
  const targetFat = Number(userProfile?.dailyFatTarget || userProfile?.macroGrams?.fats) || 55;

  // Build real 7-day calorie tracking from user's logged meals
  const { points, avgCalories, hasLoggedData } = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    const last7Days = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dayName = days[d.getDay()];
      const dateStr = getLocalDateString(d);
      last7Days.push({ dateStr, dayName, isToday: i === 0 });
    }

    // Group meals by local date
    const caloriesByDate = {};
    meals.forEach((m) => {
      const mDate = normalizeMealDate(m);
      caloriesByDate[mDate] = (caloriesByDate[mDate] || 0) + (Number(m.calories) || 0);
    });

    const maxChartCalories = Math.max(targetCalories * 1.35, 2600);
    let totalLoggedCalories = 0;
    let daysWithCalories = 0;

    const chartPoints = last7Days.map((d, index) => {
      const cals = caloriesByDate[d.dateStr] || 0;
      if (cals > 0) {
        totalLoggedCalories += cals;
        daysWithCalories += 1;
      }
      const ratio = Math.min(1, cals / maxChartCalories);
      const y = Math.round(CHART_HEIGHT - ratio * (CHART_HEIGHT - 30) - 15);
      const x = Math.round((index / 6) * CHART_WIDTH);
      return { x, y, day: d.dayName, calories: cals, isToday: d.isToday };
    });

    const avg = daysWithCalories > 0 ? Math.round(totalLoggedCalories / daysWithCalories) : 0;
    return {
      points: chartPoints,
      avgCalories: avg,
      hasLoggedData: meals.length > 0,
    };
  }, [meals, targetCalories]);

  // Filter meals for the selected range (Day = today, Week = last 7 days, Month = last 30 days)
  const rangedMeals = useMemo(() => {
    const today = new Date();
    const daysBack = selectedRange === 'Day' ? 0 : selectedRange === 'Week' ? 6 : 29;
    const cutoff = new Date(today);
    cutoff.setDate(today.getDate() - daysBack);
    const cutoffStr = getLocalDateString(cutoff);
    return meals.filter((m) => normalizeMealDate(m) >= cutoffStr);
  }, [meals, selectedRange]);

  // Real Macro distribution from logged meals in range
  const { macroRatios, totals, hasMacros } = useMemo(() => {
    const totalP = rangedMeals.reduce((sum, m) => sum + (Number(m.protein) || 0), 0);
    const totalC = rangedMeals.reduce((sum, m) => sum + (Number(m.carbs) || 0), 0);
    const totalF = rangedMeals.reduce((sum, m) => sum + (Number(m.fat) || 0), 0);
    const totalFiber = rangedMeals.reduce((sum, m) => sum + (Number(m.fiber) || 0), 0);

    const proteinKcal = totalP * 4;
    const carbsKcal = totalC * 4;
    const fatKcal = totalF * 9;
    const sumKcal = proteinKcal + carbsKcal + fatKcal;

    if (sumKcal > 0) {
      const pPct = Math.round((proteinKcal / sumKcal) * 100);
      const cPct = Math.round((carbsKcal / sumKcal) * 100);
      const fPct = Math.max(0, 100 - pPct - cPct);
      return {
        macroRatios: { protein: pPct, carbs: cPct, fat: fPct },
        totals: { protein: totalP, carbs: totalC, fat: totalF, fiber: totalFiber },
        hasMacros: true,
      };
    }

    // Default to clinical target percentages if no meals logged yet
    const targetSum = targetProtein * 4 + targetCarbs * 4 + targetFat * 9;
    const defP = Math.round(((targetProtein * 4) / targetSum) * 100);
    const defC = Math.round(((targetCarbs * 4) / targetSum) * 100);
    const defF = 100 - defP - defC;
    return {
      macroRatios: { protein: defP, carbs: defC, fat: defF },
      totals: { protein: 0, carbs: 0, fat: 0, fiber: 0 },
      hasMacros: false,
    };
  }, [rangedMeals, targetProtein, targetCarbs, targetFat]);

  const pathData = `M${points.map((p) => `${p.x},${p.y}`).join(' L')}`;
  const targetY = Math.round(CHART_HEIGHT - (targetCalories / Math.max(targetCalories * 1.35, 2600)) * (CHART_HEIGHT - 30) - 15);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Title & Segmented Control */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.screenTitle}>Nutrition Analytics</Text>
          <Text style={styles.screenSubtitle}>Real clinical insights from your logged meals</Text>
        </View>

        <View style={styles.segmentedControl}>
          {['Day', 'Week', 'Month'].map((range) => {
            const isActive = selectedRange === range;
            return (
              <TouchableOpacity
                key={range}
                style={[
                  styles.segmentButton,
                  isActive && styles.segmentButtonActive,
                ]}
                onPress={() => setSelectedRange(range)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.segmentText,
                    isActive && styles.segmentTextActive,
                  ]}
                >
                  {range}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Main Calorie Intake Chart Card */}
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.chartTitle}>Calorie Intake</Text>
            <Text style={styles.chartSubtitle}>Last 7 days (Daily Logged Trend)</Text>
          </View>
          <View style={styles.statRight}>
            <Text style={styles.statValue}>{avgCalories > 0 ? avgCalories.toLocaleString() : '0'}</Text>
            <Text style={styles.statUnit}>avg kcal / day</Text>
          </View>
        </View>

        {/* SVG Chart */}
        <View style={styles.chartSvgWrapper}>
          <Svg width={CHART_WIDTH} height={CHART_HEIGHT} style={styles.svgArea}>
            {/* Target Line */}
            <Line
              x1="0"
              y1={targetY}
              x2={CHART_WIDTH}
              y2={targetY}
              stroke="rgba(0, 92, 85, 0.35)"
              strokeDasharray="5, 5"
              strokeWidth="1.5"
            />

            {/* Line Graph */}
            <Path
              d={pathData}
              fill="none"
              stroke={colors.primary}
              strokeWidth="3"
            />

            {/* Data Points */}
            {points.map((p, i) => (
              <Circle
                key={i}
                cx={p.x}
                cy={p.y}
                r={p.isToday ? 6 : 4}
                fill={p.isToday ? '#005C55' : colors.surface}
                stroke={colors.primary}
                strokeWidth={p.isToday ? 2.5 : 1.5}
              />
            ))}
          </Svg>

          {/* Target Label */}
          <Text style={[styles.targetLabel, { top: Math.max(4, targetY - 18) }]}>
            Target {targetCalories.toLocaleString()} kcal
          </Text>

          {/* X-Axis Days */}
          <View style={styles.xAxisRow}>
            {points.map((p, i) => (
              <Text key={i} style={[styles.xAxisDay, p.isToday && styles.xAxisDayToday]}>
                {p.day}
              </Text>
            ))}
          </View>
        </View>
      </View>

      {/* Bento Grid: Macro Split & Micronutrient Coverage */}
      <View style={styles.bentoGrid}>
        {/* Macro Distribution */}
        <View style={styles.bentoCard}>
          <View style={styles.bentoCardHeader}>
            <Text style={styles.bentoTitle}>Macro Ratio</Text>
            <Text style={styles.bentoBadgeText}>
              {hasMacros ? 'Live From Logged Meals' : 'Clinical Target'}
            </Text>
          </View>

          <View style={styles.macroSplitBars}>
            <View
              style={[
                styles.splitBar,
                { flex: Math.max(5, macroRatios.protein), backgroundColor: colors.chartProtein },
              ]}
            />
            <View
              style={[
                styles.splitBar,
                { flex: Math.max(5, macroRatios.carbs), backgroundColor: colors.chartCarbs },
              ]}
            />
            <View
              style={[
                styles.splitBar,
                { flex: Math.max(5, macroRatios.fat), backgroundColor: colors.chartFat },
              ]}
            />
          </View>

          <View style={styles.macroLegend}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.chartProtein }]} />
              <Text style={styles.legendText}>
                Protein {macroRatios.protein}% ({totals.protein}g)
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.chartCarbs }]} />
              <Text style={styles.legendText}>
                Carbs {macroRatios.carbs}% ({totals.carbs}g)
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: colors.chartFat }]} />
              <Text style={styles.legendText}>
                Fats {macroRatios.fat}% ({totals.fat}g)
              </Text>
            </View>
          </View>
        </View>

        {/* Micronutrient Coverage */}
        <View style={styles.bentoCard}>
          <Text style={styles.bentoTitle}>Clinical Nutrient Adherence</Text>

          <View style={styles.nutrientRow}>
            <Text style={styles.nutrientName}>Dietary Fiber</Text>
            <View style={styles.nutrientProgressBar}>
              <View
                style={[
                  styles.nutrientProgressFill,
                  {
                    width: `${Math.min(100, Math.round((totals.fiber / 30) * 100))}%`,
                    backgroundColor: colors.primary,
                  },
                ]}
              />
            </View>
            <Text style={styles.nutrientPct}>{totals.fiber}g / 30g</Text>
          </View>

          <View style={styles.nutrientRow}>
            <Text style={styles.nutrientName}>Protein Target</Text>
            <View style={styles.nutrientProgressBar}>
              <View
                style={[
                  styles.nutrientProgressFill,
                  {
                    width: `${Math.min(100, Math.round((totals.protein / (targetProtein || 1)) * 100))}%`,
                    backgroundColor: colors.chartProtein,
                  },
                ]}
              />
            </View>
            <Text style={styles.nutrientPct}>
              {Math.min(100, Math.round((totals.protein / (targetProtein || 1)) * 100))}%
            </Text>
          </View>

          <View style={styles.nutrientRow}>
            <Text style={styles.nutrientName}>Total Meals ({selectedRange})</Text>
            <View style={styles.nutrientProgressBar}>
              <View
                style={[
                  styles.nutrientProgressFill,
                  {
                    width: `${Math.min(100, rangedMeals.length * 25)}%`,
                    backgroundColor: colors.chartCalories,
                  },
                ]}
              />
            </View>
            <Text style={styles.nutrientPct}>{rangedMeals.length} meals</Text>
          </View>
        </View>
      </View>

      {/* No Data Prompt */}
      {!hasLoggedData && onNavigateToScan && (
        <View style={styles.emptyStateBanner}>
          <MaterialIcons name="camera-alt" size={24} color="#005C55" />
          <View style={{ flex: 1 }}>
            <Text style={styles.emptyTitle}>No Meals Logged Yet</Text>
            <Text style={styles.emptySub}>
              Snap your breakfast, lunch, or dinner to see live calorie and macro analytics instantly.
            </Text>
          </View>
          <TouchableOpacity style={styles.emptyScanBtn} onPress={onNavigateToScan} activeOpacity={0.85}>
            <Text style={styles.emptyScanBtnText}>Scan Now</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  headerRow: {
    marginBottom: 18,
    gap: 12,
  },
  screenTitle: {
    ...typography.headlineLg,
    fontSize: 24,
    color: colors.textMain,
    fontWeight: '700',
    marginBottom: 4,
  },
  screenSubtitle: {
    ...typography.bodyMd,
    color: colors.textMuted,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceContainer,
    borderRadius: 22,
    padding: 3,
    alignSelf: 'flex-start',
  },
  segmentButton: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 18,
  },
  segmentButtonActive: {
    backgroundColor: colors.primary,
    elevation: 2,
  },
  segmentText: {
    ...typography.labelCaps,
    fontSize: 11,
    color: colors.onSurfaceVariant,
    textTransform: 'none',
  },
  segmentTextActive: {
    color: colors.onPrimary,
    fontWeight: '700',
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.08)',
    elevation: 3,
    shadowColor: '#005C55',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    marginBottom: 16,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  chartTitle: {
    ...typography.headlineSm,
    fontSize: 18,
    color: colors.textMain,
    fontWeight: '700',
  },
  chartSubtitle: {
    ...typography.bodySm,
    color: colors.textMuted,
    marginTop: 2,
  },
  statRight: {
    alignItems: 'flex-end',
  },
  statValue: {
    ...typography.headlineMd,
    fontSize: 22,
    color: colors.primary,
    fontWeight: '800',
  },
  statUnit: {
    ...typography.bodySm,
    color: colors.textMuted,
    fontSize: 11,
  },
  chartSvgWrapper: {
    position: 'relative',
    marginTop: 10,
  },
  svgArea: {
    overflow: 'visible',
  },
  targetLabel: {
    position: 'absolute',
    right: 0,
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: '#E0F2F1',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  xAxisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingHorizontal: 4,
  },
  xAxisDay: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  xAxisDayToday: {
    color: colors.primary,
    fontWeight: '800',
  },
  bentoGrid: {
    gap: 14,
  },
  bentoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.08)',
    elevation: 2,
    shadowColor: '#005C55',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  bentoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  bentoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
  },
  bentoBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
    backgroundColor: '#E0F2F1',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  macroSplitBars: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 14,
    gap: 2,
  },
  splitBar: {
    height: '100%',
    borderRadius: 2,
  },
  macroLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 12,
    color: colors.textMain,
    fontWeight: '600',
  },
  nutrientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 10,
  },
  nutrientName: {
    width: 110,
    fontSize: 12,
    color: colors.textMain,
    fontWeight: '600',
  },
  nutrientProgressBar: {
    flex: 1,
    height: 7,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    overflow: 'hidden',
  },
  nutrientProgressFill: {
    height: '100%',
    borderRadius: 4,
  },
  nutrientPct: {
    width: 72,
    textAlign: 'right',
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '700',
  },
  emptyStateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2F1',
    borderRadius: 18,
    padding: 16,
    marginTop: 16,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#005C55',
  },
  emptySub: {
    fontSize: 11,
    color: '#0F766E',
    marginTop: 2,
  },
  emptyScanBtn: {
    backgroundColor: '#005C55',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  emptyScanBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
