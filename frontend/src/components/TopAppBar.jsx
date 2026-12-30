import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity, StatusBar, Platform } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import GlassSurface from './GlassSurface';
import { useTheme } from '../context/ThemeContext';
import { colors as baseColors } from '../theme/colors';
import { typography } from '../theme/typography';

export default function TopAppBar({
  title = 'MealMentor AI',
  currentUser = null,
  unreadCount = 0,
  onNotificationPress,
  onProfilePress,
}) {
  const { colors, isGlass, isDark } = useTheme();
  const userInitial = (currentUser?.name?.[0] || currentUser?.email?.[0] || 'U').toUpperCase();

  return (
    <GlassSurface
      borderRadius={0}
      tintColor={isGlass ? colors.topBarBackground : undefined}
      style={[
        styles.headerContainer,
        !isGlass && { backgroundColor: colors.topBarBackground },
        isDark && { borderBottomWidth: 1, borderBottomColor: colors.cardBorder },
      ]}
    >
      <View style={styles.contentRow}>
        {/* User Profile Avatar */}
        <TouchableOpacity
          style={[styles.avatarButton, { backgroundColor: colors.primary }]}
          onPress={onProfilePress}
          activeOpacity={0.8}
        >
          {currentUser?.photoURL ? (
            <Image
              source={{ uri: currentUser.photoURL }}
              style={styles.avatarImage}
            />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: colors.primary }]}>
              <Text style={styles.avatarFallbackText}>{userInitial}</Text>
            </View>
          )}
          <View style={[styles.onlineBadge, { borderColor: colors.surface }]} />
        </TouchableOpacity>

        {/* Brand Title */}
        <Text style={[styles.brandTitle, { color: colors.primary }]}>{title}</Text>

        {/* Notification Bell */}
        <TouchableOpacity
          style={[styles.iconButton, { backgroundColor: colors.surfaceContainerLow }]}
          onPress={onNotificationPress}
          activeOpacity={0.7}
        >
          <MaterialIcons name="notifications-none" size={24} color={colors.primary} />
          {unreadCount > 0 && (
            <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.unreadBadgeText}>
                {unreadCount > 9 ? '9+' : String(unreadCount)}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </GlassSurface>
  );
}

const colors = baseColors;

const styles = StyleSheet.create({
  headerContainer: {
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : 8,
    paddingBottom: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 0,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatarButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 0,
    position: 'relative',
    backgroundColor: colors.primary,
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    ...typography.labelLg,
    color: colors.onPrimary,
    fontWeight: '800',
    fontSize: 16,
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.chartCalories,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
  brandTitle: {
    ...typography.headlineMd,
    color: colors.primary,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceContainerLow,
    position: 'relative',
  },
  unreadBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  unreadBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 11,
  },
});
