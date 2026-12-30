import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors as baseColors } from '../theme/colors';
import { typography } from '../theme/typography';
import { useTheme } from '../context/ThemeContext';
import GlassSurface from '../components/GlassSurface';
import CircularProgress from '../components/CircularProgress';
import AiInsightCard from '../components/AiInsightCard';
import MealCard from '../components/MealCard';

// Modular Health Trackers (Healthify-style)
import MasterOverviewWidget from '../components/trackers/MasterOverviewWidget';
import HydrationWidget from '../components/trackers/HydrationWidget';
import StepsWidget from '../components/trackers/StepsWidget';
import SleepWidget from '../components/trackers/SleepWidget';
import MedicineWidget from '../components/trackers/MedicineWidget';
import WorkoutWidget from '../components/trackers/WorkoutWidget';
import WeightWidget from '../components/trackers/WeightWidget';
import ManageTrackersModal from '../components/trackers/ManageTrackersModal';
import MealEditModal from '../components/MealEditModal';
import { DEFAULT_TRACKER_PREFS, DEFAULT_TRACKER_DATA } from '../services/trackerService';
import { getTodayLiveSteps, subscribeToLiveSteps, connectPlatformHealthApp } from '../services/healthSyncService';
import { getLocalDateString, normalizeMealDate } from '../utils/dateUtils';

const { width } = Dimensions.get('window');

