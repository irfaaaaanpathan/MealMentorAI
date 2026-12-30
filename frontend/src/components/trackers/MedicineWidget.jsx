import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import GlassSurface from '../GlassSurface';
import { useTheme } from '../../context/ThemeContext';
import { colors as baseColors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';

export default function MedicineWidget({
  medicines = [
    { id: 'med_1', name: 'Multivitamin & Zinc', time: '09:00 AM', taken: true },
    { id: 'med_2', name: 'Omega-3 Fish Oil', time: '01:30 PM', taken: true },
    { id: 'med_3', name: 'Vitamin D3 & Calcium', time: '09:00 PM', taken: false },
  ],
  onToggleMedicine,
  onAddMedicine,
}) {
  const { colors } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);
  const [medName, setMedName] = useState('');
  const [medTime, setMedTime] = useState('08:00 AM');
  const { keyboardHeight } = useKeyboardHeight();

  const takenCount = medicines.filter((m) => m.taken).length;
  const totalCount = medicines.length;

  const handleAddNew = () => {
    if (medName.trim() && onAddMedicine) {
      onAddMedicine({
        id: 'med_' + Date.now().toString(36),
        name: medName.trim(),
        time: medTime.trim() || 'Scheduled',
        taken: false,
      });
      setMedName('');
      setModalVisible(false);
    }
  };

  return (
    <GlassSurface borderRadius={20} style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={[styles.iconCircle, { backgroundColor: '#FCE7F3' }]}>
            <MaterialIcons name="medication" size={22} color="#EC4899" />
          </View>
          <View>
            <Text style={[styles.title, { color: colors.textMain }]}>Medicine & Supplements</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {takenCount} of {totalCount} completed today
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setModalVisible(true)}
          activeOpacity={0.7}
        >
          <MaterialIcons name="add" size={16} color="#EC4899" />
          <Text style={styles.addBtnText}>Add</Text>
        </TouchableOpacity>
      </View>

      {/* Medication List */}
      <View style={styles.listContainer}>
        {medicines.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.medRow, item.taken && styles.medRowTaken]}
            activeOpacity={0.7}
            onPress={() => onToggleMedicine && onToggleMedicine(item.id)}
          >
            <View style={[styles.checkbox, item.taken && styles.checkboxActive]}>
              {item.taken && <MaterialIcons name="check" size={16} color="#FFFFFF" />}
            </View>

            <View style={styles.medInfo}>
              <Text style={[styles.medName, item.taken && styles.medNameTaken]}>
                {item.name}
              </Text>
              <Text style={styles.medTime}>{item.time}</Text>
            </View>

            <View style={[styles.statusBadge, item.taken ? styles.statusTaken : styles.statusPending]}>
              <Text style={[styles.statusText, item.taken ? styles.statusTextTaken : styles.statusTextPending]}>
                {item.taken ? 'Taken' : 'Pending'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Add Medication Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={[styles.modalOverlay, keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null]}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add Supplement / Medicine</Text>
            <Text style={styles.modalSub}>Set your daily dose reminder</Text>

            <TextInput
              style={styles.textInput}
              value={medName}
              onChangeText={setMedName}
              placeholder="e.g. Metformin, Vitamin B12, Whey"
              placeholderTextColor="#94A3B8"
            />

            <TextInput
              style={[styles.textInput, { marginTop: 10 }]}
              value={medTime}
              onChangeText={setMedTime}
              placeholder="e.g. 08:30 AM or With Breakfast"
              placeholderTextColor="#94A3B8"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAddNew}>
                <Text style={styles.saveBtnText}>Add Reminder</Text>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDF2F8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 2,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EC4899',
    fontFamily: typography?.bodySm?.fontFamily || 'System',
  },
  listContainer: {
    gap: 8,
  },
  medRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  medRowTaken: {
    backgroundColor: '#FAF5FF',
    borderColor: '#F3E8FF',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    backgroundColor: '#FFFFFF',
  },
  checkboxActive: {
    backgroundColor: '#EC4899',
    borderColor: '#EC4899',
  },
  medInfo: {
    flex: 1,
  },
  medName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMain,
  },
  medNameTaken: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  medTime: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusTaken: {
    backgroundColor: '#DCFCE7',
  },
  statusPending: {
    backgroundColor: '#FEF3C7',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusTextTaken: {
    color: '#15803D',
  },
  statusTextPending: {
    color: '#B45309',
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
    backgroundColor: '#EC4899',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
