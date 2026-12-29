import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { normalizeMealDate } from '../utils/dateUtils';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export default function MealEditModal({
  visible = false,
  meal = null,
  onSave,
  onDelete,
  onClose,
}) {
  const [title, setTitle] = useState('');
  const [mealType, setMealType] = useState('Lunch');
  const [calories, setCalories] = useState('0');
  const [protein, setProtein] = useState('0');
  const [carbs, setCarbs] = useState('0');
  const [fat, setFat] = useState('0');
  const [date, setDate] = useState('');
  const { keyboardHeight } = useKeyboardHeight();

  useEffect(() => {
    if (meal) {
      setTitle(meal.title || meal.name || 'Indian Meal');
      setMealType(meal.mealType || 'Lunch');
      setCalories(String(Math.round(Number(meal.calories) || 0)));
      setProtein(String(Math.round(Number(meal.protein) || 0)));
      setCarbs(String(Math.round(Number(meal.carbs) || 0)));
      setFat(String(Math.round(Number(meal.fat) || 0)));
      setDate(normalizeMealDate(meal));
    }
  }, [meal, visible]);

  if (!meal) return null;

  const handleSave = () => {
    const cleanTitle = title.trim() || 'Indian Meal';
    const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(date.trim())
      ? date.trim()
      : normalizeMealDate(meal);

    const updatedFields = {
      title: cleanTitle,
      mealType,
      calories: Math.max(0, Math.round(Number(calories) || 0)),
      protein: Math.max(0, Math.round(Number(protein) || 0)),
      carbs: Math.max(0, Math.round(Number(carbs) || 0)),
      fat: Math.max(0, Math.round(Number(fat) || 0)),
      date: cleanDate,
    };

    if (onSave) {
      onSave(meal.id, updatedFields);
    }
    if (onClose) {
      onClose();
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Meal',
      `Remove "${meal.title || 'this meal'}" from your meal diary?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            if (onDelete) onDelete(meal.id);
            if (onClose) onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={[
          styles.overlay,
          Platform.OS === 'android' && keyboardHeight > 0 ? { paddingBottom: keyboardHeight } : null,
        ]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.headerTitle}>Update Logged Meal</Text>
              <Text style={styles.headerSub}>Edit nutrition values, category, or date</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <MaterialIcons name="close" size={20} color={colors.textMain} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Meal Name</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Dal Tadka & 2 Rotis"
              placeholderTextColor={colors.textMuted}
            />

            <Text style={styles.label}>Meal Category</Text>
            <View style={styles.typeRow}>
              {MEAL_TYPES.map((type) => {
                const active = mealType.toLowerCase() === type.toLowerCase();
                return (
                  <TouchableOpacity
                    key={type}
                    style={[styles.typeChip, active && styles.typeChipActive]}
                    onPress={() => setMealType(type)}
                    activeOpacity={0.75}
                  >
                    <Text style={[styles.typeChipText, active && styles.typeChipTextActive]}>
                      {type}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.gridRow}>
              <View style={styles.gridCell}>
                <Text style={styles.label}>Calories (kcal)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={calories}
                  onChangeText={(t) => setCalories(t.replace(/[^0-9]/g, ''))}
                />
              </View>
              <View style={styles.gridCell}>
                <Text style={styles.label}>Date (YYYY-MM-DD)</Text>
                <TextInput
                  style={styles.input}
                  value={date}
                  onChangeText={setDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                />
              </View>
            </View>

            <View style={styles.gridRow}>
              <View style={styles.gridCell}>
                <Text style={styles.label}>Protein (g)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={protein}
                  onChangeText={(t) => setProtein(t.replace(/[^0-9]/g, ''))}
                />
              </View>
              <View style={styles.gridCell}>
                <Text style={styles.label}>Carbs (g)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={carbs}
                  onChangeText={(t) => setCarbs(t.replace(/[^0-9]/g, ''))}
                />
              </View>
              <View style={styles.gridCell}>
                <Text style={styles.label}>Fat (g)</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={fat}
                  onChangeText={(t) => setFat(t.replace(/[^0-9]/g, ''))}
                />
              </View>
            </View>

            <View style={styles.actions}>
              {onDelete ? (
                <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} activeOpacity={0.8}>
                  <MaterialIcons name="delete-outline" size={18} color={colors.error} />
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
              ) : null}

              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} activeOpacity={0.85}>
                <MaterialIcons name="check" size={18} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>Save Changes</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 28,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  headerTitle: {
    ...typography.headlineSm,
    fontSize: 18,
    fontWeight: '800',
    color: colors.textMain,
  },
  headerSub: {
    ...typography.bodySm,
    color: colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginBottom: 6,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.textMain,
    fontWeight: '600',
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  typeChipActive: {
    backgroundColor: colors.primary,
  },
  typeChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMain,
  },
  typeChipTextActive: {
    color: '#FFFFFF',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  gridCell: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  deleteBtnText: {
    color: colors.error,
    fontWeight: '700',
    fontSize: 14,
  },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 13,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