export default function DashboardScreen({
  currentUser = null,
  userProfile = null,
  meals = [],
  waterGlasses = 5,
  onUpdateWater,
  trackerPreferences = DEFAULT_TRACKER_PREFS,
  trackersData = DEFAULT_TRACKER_DATA,
  onUpdateTrackerData,
  onUpdateTrackerPreferences,
  onHealthSynced,
  onUpdateMeal,
  onDeleteMeal,
  onNavigateToScan,
  onNavigateToChat,
  onNavigateToReports,
  onNavigateToAnalytics,
  onNavigateToSuggestions,
  onEditGoals,
}) {
  const [selectedMeal, setSelectedMeal] = useState(null);
  const [showManageTrackers, setShowManageTrackers] = useState(false);
  const { colors, isDark, isGlass } = useTheme();

  // Read genuine steps walked today from device hardware pedometer sensor
  useEffect(() => {
    let isMounted = true;
    let unsubSteps = null;

    getTodayLiveSteps().then((live) => {
      if (isMounted && live && live.count > 0 && onUpdateTrackerData) {
        onUpdateTrackerData((prev) => ({
          ...prev,
          steps: {
            ...prev?.steps,
            count: live.count,
            distanceKm: live.distanceKm,
            caloriesBurned: live.caloriesBurned,
            isLiveSensor: true,
          },
        }));
      }
    });

    subscribeToLiveSteps((sensorSteps) => {
      if (isMounted && onUpdateTrackerData && sensorSteps > 0) {
        onUpdateTrackerData((prev) => {
          const nextCount = (prev?.steps?.count || 0) + sensorSteps;
          return {
            ...prev,
            steps: {
              ...prev?.steps,
              count: nextCount,
              distanceKm: +(nextCount * 0.00075).toFixed(2),
              caloriesBurned: Math.round(nextCount * 0.04),
              isLiveSensor: true,
            },
          };
        });
      }
    }).then((unsub) => {
      if (isMounted) {
        unsubSteps = unsub;
      } else if (typeof unsub === 'function') {
        unsub();
      }
    });

    return () => {
      isMounted = false;
      if (typeof unsubSteps === 'function') unsubSteps();
    };
  }, []);

  // Targets based on userProfile or clinical defaults
  const targetCalories = Number(userProfile?.dailyCalorieTarget) || 2100;
  const targetProtein = Number(userProfile?.dailyProteinTarget || userProfile?.macroGrams?.protein) || 125;
  const targetCarbs = Number(userProfile?.dailyCarbsTarget || userProfile?.macroGrams?.carbs) || 220;
  const targetFat = Number(userProfile?.dailyFatTarget || userProfile?.macroGrams?.fats) || 55;

  // Filter meals strictly to today's local date for Today's Overview
  const todayStr = getLocalDateString();
  const todayMeals = meals.filter((m) => normalizeMealDate(m) === todayStr);

  // Real dynamic calculations from today's logged meals
  const currentCalories = todayMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
  const currentProtein = todayMeals.reduce((sum, m) => sum + (Number(m.protein) || 0), 0);
  const currentCarbs = todayMeals.reduce((sum, m) => sum + (Number(m.carbs) || 0), 0);
  const currentFat = todayMeals.reduce((sum, m) => sum + (Number(m.fat) || 0), 0);

  const remainingCalories = Math.max(0, targetCalories - currentCalories);
  const firstName = currentUser?.name?.split(' ')[0] || 'Health User';
  const activeGoal = userProfile?.goalTitle || 'Clinical Nutrition & Metabolic Health';

  const handleWaterChange = (newCount) => {
    if (onUpdateWater) {
      onUpdateWater(newCount);
    }
  };

  const handleAddSteps = (additionalSteps) => {
    if (onUpdateTrackerData) {
      const currentSteps = trackersData?.steps?.count ?? 0;
      const newSteps = currentSteps + additionalSteps;
      const distanceKm = +(newSteps * 0.00075).toFixed(1);
      const caloriesBurned = Math.round(newSteps * 0.04);
      onUpdateTrackerData({
        ...trackersData,
        steps: {
          ...trackersData.steps,
          count: newSteps,
          distanceKm,
          caloriesBurned,
        },
      });
    }
  };

  const handleUpdateSleep = (hours) => {
    if (onUpdateTrackerData) {
      onUpdateTrackerData({
        ...trackersData,
        sleep: {
          ...trackersData.sleep,
          hours,
          quality: hours >= 7.5 ? 'Optimal Rest' : hours >= 6 ? 'Fair Sleep' : 'Needs Rest',
        },
      });
    }
  };

  const handleToggleMedicine = (medId) => {
    if (onUpdateTrackerData) {
      const currentList = trackersData?.medicine || [];
      const updated = currentList.map((m) =>
        m.id === medId ? { ...m, taken: !m.taken } : m
      );
      onUpdateTrackerData({
        ...trackersData,
        medicine: updated,
      });
    }
  };

  const handleAddMedicine = (newMed) => {
    if (onUpdateTrackerData) {
      const currentList = trackersData?.medicine || [];
      onUpdateTrackerData({
        ...trackersData,
        medicine: [...currentList, newMed],
      });
    }
  };

  const handleLogWorkout = (workout) => {
    if (onUpdateTrackerData) {
      const currentMins = (trackersData?.workout?.minutes || 0) + workout.minutes;
      const currentCals = (trackersData?.workout?.calories || 0) + workout.calories;
      onUpdateTrackerData({
        ...trackersData,
        workout: {
          ...trackersData.workout,
          minutes: currentMins,
          calories: currentCals,
          type: workout.type,
        },
      });
    }
  };

  const handleLogWeight = (newWeight) => {
    if (onUpdateTrackerData) {
      onUpdateTrackerData({
        ...trackersData,
        weight: {
          ...trackersData.weight,
          current: newWeight,
          lastLoggedDate: 'Today',
        },
      });
    }
  };

  const handleConnectHealthAndSync = async () => {
    const res = await connectPlatformHealthApp();
    if (res?.success && res.metrics && onHealthSynced) {
      onHealthSynced(res.metrics);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: isGlass ? 'transparent' : colors.background }]}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
    >
      {/* Personalized Welcome Banner */}
      <GlassSurface borderRadius={20} style={styles.welcomeBanner}>
        <Image
          source={require('../../assets/app-logo.png')}
          style={{ width: 44, height: 44, borderRadius: 14, marginRight: 12 }}
          resizeMode="contain"
        />
        <View style={styles.welcomeTextCol}>
          <Text style={[styles.welcomeGreeting, { color: colors.primary }]}>Namaste, {firstName}!</Text>
          <TouchableOpacity
            style={[styles.goalPill, { backgroundColor: colors.mintLight }]}
            onPress={onEditGoals}
            activeOpacity={0.7}
          >
            <MaterialIcons name="verified" size={13} color={colors.primary} />
            <Text style={[styles.goalPillText, { color: colors.primary }]} numberOfLines={1}>
              {activeGoal}
            </Text>
            <MaterialIcons name="edit" size={11} color={colors.primary} style={{ marginLeft: 3 }} />
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[styles.quickScanBtn, { backgroundColor: colors.primaryContainer }]}
          onPress={onNavigateToScan}
          activeOpacity={0.85}
        >
          <MaterialIcons name="camera-alt" size={16} color="#FFFFFF" />
          <Text style={styles.quickScanText}>Scan Meal</Text>
        </TouchableOpacity>
      </GlassSurface>

      {/* Daily Overview Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Daily Overview</Text>

        <View style={styles.macroGrid}>
          {/* Main Calorie Card (Full Width) */}
          <GlassSurface borderRadius={20} style={styles.calorieCard}>
            <View style={styles.calorieTextContainer}>
              <Text style={[styles.macroLabel, { color: colors.onSurfaceVariant }]}>CALORIES</Text>
              <View style={styles.calorieRow}>
                <Text style={[styles.calorieMainNumber, { color: colors.primary }]}>{currentCalories.toLocaleString()}</Text>
                <Text style={[styles.calorieTarget, { color: colors.onSurfaceVariant }]}>/ {targetCalories.toLocaleString()} kcal</Text>
              </View>
              <Text style={[styles.calorieRemaining, { color: isDark ? '#FBBF24' : colors.secondary }]}>
                {remainingCalories === 0 ? 'Daily target achieved' : `${remainingCalories} kcal remaining`}
              </Text>
            </View>

            <CircularProgress
              size={84}
              strokeWidth={9}
              progress={Math.min(1, currentCalories / Math.max(1, targetCalories))}
              color={colors.chartCalories}
            >
              <MaterialIcons name="local-fire-department" size={28} color={colors.chartCalories} />
            </CircularProgress>
          </GlassSurface>

          {/* Sub Macros Row: Protein, Carbs, Fat */}
          <View style={styles.subMacroRow}>
            {/* Protein Card */}
            <GlassSurface borderRadius={18} style={styles.subMacroCard}>
              <Text style={[styles.macroLabel, { color: colors.onSurfaceVariant }]}>PROTEIN</Text>
              <View style={styles.progressSpacing}>
                <CircularProgress
                  size={56}
                  strokeWidth={6}
                  progress={Math.min(1, currentProtein / Math.max(1, targetProtein))}
                  color={colors.chartProtein}
                />
              </View>
              <Text style={[styles.macroValue, { color: colors.onSurface }]}>
                {currentProtein}<Text style={[styles.macroTotal, { color: colors.onSurfaceVariant }]}>/{targetProtein}g</Text>
              </Text>
            </GlassSurface>

            {/* Carbs Card */}
            <GlassSurface borderRadius={18} style={styles.subMacroCard}>
              <Text style={[styles.macroLabel, { color: colors.onSurfaceVariant }]}>CARBS</Text>
              <View style={styles.progressSpacing}>
                <CircularProgress
                  size={56}
                  strokeWidth={6}
                  progress={Math.min(1, currentCarbs / Math.max(1, targetCarbs))}
                  color={colors.chartCarbs}
                />
              </View>
              <Text style={[styles.macroValue, { color: colors.onSurface }]}>
                {currentCarbs}<Text style={[styles.macroTotal, { color: colors.onSurfaceVariant }]}>/{targetCarbs}g</Text>
              </Text>
            </GlassSurface>

            {/* Fat Card */}
            <GlassSurface borderRadius={18} style={styles.subMacroCard}>
              <Text style={[styles.macroLabel, { color: colors.onSurfaceVariant }]}>HEALTHY FAT</Text>
              <View style={styles.progressSpacing}>
                <CircularProgress
                  size={56}
                  strokeWidth={6}
                  progress={Math.min(1, currentFat / Math.max(1, targetFat))}
                  color={colors.chartFat}
                />
              </View>
              <Text style={[styles.macroValue, { color: colors.onSurface }]}>
                {currentFat}<Text style={[styles.macroTotal, { color: colors.onSurfaceVariant }]}>/{targetFat}g</Text>
              </Text>
            </GlassSurface>
          </View>
        </View>
      </View>

      {/* Modular Health Trackers Section (Healthify-style) */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Daily Trackers</Text>
            <Text style={[styles.sectionSub, { color: colors.textMuted }]}>Customizable health & habit widgets</Text>
          </View>
          <TouchableOpacity
            style={[styles.customizeTrackersBtn, { backgroundColor: colors.mintLight }]}
            onPress={() => setShowManageTrackers(true)}
            activeOpacity={0.7}
          >
            <MaterialIcons name="tune" size={16} color={colors.primary} />
            <Text style={[styles.customizeTrackersText, { color: colors.primary }]}>Customize</Text>
          </TouchableOpacity>
        </View>

        {/* 0. All-in-One Master Overview Bento Widget */}
        {trackerPreferences.overview !== false && (
          <MasterOverviewWidget
            caloriesConsumed={currentCalories}
            caloriesTarget={targetCalories}
            stepsCount={trackersData?.steps?.count || 0}
            stepsTarget={trackersData?.steps?.target || 8000}
            waterGlasses={waterGlasses}
            waterTarget={trackersData?.hydration?.target || 8}
            sleepHours={trackersData?.sleep?.hours || 0}
            onNavigateToScan={onNavigateToScan}
            onUpdateWater={handleWaterChange}
            onConnectHealth={handleConnectHealthAndSync}
          />
        )}

        {/* 1. Hydration Tracker */}
        {trackerPreferences.hydration !== false && (
          <HydrationWidget
            waterGlasses={waterGlasses}
            targetGlasses={trackersData?.hydration?.target || 8}
            mlPerGlass={trackersData?.hydration?.mlPerGlass || 250}
            onUpdateWater={handleWaterChange}
          />
        )}

        {/* 2. Steps & Activity Tracker */}
        {trackerPreferences.steps !== false && (
          <StepsWidget
            steps={trackersData?.steps?.count ?? 0}
            targetSteps={trackersData?.steps?.target ?? 8000}
            distanceKm={trackersData?.steps?.distanceKm ?? 0}
            caloriesBurned={trackersData?.steps?.caloriesBurned ?? 0}
            onAddSteps={handleAddSteps}
          />
        )}

        {/* 3. Workout & Active Burn Tracker */}
        {trackerPreferences.workout !== false && (
          <WorkoutWidget
            minutes={trackersData?.workout?.minutes ?? 0}
            targetMinutes={trackersData?.workout?.target ?? 45}
            workoutType={trackersData?.workout?.type || 'Brisk Walk & Core'}
            calories={trackersData?.workout?.calories ?? 0}
            onLogWorkout={handleLogWorkout}
          />
        )}

        {/* 4. Sleep & Rest Tracker */}
        {trackerPreferences.sleep !== false && (
          <SleepWidget
            hours={trackersData?.sleep?.hours ?? 0}
            targetHours={trackersData?.sleep?.target ?? 8.0}
            quality={trackersData?.sleep?.quality || (trackersData?.sleep?.hours ? 'Logged Rest' : 'Tap to log sleep')}
            onUpdateSleep={handleUpdateSleep}
          />
        )}

        {/* 5. Medicine & Supplement Reminders */}
        {trackerPreferences.medicine !== false && (
          <MedicineWidget
            medicines={trackersData?.medicine || []}
            onToggleMedicine={handleToggleMedicine}
            onAddMedicine={handleAddMedicine}
          />
        )}

        {/* 6. Weight & Body Composition */}
        {trackerPreferences.weight !== false && (
          <WeightWidget
            currentWeight={trackersData?.weight?.current ?? userProfile?.weightKg ?? 70.0}
            targetWeight={trackersData?.weight?.target ?? 68.0}
            unit={trackersData?.weight?.unit || 'kg'}
            lastLoggedDate={trackersData?.weight?.lastLoggedDate || 'Tap to log'}
            onLogWeight={handleLogWeight}
          />
        )}
      </View>

      {/* Customize Trackers Bottom Sheet Modal */}
      <ManageTrackersModal
        visible={showManageTrackers}
        preferences={trackerPreferences}
        onTogglePreference={(trackerId, isEnabled) => {
          if (onUpdateTrackerPreferences) {
            onUpdateTrackerPreferences({
              ...trackerPreferences,
              [trackerId]: isEnabled,
            });
          }
        }}
        onClose={() => setShowManageTrackers(false)}
      />

      {/* AI Clinical Insight Card */}
      <View style={styles.section}>
        <AiInsightCard
          title="AI Clinical Insight"
          badge="Personalized"
          message={
            currentCalories === 0
              ? `Ready for today's meals! Tap 'Scan Meal' or 'Add Meal' below to automatically calculate calories and nutrients.`
              : remainingCalories > 600
              ? `You have ${remainingCalories} kcal left today. Aim for high-fiber lentils, roasted chana, or fresh greens for balanced satiety.`
              : `Great pacing today! Ensure you finish with light hydration and herbal infusion before bedtime.`
          }
          actionText="Ask AI Dietitian"
          onActionPress={onNavigateToChat}
        />
      </View>

      {/* Today's Real Logs Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { color: colors.onSurface }]}>Today's Logged Meals ({todayMeals.length})</Text>
          <TouchableOpacity
            style={styles.addMealButton}
            onPress={onNavigateToScan}
            activeOpacity={0.7}
          >
            <Text style={[styles.addMealText, { color: colors.primary }]}>Add Meal</Text>
            <MaterialIcons name="add" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* Real Logged Meals for Today */}
        {todayMeals.map((meal, index) => (
          <MealCard
            key={meal.id || index.toString()}
            title={meal.title || 'Indian Meal'}
            mealType={meal.mealType || 'Meal'}
            time={meal.time || 'Logged'}
            calories={Number(meal.calories) || 0}
            imageUrl={meal.imageUri || meal.imageUrl || null}
            protein={meal.protein}
            carbs={meal.carbs}
            fat={meal.fat}
            onPress={() => setSelectedMeal(meal)}
          />
        ))}

        {/* Empty State / Add Meal Prompt */}
        <TouchableOpacity
          onPress={onNavigateToScan}
          activeOpacity={0.8}
        >
          <GlassSurface borderRadius={18} style={styles.emptyMealSlot}>
            <MaterialIcons name="restaurant" size={24} color={colors.primary} />
            <Text style={[styles.emptyMealText, { color: colors.primary }]}>Log another meal or snack</Text>
            <Text style={[styles.emptyMealSubtext, { color: colors.textMuted }]}>Tap to take a photo, scan a plate, or choose from gallery</Text>
          </GlassSurface>
        </TouchableOpacity>
      </View>

      {/* Edit / Delete Meal Modal */}
      <MealEditModal
        visible={!!selectedMeal}
        meal={selectedMeal}
        onSave={onUpdateMeal}
        onDelete={onDeleteMeal}
        onClose={() => setSelectedMeal(null)}
      />
    </ScrollView>
  );
}

