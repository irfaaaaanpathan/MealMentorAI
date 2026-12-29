import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Pressable,
  Animated,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

function getCategoryStyle(category) {
  switch ((category || '').toLowerCase()) {
    case 'health_tip':
      return { icon: 'lightbulb', color: '#0F766E', bg: '#E6F4F1', label: 'Health Tip' };
    case 'reminder':
      return { icon: 'alarm', color: '#2563EB', bg: '#EFF6FF', label: 'Reminder' };
    case 'alert':
      return { icon: 'warning', color: '#D97706', bg: '#FEF3C7', label: 'Alert' };
    default:
      return { icon: 'campaign', color: '#005C55', bg: '#E6F4F1', label: 'Announcement' };
  }
}

function formatTimeAgo(dateVal) {
  if (!dateVal) return 'Just now';
  try {
    const diffMs = Date.now() - new Date(dateVal).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateVal).toLocaleDateString();
  } catch {
    return 'Recent';
  }
}

function NotificationRow({ item, onFadeAndMarkRead }) {
  const opacityAnim = useRef(new Animated.Value(1)).current;
  const [fading, setFading] = useState(false);
  const meta = getCategoryStyle(item.category);

  const handleMark = () => {
    if (fading) return;
    setFading(true);
    Animated.timing(opacityAnim, {
      toValue: 0,
      duration: 260,
      useNativeDriver: true,
    }).start(() => {
      if (onFadeAndMarkRead) onFadeAndMarkRead(item.id);
    });
  };

  return (
    <Animated.View style={{ opacity: opacityAnim }}>
      <View style={styles.notifItem}>
        <View style={[styles.catIconBox, { backgroundColor: meta.bg }]}>
          <MaterialIcons name={meta.icon} size={20} color={meta.color} />
        </View>

        <View style={styles.notifBodyCol}>
          <View style={styles.notifTopRow}>
            <Text style={[styles.catLabel, { color: meta.color }]}>{meta.label}</Text>
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>{formatTimeAgo(item.created_at)}</Text>
              <View style={styles.unreadDot} />
            </View>
          </View>
          <Text style={styles.notifTitle}>{item.title}</Text>
          <Text style={styles.notifText}>{item.body}</Text>

          <View style={styles.notifFooterRow}>
            <TouchableOpacity
              style={styles.markReadChip}
              onPress={handleMark}
              activeOpacity={0.75}
            >
              <MaterialIcons name="check" size={14} color={colors.primary} />
              <Text style={styles.markReadChipText}>Mark as read</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

export default function NotificationsModal({
  visible = false,
  notifications = [],
  unreadCount = 0,
  onClose,
  onMarkRead,
  onMarkAllRead,
}) {
  const listOpacity = useRef(new Animated.Value(1)).current;

  const handleMarkAllWithFade = () => {
    Animated.timing(listOpacity, {
      toValue: 0,
      duration: 260,
      useNativeDriver: true,
    }).start(() => {
      if (onMarkAllRead) onMarkAllRead();
      listOpacity.setValue(1);
    });
  };

  const visibleItems = notifications.filter((n) => !n.is_read);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.popupCard} onPress={() => {}}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIcon}>
                <MaterialIcons name="notifications" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  <Text style={styles.title}>Notifications</Text>
                  {unreadCount > 0 && (
                    <View style={styles.unreadPill}>
                      <Text style={styles.unreadPillText}>{unreadCount} new</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.subtitle}>MealMentor AI updates & reminders</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.7}>
              <MaterialIcons name="close" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Action Bar */}
          {visibleItems.length > 0 && (
            <View style={styles.actionBar}>
              <TouchableOpacity
                style={styles.markAllBtn}
                onPress={handleMarkAllWithFade}
                activeOpacity={0.75}
              >
                <MaterialIcons name="done-all" size={16} color={colors.primary} />
                <Text style={styles.markAllText}>Mark all as read</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Notifications Feed */}
          <Animated.View style={{ opacity: listOpacity, flexShrink: 1 }}>
            <ScrollView
              style={styles.listScroll}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            >
              {visibleItems.length === 0 ? (
                <View style={styles.emptyBox}>
                  <View style={styles.emptyIconCircle}>
                    <MaterialIcons name="notifications-none" size={30} color={colors.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>You're all caught up</Text>
                  <Text style={styles.emptySubtitle}>
                    New push notifications and reminders from MealMentor AI will appear here.
                  </Text>
                </View>
              ) : (
                visibleItems.map((item) => (
                  <NotificationRow
                    key={String(item.id)}
                    item={item}
                    onFadeAndMarkRead={onMarkRead}
                  />
                ))
              )}
            </ScrollView>
          </Animated.View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.38)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  popupCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '78%',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#E6F4F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    ...typography.titleSm,
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  unreadPill: {
    backgroundColor: '#E6F4F1',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  unreadPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
  },
  subtitle: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingTop: 10,
    paddingBottom: 4,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    backgroundColor: '#F0FDF9',
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  listScroll: {
    marginTop: 10,
  },
  listContent: {
    gap: 10,
    paddingBottom: 6,
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.22)',
    borderRadius: 18,
    padding: 14,
  },
  catIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  notifBodyCol: {
    flex: 1,
  },
  notifTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  catLabel: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  notifTitle: {
    ...typography.bodyMd,
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 3,
  },
  notifText: {
    ...typography.bodySm,
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  notifFooterRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  markReadChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDF9',
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  markReadChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#E6F4F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    ...typography.titleSm,
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 4,
  },
  emptySubtitle: {
    ...typography.bodySm,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
});
