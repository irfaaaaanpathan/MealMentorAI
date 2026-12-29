import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

/**
 * Screen 22 — Edit Health Goals
 * Direct faithful implementation of Stitch Project "MealMentor AI Dietitian Final" (Screen 22)
 */
export default function EditGoalsScreen({
  userProfile = null,
  onSaveGoals,
  onClose,
}) {
  const [currentWeight, setCurrentWeight] = useState(
    Number(userProfile?.weightKg) || 72.4
  );
  const [targetWeight, setTargetWeight] = useState(
    Number(userProfile?.targetWeightKg) || 68.0
  );
  const [startWeight] = useState(
    Number(userProfile?.startWeightKg) || 74.0
  );

  const [calorieBudget, setCalorieBudget] = useState(
    Number(userProfile?.dailyCalorieTarget) || 2100
  );
  const [proteinGrams, setProteinGrams] = useState(
    Number(userProfile?.dailyProteinTarget || userProfile?.macroGrams?.protein) || 125
  );
  const [carbsGrams, setCarbsGrams] = useState(
    Number(userProfile?.dailyCarbsTarget || userProfile?.macroGrams?.carbs) || 220
  );
  const [fatGrams, setFatGrams] = useState(
    Number(userProfile?.dailyFatTarget || userProfile?.macroGrams?.fats) || 55
  );

  const [selectedPace, setSelectedPace] = useState('moderate'); // 'gentle' (0.25kg), 'moderate' (0.5kg), 'intense' (0.75kg)
  const [selectedConditions, setSelectedConditions] = useState(
    userProfile?.medicalConditions || ['None']
  );
  const { keyboardHeight } = useKeyboardHeight();

  const kgRemaining = Math.max(0, (currentWeight - targetWeight)).toFixed(1);

  const handleAdjustWeight = (delta) => {
    setCurrentWeight((prev) => Math.round((prev + delta) * 10) / 10);
  };

  const handleAdjustTargetWeight = (delta) => {
    setTargetWeight((prev) => Math.round((prev + delta) * 10) / 10);
  };

  const handleAdjustCalories = (delta) => {
    setCalorieBudget((prev) => Math.max(1200, Math.min(3800, prev + delta)));
  };

  const toggleCondition = (condition) => {
    if (condition === 'None') {
      setSelectedConditions(['None']);
      return;
    }
    const filtered = selectedConditions.filter((c) => c !== 'None');
    if (filtered.includes(condition)) {
      const next = filtered.filter((c) => c !== condition);
      setSelectedConditions(next.length === 0 ? ['None'] : next);
    } else {
      setSelectedConditions([...filtered, condition]);
    }
  };

  const handleSave = () => {
    const updated = {
      ...userProfile,
      weightKg: currentWeight,
      targetWeightKg: targetWeight,
      dailyCalorieTarget: calorieBudget,
      dailyProteinTarget: proteinGrams,
      dailyCarbsTarget: carbsGrams,
      dailyFatTarget: fatGrams,
      macroGrams: {
        protein: proteinGrams,
        carbs: carbsGrams,
        fats: fatGrams,
      },
      medicalConditions: selectedConditions,
      lastGoalsUpdated: new Date().toISOString(),
    };

    if (onSaveGoals) {
      onSaveGoals(updated);
    }
    Alert.alert(
      'Health Goals Updated',
      `Your daily calorie budget is now ${calorieBudget} kcal with ${proteinGrams}g protein target.`,
      [{ text: 'Return', onPress: onClose }]
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Header Bar */}
      <View style={styles.headerBar}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <MaterialIcons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Edit Health Goals</Text>
          <Text style={styles.headerSubtitle}>Screen 22 • Clinical Vitality</Text>
        </View>
        <TouchableOpacity
          style={styles.saveHeaderBtn}
          onPress={handleSave}
          activeOpacity={0.8}
        >
          <Text style={styles.saveHeaderText}>Save</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          keyboardHeight > 0 ? { paddingBottom: keyboardHeight + 40 } : null,
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Metabolic Target: Weight Goals */}
        <View style={styles.cardSection}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.sectionBadge}>METABOLIC TARGET</Text>
              <Text style={styles.sectionHeading}>Weight Goals</Text>
            </View>
            <View style={styles.verifiedTag}>
              <MaterialIcons name="verified" size={14} color="#005C55" />
              <Text style={styles.verifiedTagText}>Calibrated</Text>
            </View>
          </View>

          {/* 3 Metrics Cards */}
          <View style={styles.metricsRow}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Start Weight</Text>
              <Text style={styles.metricValue}>{startWeight.toFixed(1)} kg</Text>
              <Text style={styles.metricSub}>Initial Baseline</Text>
            </View>

            <View style={[styles.metricCard, styles.metricCardActive]}>
              <View style={styles.metricHeaderMini}>
                <Text style={styles.metricLabelActive}>Current Weight</Text>
                <MaterialIcons name="edit" size={14} color={colors.primary} />
              </View>
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  style={styles.miniStepBtn}
                  onPress={() => handleAdjustWeight(-0.2)}
                >
                  <MaterialIcons name="remove" size={14} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.metricValueActive}>{currentWeight.toFixed(1)} kg</Text>
                <TouchableOpacity
                  style={styles.miniStepBtn}
                  onPress={() => handleAdjustWeight(0.2)}
                >
                  <MaterialIcons name="add" size={14} color={colors.primary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.metricSubActive}>Live Logged</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Goal Weight</Text>
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  style={styles.miniStepBtn}
                  onPress={() => handleAdjustTargetWeight(-0.5)}
                >
                  <MaterialIcons name="remove" size={14} color={colors.primary} />
                </TouchableOpacity>
                <Text style={styles.metricValue}>{targetWeight.toFixed(1)} kg</Text>
                <TouchableOpacity
                  style={styles.miniStepBtn}
                  onPress={() => handleAdjustTargetWeight(0.5)}
                >
                  <MaterialIcons name="add" size={14} color={colors.primary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.metricSubAccent}>{kgRemaining} kg to go</Text>
            </View>
          </View>

          {/* Projected Pace Recommendation */}
          <View style={styles.paceCard}>
            <MaterialIcons name="event-available" size={20} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.paceTitle}>Projected Pace: 0.5 kg / week</Text>
              <Text style={styles.paceSubtitle}>
                Clinical sustainable pace • Est. target achieved in {Math.round(kgRemaining / 0.5)} weeks
              </Text>
            </View>
          </View>
        </View>

        {/* Nutritional Budget: Calories & Macros */}
        <View style={styles.cardSection}>
          <Text style={styles.sectionBadge}>NUTRITIONAL BUDGET</Text>
          <Text style={styles.sectionHeading}>Daily Calorie & Macro Limits</Text>

          {/* Calorie Stepper Card */}
          <View style={styles.calorieBox}>
            <View>
              <Text style={styles.calorieLabel}>Daily Calorie Target</Text>
              <Text style={styles.calorieSub}>Calculated for Indian BMR & Activity</Text>
            </View>
            <View style={styles.calorieStepper}>
              <TouchableOpacity
                style={styles.largeStepBtn}
                onPress={() => handleAdjustCalories(-50)}
              >
                <MaterialIcons name="remove" size={18} color={colors.primary} />
              </TouchableOpacity>
              <Text style={styles.calorieCount}>{calorieBudget} <Text style={{ fontSize: 13 }}>kcal</Text></Text>
              <TouchableOpacity
                style={styles.largeStepBtn}
                onPress={() => handleAdjustCalories(50)}
              >
                <MaterialIcons name="add" size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Macro Inputs Row */}
          <View style={styles.macrosEditRow}>
            {/* Protein */}
            <View style={styles.macroInputBox}>
              <View style={[styles.macroDot, { backgroundColor: colors.chartProtein }]} />
              <Text style={styles.macroInputName}>Protein (g)</Text>
              <TextInput
                style={styles.macroInputField}
                keyboardType="numeric"
                value={proteinGrams.toString()}
                onChangeText={(t) => setProteinGrams(Number(t) || 0)}
              />
              <Text style={styles.macroKcalSub}>{proteinGrams * 4} kcal</Text>
            </View>

            {/* Carbs */}
            <View style={styles.macroInputBox}>
              <View style={[styles.macroDot, { backgroundColor: colors.chartCarbs }]} />
              <Text style={styles.macroInputName}>Carbs (g)</Text>
              <TextInput
                style={styles.macroInputField}
                keyboardType="numeric"
                value={carbsGrams.toString()}
                onChangeText={(t) => setCarbsGrams(Number(t) || 0)}
              />
              <Text style={styles.macroKcalSub}>{carbsGrams * 4} kcal</Text>
            </View>

            {/* Fat */}
            <View style={styles.macroInputBox}>
              <View style={[styles.macroDot, { backgroundColor: colors.chartFat }]} />
              <Text style={styles.macroInputName}>Fat (g)</Text>
              <TextInput
                style={styles.macroInputField}
                keyboardType="numeric"
                value={fatGrams.toString()}
                onChangeText={(t) => setFatGrams(Number(t) || 0)}
              />
              <Text style={styles.macroKcalSub}>{fatGrams * 9} kcal</Text>
            </View>
          </View>
        </View>

        {/* Clinical Health Conditions */}
        <View style={styles.cardSection}>
          <Text style={styles.sectionBadge}>CLINICAL CONDITIONS</Text>
          <Text style={styles.sectionHeading}>Targeted Health Biomarkers</Text>
          <Text style={styles.conditionSub}>
            Select conditions for AI glycemic index & sodium guardrails:
          </Text>

          <View style={styles.chipsContainer}>
            {[
              { id: 'Type 2 Diabetes', label: 'Diabetes / HbA1c', icon: 'bloodtype' },
              { id: 'Hypertension', label: 'Hypertension / BP', icon: 'favorite' },
              { id: 'High Cholesterol', label: 'Lipid / Cholesterol', icon: 'monitor-heart' },
              { id: 'PCOS / PCOD', label: 'PCOS / PCOD', icon: 'spa' },
              { id: 'Fatty Liver', label: 'Fatty Liver', icon: 'local-hospital' },
              { id: 'Thyroid', label: 'Thyroid', icon: 'healing' },
              { id: 'None', label: 'No Chronic Conditions', icon: 'check-circle' },
            ].map((c) => {
              const active = selectedConditions.includes(c.id);
              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.chipItem, active && styles.chipItemActive]}
                  onPress={() => toggleCondition(c.id)}
                  activeOpacity={0.7}
                >
                  <MaterialIcons
                    name={c.icon}
                    size={16}
                    color={active ? '#FFFFFF' : colors.primary}
                  />
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {c.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Action Button */}
        <TouchableOpacity
          style={styles.saveMainBtn}
          onPress={handleSave}
          activeOpacity={0.85}
        >
          <MaterialIcons name="save" size={20} color="#FFFFFF" />
          <Text style={styles.saveMainBtnText}>Apply & Calibrate Plan</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCF9F8',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 48 : 20,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.06)',
  },
  backButton: {
    padding: 6,
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    ...typography.headlineSm,
    fontSize: 18,
    color: '#0C1D1B',
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.primary,
    fontWeight: '600',
  },
  saveHeaderBtn: {
    backgroundColor: colors.primaryContainer,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 14,
  },
  saveHeaderText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 16,
  },
  cardSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.12)',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  sectionBadge: {
    ...typography.labelCaps,
    fontSize: 10,
    color: colors.primary,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  sectionHeading: {
    ...typography.headlineSm,
    fontSize: 18,
    color: '#0C1D1B',
    fontWeight: '700',
    marginTop: 2,
  },
  verifiedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E0F2F1',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  verifiedTagText: {
    fontSize: 11,
    color: '#005C55',
    fontWeight: '700',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#F7FAFA',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.1)',
    alignItems: 'center',
  },
  metricCardActive: {
    borderColor: '#005C55',
    borderWidth: 1.5,
    backgroundColor: '#FFFFFF',
  },
  metricHeaderMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metricLabel: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 4,
  },
  metricLabelActive: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.primary,
    fontWeight: '700',
    marginBottom: 4,
  },
  metricValue: {
    ...typography.headlineSm,
    fontSize: 16,
    color: '#0C1D1B',
    fontWeight: '700',
  },
  metricValueActive: {
    ...typography.headlineSm,
    fontSize: 15,
    color: '#005C55',
    fontWeight: '800',
    marginHorizontal: 4,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  miniStepBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#E0F2F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricSub: {
    ...typography.bodySm,
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  metricSubActive: {
    ...typography.bodySm,
    fontSize: 10,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  metricSubAccent: {
    ...typography.bodySm,
    fontSize: 10,
    color: '#FE6A34',
    fontWeight: '700',
    marginTop: 2,
  },
  paceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  paceTitle: {
    ...typography.bodyMd,
    fontSize: 13,
    fontWeight: '700',
    color: '#065F46',
  },
  paceSubtitle: {
    ...typography.bodySm,
    fontSize: 11,
    color: '#047857',
    marginTop: 2,
  },
  calorieBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FCFC',
    padding: 14,
    borderRadius: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.1)',
  },
  calorieLabel: {
    ...typography.bodyMd,
    fontSize: 14,
    fontWeight: '700',
    color: '#0C1D1B',
  },
  calorieSub: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  calorieStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  largeStepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0F2F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calorieCount: {
    ...typography.headlineSm,
    fontSize: 18,
    color: colors.primary,
    fontWeight: '800',
  },
  macrosEditRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  macroInputBox: {
    flex: 1,
    backgroundColor: '#F8FCFC',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
  },
  macroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: 6,
  },
  macroInputName: {
    ...typography.bodySm,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  macroInputField: {
    ...typography.headlineSm,
    fontSize: 18,
    fontWeight: '700',
    color: '#0C1D1B',
    textAlign: 'center',
    paddingVertical: 4,
    width: '100%',
  },
  macroKcalSub: {
    ...typography.bodySm,
    fontSize: 10,
    color: colors.textMuted,
  },
  conditionSub: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 12,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#F1F5F4',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  chipItemActive: {
    backgroundColor: colors.primaryContainer,
    borderColor: colors.primaryContainer,
  },
  chipText: {
    ...typography.bodySm,
    fontSize: 12,
    fontWeight: '600',
    color: '#0C1D1B',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  saveMainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primaryContainer,
    height: 52,
    borderRadius: 16,
    marginTop: 8,
    elevation: 3,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  saveMainBtnText: {
    ...typography.labelLg,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