const colors = baseColors;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    ...typography.headlineSm,
    color: colors.onSurface,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionSub: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 8,
  },
  customizeTrackersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.mintLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  customizeTrackersText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    fontFamily: typography?.bodySm?.fontFamily || 'System',
  },
  addMealButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  addMealText: {
    ...typography.labelCaps,
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
    textTransform: 'none',
  },
  macroGrid: {
    gap: 12,
  },
  calorieCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 0,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  calorieTextContainer: {
    flex: 1,
  },
  macroLabel: {
    ...typography.labelCaps,
    color: colors.onSurfaceVariant,
    marginBottom: 6,
    fontSize: 11,
    letterSpacing: 0.5,
  },
  calorieRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  calorieMainNumber: {
    ...typography.headlineLg,
    color: colors.primary,
    fontWeight: '800',
    fontSize: 28,
  },
  calorieTarget: {
    ...typography.dataDisplay,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  calorieRemaining: {
    ...typography.bodySm,
    color: colors.secondary,
    fontWeight: '600',
    marginTop: 4,
  },
  subMacroRow: {
    flexDirection: 'row',
    gap: 10,
  },
  subMacroCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    alignItems: 'center',
    borderWidth: 0,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  progressSpacing: {
    marginVertical: 8,
  },
  macroValue: {
    ...typography.dataDisplay,
    fontSize: 14,
    color: colors.onSurface,
    fontWeight: '700',
  },
  macroTotal: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
    fontWeight: '400',
  },
  waterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  waterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  waterIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E0F2FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  waterTitle: {
    ...typography.headlineSm,
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
  },
  waterSubtitle: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  waterControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  waterBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0F2FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  waterBtnAdd: {
    backgroundColor: '#0284C7',
  },
  waterCount: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
    minWidth: 18,
    textAlign: 'center',
  },
  emptyMealSlot: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    marginTop: 8,
  },
  emptyMealText: {
    ...typography.bodyMd,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 6,
  },
  emptyMealSubtext: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    textAlign: 'center',
  },
  welcomeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 0,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  welcomeTextCol: {
    flex: 1,
    marginRight: 10,
  },
  welcomeGreeting: {
    ...typography.headlineSm,
    color: colors.primary,
    fontWeight: '800',
    fontSize: 18,
  },
  goalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.mintLight,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 6,
    gap: 5,
  },
  goalPillText: {
    ...typography.labelCaps,
    fontSize: 10,
    color: colors.primary,
    fontWeight: '700',
  },
  quickScanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryContainer,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 14,
    gap: 6,
    elevation: 2,
  },
  quickScanText: {
    ...typography.labelCaps,
    fontSize: 11,
    color: colors.onPrimary,
    fontWeight: '700',
  },
});
