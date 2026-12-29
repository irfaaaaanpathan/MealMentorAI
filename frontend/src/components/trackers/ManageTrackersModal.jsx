import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { TRACKER_DEFINITIONS } from '../../services/trackerService';
import { connectPlatformHealthApp, isHealthAppConnected } from '../../services/healthSyncService';

export default function ManageTrackersModal({
  visible = false,
  preferences = {},
  onTogglePreference,
  onClose,
  onHealthSyncTriggered,
}) {
  const [healthConnected, setHealthConnected] = useState(false);

  useEffect(() => {
    isHealthAppConnected().then((connected) => setHealthConnected(connected));
  }, [visible]);

  const handleConnectHealth = async () => {
    const res = await connectPlatformHealthApp();
    if (res.success) {
      setHealthConnected(true);
      if (onHealthSyncTriggered) onHealthSyncTriggered();
      Alert.alert(
        'Health App Linked',
        `${res.app} connection initialized. Your phone's real sensor steps and active calories will sync directly into MealMentor AI.`
      );
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.sheetContainer}>
          {/* Handle bar */}
          <View style={styles.handleBar} />

          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Manage Dashboard Widgets</Text>
              <Text style={styles.subtitle}>Add, customize & sync your health trackers</Text>
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <MaterialIcons name="close" size={20} color={colors.textMain} />
            </TouchableOpacity>
          </View>

          {/* Google Health Connect / Apple Health Integration Banner */}
          <View style={styles.healthConnectCard}>
            <View style={styles.healthCardLeft}>
              <View style={styles.healthIconCircle}>
                <MaterialIcons name="favorite" size={22} color="#EF4444" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.healthTitle}>
                  {Platform.OS === 'ios' ? 'Apple HealthKit' : 'Google Health Connect'}
                </Text>
                <Text style={styles.healthSubtitle}>
                  {healthConnected
                    ? 'Connected • Syncing live hardware steps & burned kcal'
                    : 'Link to automatically sync real steps & active exercise'}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.healthBtn, healthConnected && styles.healthBtnConnected]}
              onPress={handleConnectHealth}
              activeOpacity={0.85}
            >
              <MaterialIcons
                name={healthConnected ? 'check-circle' : 'sync'}
                size={16}
                color={healthConnected ? '#059669' : '#FFFFFF'}
              />
              <Text style={[styles.healthBtnText, healthConnected && styles.healthBtnTextConnected]}>
                {healthConnected ? 'Connected' : 'Link App'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Section Heading */}
          <Text style={styles.sectionHeader}>AVAILABLE WIDGETS ({TRACKER_DEFINITIONS.length})</Text>

          {/* Widgets List */}
          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {TRACKER_DEFINITIONS.map((tracker) => {
              const isEnabled = preferences[tracker.id] !== false;
              return (
                <View key={tracker.id} style={styles.trackerItem}>
                  <View style={[styles.iconCircle, { backgroundColor: `${tracker.color}18` }]}>
                    <MaterialIcons name={tracker.icon} size={22} color={tracker.color} />
                  </View>

                  <View style={styles.trackerDetails}>
                    <View style={styles.nameRow}>
                      <Text style={styles.trackerName}>{tracker.name}</Text>
                      {tracker.id === 'overview' && (
                        <View style={[styles.coreBadge, { backgroundColor: '#E0F2F1' }]}>
                          <Text style={[styles.coreBadgeText, { color: '#005C55' }]}>All-in-One</Text>
                        </View>
                      )}
                      {tracker.isCore && (
                        <View style={styles.coreBadge}>
                          <Text style={styles.coreBadgeText}>Primary</Text>
                        </View>
                      )}
                    </View>
                    <Text style={styles.trackerSub}>{tracker.subtitle}</Text>
                  </View>

                  {/* Add / Added Action Button & Switch */}
                  <TouchableOpacity
                    style={[styles.addTogglePill, isEnabled && styles.addTogglePillActive]}
                    onPress={() => {
                      if (!tracker.isCore && onTogglePreference) {
                        onTogglePreference(tracker.id, !isEnabled);
                      }
                    }}
                    disabled={tracker.isCore}
                    activeOpacity={0.8}
                  >
                    <MaterialIcons
                      name={isEnabled ? 'check' : 'add'}
                      size={15}
                      color={isEnabled ? '#005C55' : '#64748B'}
                    />
                    <Text style={[styles.addToggleText, isEnabled && styles.addToggleTextActive]}>
                      {isEnabled ? 'Active' : 'Add'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>

          {/* Android Home Screen Widget Tip */}
          <View style={styles.homeScreenTip}>
            <MaterialIcons name="widgets" size={16} color="#005C55" />
            <Text style={styles.homeScreenTipText}>
              Keep "All-in-One Master Overview" active to see your complete daily summary in one place.
            </Text>
          </View>

          {/* Save Button */}
          <TouchableOpacity style={styles.doneBtn} onPress={onClose} activeOpacity={0.85}>
            <Text style={styles.doneBtnText}>Save & Update Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: 32,
    maxHeight: '88%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 16,
  },
  handleBar: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    ...typography.titleSm,
    fontSize: 18,
    fontWeight: '800',
    color: colors.textMain,
  },
  subtitle: {
    ...typography.bodySm,
    color: colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  healthConnectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 18,
    padding: 14,
    marginBottom: 16,
    gap: 10,
  },
  healthCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  healthIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#991B1B',
  },
  healthSubtitle: {
    fontSize: 11,
    color: '#B91C1C',
    marginTop: 2,
    lineHeight: 14,
  },
  healthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EF4444',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  healthBtnConnected: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  healthBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  healthBtnTextConnected: {
    color: '#059669',
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textMuted,
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  list: {
    maxHeight: 280,
    marginBottom: 12,
  },
  trackerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  trackerDetails: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trackerName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
  },
  coreBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  coreBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748B',
  },
  trackerSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  addTogglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  addTogglePillActive: {
    backgroundColor: '#E0F2F1',
    borderColor: '#A7F3D0',
  },
  addToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  addToggleTextActive: {
    color: '#005C55',
  },
  homeScreenTip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    padding: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  homeScreenTipText: {
    flex: 1,
    fontSize: 11,
    color: '#166534',
    lineHeight: 15,
  },
  doneBtn: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
