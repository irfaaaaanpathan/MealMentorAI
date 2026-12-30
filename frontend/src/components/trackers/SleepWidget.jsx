import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import GlassSurface from '../GlassSurface';
import { useTheme } from '../../context/ThemeContext';
import { colors as baseColors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import CircularProgress from '../CircularProgress';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';

export default function SleepWidget({
  hours = 7.2,
  targetHours = 8.0,
  quality = 'Good Rest',
  onUpdateSleep,
}) {
  const { colors } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [inputHours, setInputHours] = useState(String(hours));
  const { keyboardHeight } = useKeyboardHeight();
  const progress = Math.min(1, hours / Math.max(1, targetHours));

  const handleSave = () => {
    const val = parseFloat(inputHours);
    if (!isNaN(val) && val >= 0 && val <= 24) {
      onUpdateSleep && onUpdateSleep(val);
    }
    setModalVisible(false);
  };

  return (
    <GlassSurface borderRadius={20} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.iconCircle, { backgroundColor: '#EDE9FE' }]}>
            <MaterialIcons name="bedtime" size={22} color="#7C4DFF" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.textMain }]}>Sleep & Recovery</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>Circadian rhythm & metabolic restoration</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.editBtn}
          onPress={() => {
            setInputHours(String(hours));
            setModalVisible(true);
          }}
          activeOpacity={0.7}
        >
          <MaterialIcons name="edit" size={14} color="#7C4DFF" />
          <Text style={styles.editBtnText}>Log</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.contentRow}>
        <View style={styles.infoCol}>
          <View style={styles.hoursRow}>
            <Text style={[styles.hoursText, { color: colors.textMain }]}>{hours}</Text>
            <Text style={styles.hoursUnit}>hrs</Text>
          </View>
          <Text style={[styles.targetNote, { color: colors.textMuted }]}>of {targetHours} hrs target</Text>

          <View style={styles.qualityPill}>
            <MaterialIcons name="auto-awesome" size={12} color="#7C4DFF" />
            <Text style={styles.qualityText}>{quality}</Text>
          </View>
        </View>

        <View style={styles.ringContainer}>
          <CircularProgress
            size={68}
            strokeWidth={7}
            progress={progress}
            color="#7C4DFF"
            backgroundColor="#F3E8FF"
          >
            <MaterialIcons name="nightlight" size={20} color="#7C4DFF" />
          </CircularProgress>
        </View>
      </View>

      {/* Quick Edit Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={[styles.modalOverlay, keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null]}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Log Last Night's Sleep</Text>
            <Text style={styles.modalSub}>Enter total hours of restorative sleep</Text>

            <View style={styles.inputRow}>
              <TextInput
                style={styles.textInput}
                keyboardType="decimal-pad"
                value={inputHours}
                onChangeText={setInputHours}
                placeholder="7.5"
                maxLength={4}
              />
              <Text style={styles.inputUnit}>hours</Text>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>Save Record</Text>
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
    marginBottom: 12,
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
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 4,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C4DFF',
    fontFamily: typography?.bodySm?.fontFamily || 'System',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  infoCol: {
    flex: 1,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  hoursText: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textMain,
    fontFamily: typography?.titleMd?.fontFamily || 'System',
  },
  hoursUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  targetNote: {
    ...typography.bodySm,
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 1,
  },
  qualityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F3FF',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 8,
    gap: 4,
  },
  qualityText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C4DFF',
  },
  ringContainer: {
    marginLeft: 16,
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
    backgroundColor: '#7C4DFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
