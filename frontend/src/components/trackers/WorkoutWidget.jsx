import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import GlassSurface from '../GlassSurface';
import { useTheme } from '../../context/ThemeContext';
import { colors as baseColors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';

export default function WorkoutWidget({
  minutes = 30,
  targetMinutes = 45,
  workoutType = 'Brisk Walk & Core',
  calories = 160,
  onLogWorkout,
}) {
  const { colors } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [inputMinutes, setInputMinutes] = useState('30');
  const [inputType, setInputType] = useState('Strength & Cardio');
  const [inputCalories, setInputCalories] = useState('180');
  const { keyboardHeight } = useKeyboardHeight();

  const progress = Math.min(1, minutes / Math.max(1, targetMinutes));

  const handleSave = () => {
    const mins = parseInt(inputMinutes, 10);
    const cals = parseInt(inputCalories, 10);
    if (!isNaN(mins) && mins > 0) {
      onLogWorkout && onLogWorkout({
        minutes: mins,
        calories: !isNaN(cals) ? cals : Math.round(mins * 5.5),
        type: inputType.trim() || 'Exercise',
      });
    }
    setModalVisible(false);
  };

  return (
    <GlassSurface borderRadius={20} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.iconCircle, { backgroundColor: '#FFEDD5' }]}>
            <MaterialIcons name="fitness-center" size={22} color="#F97316" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.textMain }]}>Workout & Burn</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>Active physical exercise</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.logBtn}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.7}
        >
          <MaterialIcons name="add" size={16} color="#F97316" />
          <Text style={styles.logBtnText}>Log</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>{minutes}</Text>
          <Text style={styles.statUnit}>of {targetMinutes} mins</Text>
          <View style={styles.typeBadge}>
            <Text style={styles.typeText} numberOfLines={1}>{workoutType}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.statBox}>
          <View style={styles.burnRow}>
            <MaterialIcons name="local-fire-department" size={20} color="#F97316" />
            <Text style={styles.burnNumber}>{calories}</Text>
          </View>
          <Text style={styles.statUnit}>active kcal burned</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
        </View>
      </View>

      {/* Log Workout Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={[styles.modalOverlay, keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null]}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Log Daily Workout</Text>
            <Text style={styles.modalSub}>Record your activity and active calorie burn</Text>

            <TextInput
              style={styles.textInput}
              value={inputType}
              onChangeText={setInputType}
              placeholder="e.g. Yoga, HIIT, Cycling, Gym"
              placeholderTextColor="#94A3B8"
            />

            <View style={styles.inputRowDouble}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Duration (mins)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="number-pad"
                  value={inputMinutes}
                  onChangeText={setInputMinutes}
                  placeholder="30"
                  placeholderTextColor="#94A3B8"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Calories (kcal)</Text>
                <TextInput
                  style={styles.textInput}
                  keyboardType="number-pad"
                  value={inputCalories}
                  onChangeText={setInputCalories}
                  placeholder="150"
                  placeholderTextColor="#94A3B8"
                />
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>Save Workout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 2,
  },
  logBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#F97316',
    fontFamily: typography?.bodySm?.fontFamily || 'System',
  },
  statsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBF5',
    borderRadius: 16,
    padding: 14,
  },
  statBox: {
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textMain,
    fontFamily: typography?.titleMd?.fontFamily || 'System',
  },
  statUnit: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  typeBadge: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#C2410C',
  },
  burnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  burnNumber: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F97316',
    fontFamily: typography?.titleMd?.fontFamily || 'System',
  },
  progressTrack: {
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#FED7AA',
    overflow: 'hidden',
    marginTop: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#F97316',
    borderRadius: 2.5,
  },
  divider: {
    width: 1,
    height: 48,
    backgroundColor: 'rgba(249, 115, 22, 0.15)',
    marginHorizontal: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    elevation: 8,
  },
  modalTitle: {
    ...typography.titleSm,
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMain,
  },
  modalSub: {
    ...typography.bodySm,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 16,
  },
  fieldLabel: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    fontSize: 14,
    color: colors.textMain,
  },
  inputRowDouble: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 20,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  cancelBtnText: {
    color: colors.textMuted,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#F97316',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
