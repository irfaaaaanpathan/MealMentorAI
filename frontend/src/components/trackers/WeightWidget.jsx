import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import GlassSurface from '../GlassSurface';
import { useTheme } from '../../context/ThemeContext';
import { colors as baseColors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';

export default function WeightWidget({
  currentWeight = 71.5,
  targetWeight = 68.0,
  unit = 'kg',
  lastLoggedDate = 'Today',
  onLogWeight,
}) {
  const { colors } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [inputWeight, setInputWeight] = useState(String(currentWeight));
  const { keyboardHeight } = useKeyboardHeight();

  const delta = (currentWeight - targetWeight).toFixed(1);
  const isLossGoal = targetWeight <= currentWeight;

  const handleSave = () => {
    const val = parseFloat(inputWeight);
    if (!isNaN(val) && val > 20 && val < 300) {
      onLogWeight && onLogWeight(val);
    }
    setModalVisible(false);
  };

  return (
    <GlassSurface borderRadius={20} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.iconCircle, { backgroundColor: '#FEF3C7' }]}>
            <MaterialIcons name="monitor-weight" size={22} color="#D97706" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.textMain }]}>Weight & Body Metrics</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>Target goal: {targetWeight} {unit}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.logBtn}
          onPress={() => {
            setInputWeight(String(currentWeight));
            setModalVisible(true);
          }}
          activeOpacity={0.7}
        >
          <MaterialIcons name="add" size={16} color="#D97706" />
          <Text style={styles.logBtnText}>Log Weight</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contentRow}>
        <View style={styles.weightCol}>
          <View style={styles.weightNumberRow}>
            <Text style={styles.weightNumber}>{currentWeight}</Text>
            <Text style={styles.unitText}>{unit}</Text>
          </View>
          <Text style={styles.lastUpdated}>Recorded: {lastLoggedDate}</Text>
        </View>

        <View style={styles.goalDeltaPill}>
          <MaterialIcons
            name={isLossGoal ? 'trending-down' : 'trending-up'}
            size={18}
            color="#D97706"
          />
          <View>
            <Text style={styles.deltaValue}>{Math.abs(delta)} {unit}</Text>
            <Text style={styles.deltaSub}>{isLossGoal ? 'to goal' : 'to gain'}</Text>
          </View>
        </View>
      </View>

      {/* Quick Log Weight Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={[styles.modalOverlay, keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null]}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Record Current Weight</Text>
            <Text style={styles.modalSub}>Keep your clinical body composition updated</Text>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.textInput}
                keyboardType="decimal-pad"
                value={inputWeight}
                onChangeText={setInputWeight}
                placeholder="71.5"
                maxLength={5}
              />
              <Text style={styles.inputUnit}>{unit}</Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>Update Weight</Text>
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
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  logBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#D97706',
    fontFamily: typography?.bodySm?.fontFamily || 'System',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  weightCol: {
    flex: 1,
  },
  weightNumberRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  weightNumber: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textMain,
    fontFamily: typography?.titleMd?.fontFamily || 'System',
  },
  unitText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  lastUpdated: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  goalDeltaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: '#FEF3C7',
  },
  deltaValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#B45309',
  },
  deltaSub: {
    fontSize: 10,
    color: '#D97706',
    fontWeight: '600',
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
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
  },
  textInput: {
    flex: 1,
    fontSize: 22,
    fontWeight: '700',
    color: colors.textMain,
    paddingVertical: 10,
  },
  inputUnit: {
    fontSize: 14,
    color: colors.textMuted,
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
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
    backgroundColor: '#D97706',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
