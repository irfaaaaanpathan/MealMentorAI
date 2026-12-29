import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import MealCard from '../components/MealCard';
import MealEditModal from '../components/MealEditModal';
import { getLocalDateString, getRecentDays, normalizeMealDate } from '../utils/dateUtils';

export default function MealHistoryScreen({
  meals = [],
  onNavigateToScan,
  onUpdateMeal,
  onDeleteMeal,
}) {
  const todayStr = getLocalDateString();
  const recentDays = useMemo(() => getRecentDays(5), [todayStr]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState('ALL'); // 'ALL' | 'YYYY-MM-DD'
  const [editingMeal, setEditingMeal] = useState(null);

  // Filter first by selected date (or show all dates)
  const dateMeals = useMemo(() => {
    if (selectedDate === 'ALL') return meals;
    return meals.filter((m) => normalizeMealDate(m) === selectedDate);
  }, [meals, selectedDate]);

  // Then filter by search query
  const filteredMeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dateMeals;
    return dateMeals.filter(
      (m) =>
        (m.title || '').toLowerCase().includes(q) ||
        (m.mealType || '').toLowerCase().includes(q) ||
        normalizeMealDate(m).includes(q)
    );
  }, [dateMeals, searchQuery]);

  // Dynamic totals for the active date/filter
  const totalCalories = filteredMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
  const totalProtein = filteredMeals.reduce((sum, m) => sum + (Number(m.protein) || 0), 0);
  const totalCarbs = filteredMeals.reduce((sum, m) => sum + (Number(m.carbs) || 0), 0);
  const totalFat = filteredMeals.reduce((sum, m) => sum + (Number(m.fat) || 0), 0);

  const selectedDayInfo = recentDays.find((d) => d.dateStr === selectedDate);
  const summaryLabel =
    selectedDate === 'ALL'
      ? `TOTAL ACROSS ALL LOGS (${filteredMeals.length})`
      : selectedDayInfo?.isToday
      ? 'TOTAL LOGGED TODAY'
      : `TOTAL LOGGED (${selectedDayInfo?.monthLabel?.toUpperCase() || selectedDate})`;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Title & Search Bar */}
      <View style={styles.searchSection}>
        <Text style={styles.screenTitle}>Meal History & Diary</Text>
        <View style={styles.searchBar}>
          <MaterialIcons name="search" size={20} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search logged meals, category, or date..."
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <MaterialIcons name="close" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Date Selector (Live Calendar Strip + All Logs) */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Filter by Date</Text>
          <TouchableOpacity
            style={[styles.calendarTag, selectedDate === 'ALL' && styles.calendarTagActive]}
            onPress={() => setSelectedDate('ALL')}
            activeOpacity={0.75}
          >
            <MaterialIcons
              name="calendar-today"
              size={14}
              color={selectedDate === 'ALL' ? '#FFFFFF' : colors.primary}
            />
            <Text style={[styles.calendarText, selectedDate === 'ALL' && { color: '#FFFFFF' }]}>
              All ({meals.length})
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.weekStrip}>
          {recentDays.map((item) => {
            const isActive = selectedDate === item.dateStr;
            const dayCount = meals.filter((m) => normalizeMealDate(m) === item.dateStr).length;
            return (
              <TouchableOpacity
                key={item.dateStr}
                style={[styles.dayCard, isActive && styles.dayCardActive]}
                onPress={() => setSelectedDate(isActive ? 'ALL' : item.dateStr)}
                activeOpacity={0.7}
              >
                <Text style={[styles.dayLabel, isActive && styles.dayLabelActive]}>
                  {item.dayLabel}
                </Text>
                <Text style={[styles.dayNumber, isActive && styles.dayNumberActive]}>
                  {item.dayNumber}
                </Text>
                {dayCount > 0 && (
                  <View style={[styles.dayDot, isActive && { backgroundColor: '#FFFFFF' }]} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Daily / Filtered Summary Mini-Dashboard */}
        <View style={styles.summaryBox}>
          <View style={styles.summaryLeft}>
            <Text style={styles.summaryLabel}>{summaryLabel}</Text>
            <View style={styles.summaryValueRow}>
              <Text style={styles.summaryNumber}>{totalCalories.toLocaleString()}</Text>
              <Text style={styles.summaryUnit}>kcal</Text>
            </View>
          </View>

          <View style={styles.macrosCluster}>
            <View style={styles.macroStat}>
              <Text style={[styles.macroStatVal, { color: colors.chartProtein }]}>
                {Math.round(totalProtein)}g
              </Text>
              <Text style={styles.macroStatLbl}>PRO</Text>
            </View>
            <View style={styles.macroStat}>
              <Text style={[styles.macroStatVal, { color: colors.chartCarbs }]}>
                {Math.round(totalCarbs)}g
              </Text>
              <Text style={styles.macroStatLbl}>CARB</Text>
            </View>
            <View style={styles.macroStat}>
              <Text style={[styles.macroStatVal, { color: colors.chartFat }]}>
                {Math.round(totalFat)}g
              </Text>
              <Text style={styles.macroStatLbl}>FAT</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Logged Meals List */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Logged Items ({filteredMeals.length})</Text>
          <Text style={styles.tapHint}>Tap a meal to edit or delete</Text>
        </View>

        {filteredMeals.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialIcons name="restaurant-menu" size={40} color={colors.mintLight} />
            <Text style={styles.emptyTitle}>
              {selectedDate === 'ALL'
                ? 'No meals logged yet'
                : `No meals logged for ${selectedDayInfo?.monthLabel || selectedDate}`}
            </Text>
            <Text style={styles.emptySubtitle}>
              Tap below to scan or log your meal, or switch back to All
            </Text>
            {onNavigateToScan ? (
              <TouchableOpacity
                style={styles.emptyActionBtn}
                onPress={onNavigateToScan}
                activeOpacity={0.8}
              >
                <MaterialIcons name="camera-alt" size={16} color="#FFFFFF" />
                <Text style={styles.emptyActionText}>Scan / Log Meal</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          filteredMeals.map((meal, index) => {
            const mealDate = normalizeMealDate(meal);
            const displayTime =
              mealDate === todayStr
                ? `Today • ${meal.time || 'Logged'}`
                : `${mealDate} • ${meal.time || 'Logged'}`;

            return (
              <MealCard
                key={meal.id || `${mealDate}_${index}`}
                title={meal.title || meal.name || 'Indian Meal'}
                mealType={meal.mealType || 'Meal'}
                time={displayTime}
                calories={Number(meal.calories) || 0}
                imageUrl={meal.imageUri || meal.imageUrl || null}
                protein={meal.protein}
                carbs={meal.carbs}
                fat={meal.fat}
                onPress={() => setEditingMeal(meal)}
              />
            );
          })
        )}
      </View>

      {/* Edit / Delete Meal Modal */}
      <MealEditModal
        visible={!!editingMeal}
        meal={editingMeal}
        onSave={onUpdateMeal}
        onDelete={onDeleteMeal}
        onClose={() => setEditingMeal(null)}
      />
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
  searchSection: {
    marginBottom: 18,
  },
  screenTitle: {
    ...typography.headlineLg,
    fontSize: 22,
    color: colors.textMain,
    fontWeight: '800',
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 0,
    paddingHorizontal: 14,
    height: 48,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    ...typography.bodyMd,
    color: colors.textMain,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    ...typography.headlineSm,
    fontSize: 16,
    color: colors.textMain,
    fontWeight: '700',
  },
  tapHint: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  calendarTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.mintLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  calendarTagActive: {
    backgroundColor: colors.primary,
  },
  calendarText: {
    ...typography.labelCaps,
    color: colors.primary,
    fontSize: 10,
    fontWeight: '700',
  },
  weekStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  dayCard: {
    flex: 1,
    height: 70,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 1,
    marginHorizontal: 3,
  },
  dayCardActive: {
    backgroundColor: colors.primary,
    elevation: 3,
  },
  dayLabel: {
    ...typography.labelCaps,
    fontSize: 10,
    color: colors.textMuted,
    marginBottom: 4,
    fontWeight: '700',
  },
  dayLabelActive: {
    color: colors.mintLight,
  },
  dayNumber: {
    ...typography.headlineMd,
    fontSize: 17,
    color: colors.textMain,
    fontWeight: '800',
  },
  dayNumberActive: {
    color: '#FFFFFF',
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.primary,
    marginTop: 3,
  },
  summaryBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 0,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLeft: {
    justifyContent: 'center',
  },
  summaryLabel: {
    ...typography.labelCaps,
    fontSize: 9,
    color: colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  summaryValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  summaryNumber: {
    ...typography.headlineLg,
    fontSize: 24,
    color: colors.primary,
    fontWeight: '800',
  },
  summaryUnit: {
    ...typography.dataDisplay,
    fontSize: 12,
    color: colors.textMuted,
  },
  macrosCluster: {
    flexDirection: 'row',
    gap: 12,
  },
  macroStat: {
    alignItems: 'center',
  },
  macroStatVal: {
    ...typography.bodySm,
    fontSize: 14,
    fontWeight: '800',
  },
  macroStatLbl: {
    ...typography.labelCaps,
    fontSize: 9,
    color: colors.textMuted,
    marginTop: 2,
  },
  emptyState: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 1,
  },
  emptyTitle: {
    ...typography.bodyMd,
    fontWeight: '700',
    color: colors.textMain,
    marginTop: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
    textAlign: 'center',
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 14,
  },
  emptyActionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
