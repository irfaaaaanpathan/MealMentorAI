import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Platform,
  Alert,
  Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors as baseColors } from '../theme/colors';
import { typography } from '../theme/typography';
import { useTheme, THEME_MODES, GLASS_LEVEL_PRESETS } from '../context/ThemeContext';
import GlassSurface, { isNativeLiquidGlassSupported } from '../components/GlassSurface';
import { saveUserProfile } from '../services/firestoreService';
import { connectPlatformHealthApp, isHealthAppConnected } from '../services/healthSyncService';

export default function ProfileScreen({
  currentUser,
  userProfile,
  onEditGoals,
  onLogout,
  onExportPdf,
  onNavigateToReports,
  onNavigateToAnalytics,
  onHealthSynced,
}) {
  const [portionAlerts, setPortionAlerts] = useState(true);
  const [hydrationAlerts, setHydrationAlerts] = useState(true);
  const [proactiveNudges, setProactiveNudges] = useState(true);
  const [healthConnected, setHealthConnected] = useState(false);
  const [isSyncingHealth, setIsSyncingHealth] = useState(false);
  const {
    colors,
    themeMode,
    isDark,
    isGlass,
    glassTransparency,
    setThemeMode,
    setGlassTransparency,
  } = useTheme();
  const nativeLiquidGlass = isNativeLiquidGlassSupported();

  useEffect(() => {
    isHealthAppConnected().then((connected) => setHealthConnected(connected)).catch(() => { });
  }, []);

  const handleConnectOrSyncHealth = async () => {
    if (isSyncingHealth) return;
    setIsSyncingHealth(true);
    try {
      const res = await connectPlatformHealthApp();
      if (res?.success) {
        setHealthConnected(true);
        if (onHealthSynced && res.metrics) {
          onHealthSynced(res.metrics);
        }
      }
    } finally {
      setIsSyncingHealth(false);
    }
  };

  // Profile image: defaults automatically to Google login photo, with custom update option
  const [profileImage, setProfileImage] = useState(
    currentUser?.photoURL || userProfile?.photoURL || null
  );

  useEffect(() => {
    if (currentUser?.photoURL) {
      setProfileImage(currentUser.photoURL);
    } else if (userProfile?.photoURL) {
      setProfileImage(userProfile.photoURL);
    } else {
      AsyncStorage.getItem('mealmentor_user_photo').then((saved) => {
        if (saved) setProfileImage(saved);
      }).catch(() => { });
    }
  }, [currentUser?.photoURL, userProfile?.photoURL]);

  const handlePickProfileImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Please allow photo library access to change your profile photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const newUri = result.assets[0].uri;
        setProfileImage(newUri);
        await AsyncStorage.setItem('mealmentor_user_photo', newUri).catch(() => { });
        if (currentUser?.uid) {
          saveUserProfile(currentUser.uid, { photoURL: newUri }).catch(() => { });
        }
      }
    } catch (err) {
      console.warn('Profile image pick error:', err);
    }
  };

  const userName = currentUser?.name || userProfile?.fullName || 'Health Member';
  const userEmail = currentUser?.email || 'member@mealmentor.ai';
  const age = userProfile?.age || '—';
  const height = userProfile?.heightCm || '—';
  const weight = userProfile?.weightKg || '—';
  const bmi = userProfile?.bmi || '—';
  const bmiCategory = userProfile?.bmiCategory || 'Optimal';
  const goalTitle = userProfile?.goalTitle || 'Clinical Nutrition & Metabolic Wellness';
  const dietLabel = userProfile?.dietLabel || 'Balanced Diet';
  const regionalCuisine = userProfile?.regionalCuisine || 'Indian';
  const calories = userProfile?.dailyCalorieTarget || 2000;
  const protein = userProfile?.macroGrams?.protein || userProfile?.dailyProteinTarget || 120;
  const carbs = userProfile?.macroGrams?.carbs || userProfile?.dailyCarbsTarget || 200;
  const fats = userProfile?.macroGrams?.fats || userProfile?.dailyFatTarget || 50;

  const handleExportData = () => {
    if (onExportPdf) {
      onExportPdf();
    } else {
      Alert.alert(
        'Export Clinical Report',
        `Preparing PDF health summary for ${userName}:\n• Blood Biomarkers\n• Calorie & Macro Adherence\n• Dietary Archetype: ${dietLabel} (${regionalCuisine})\n\nReady to download and share with your physician.`,
        [{ text: 'Download PDF', onPress: () => Alert.alert('Report Ready', 'MealMentor_Clinical_Report.pdf prepared.') }, { text: 'Cancel', style: 'cancel' }]
      );
    }
  };

  const handleSyncDiagnostics = () => {
    Alert.alert(
      'Diagnostic Sync Active',
      'Syncing with clinical vault... All health records are up to date.',
      [{ text: 'OK' }]
    );
  };

  return (
    <ScrollView
      contentContainerStyle={[
        styles.scrollContainer,
        { backgroundColor: isGlass ? 'transparent' : colors.background },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Ambient Top Glow */}
      {!isGlass && <View style={styles.topAmbientGlow} />}

      {/* Header Bar */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: colors.primary }]}>My Profile</Text>
        <TouchableOpacity
          style={[
            styles.editHeaderBtn,
            { backgroundColor: isGlass ? colors.surfaceCard : isDark ? colors.surfaceCard : '#FFFFFF' },
          ]}
          onPress={onEditGoals}
          activeOpacity={0.7}
        >
          <MaterialIcons name="edit" size={18} color={colors.primary} />
          <Text style={[styles.editHeaderBtnText, { color: colors.primary }]}>Edit</Text>
        </TouchableOpacity>
      </View>

      {/* Profile Hero Card */}
      <GlassSurface borderRadius={24} style={styles.heroCard}>
        <View style={styles.avatarRow}>
          <TouchableOpacity
            style={styles.avatarRing}
            onPress={handlePickProfileImage}
            activeOpacity={0.85}
          >
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.avatarImage} />
            ) : (
              <LinearGradient
                colors={[baseColors.primary, '#10b981']}
                style={styles.avatarGradient}
              >
                <Text style={styles.avatarInitials}>
                  {userName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                </Text>
              </LinearGradient>
            )}
            <View style={styles.avatarEditBadge}>
              <MaterialIcons name="photo-camera" size={12} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <View style={styles.userInfoCol}>
            <Text style={[styles.userNameText, { color: colors.textMain }]}>{userName}</Text>
            <View style={styles.verifiedEmailRow}>
              <MaterialIcons name="verified" size={14} color={colors.primary} />
              <Text style={[styles.userEmailText, { color: colors.textMuted }]} numberOfLines={1}>
                {userEmail}
              </Text>
            </View>
            <View style={[styles.memberPill, { backgroundColor: colors.mintLight }]}>
              <MaterialIcons name="auto-awesome" size={12} color={colors.primary} />
              <Text style={[styles.memberPillText, { color: colors.primary }]}>Clinical Care Member • Pro</Text>
            </View>
          </View>
        </View>

        {/* 4-Stat Biometric Micro-Pill Matrix */}
        <View style={styles.biometricGrid}>
          <View style={[styles.bioChip, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[styles.bioChipLabel, { color: colors.textMuted }]}>AGE</Text>
            <Text style={[styles.bioChipValue, { color: colors.textMain }]}>{age} yrs</Text>
          </View>
          <View style={[styles.bioChip, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[styles.bioChipLabel, { color: colors.textMuted }]}>HEIGHT</Text>
            <Text style={[styles.bioChipValue, { color: colors.textMain }]}>{height} cm</Text>
          </View>
          <View style={[styles.bioChip, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[styles.bioChipLabel, { color: colors.textMuted }]}>WEIGHT</Text>
            <Text style={[styles.bioChipValue, { color: colors.textMain }]}>{weight} kg</Text>
          </View>
          <View style={[styles.bioChip, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[styles.bioChipLabel, { color: colors.textMuted }]}>BMI</Text>
            <Text style={[styles.bioChipValue, { color: colors.textMain }]}>
              {bmi} <Text style={[styles.bmiStatusText, { color: colors.primary }]}>({bmiCategory})</Text>
            </Text>
          </View>
        </View>
      </GlassSurface>

      {/* 2 Dedicated Hub Bars: Medical Lab Reports & Nutrition Analytics */}
      <View style={styles.hubBarsSection}>
        <TouchableOpacity
          onPress={onNavigateToReports}
          activeOpacity={0.8}
        >
          <GlassSurface borderRadius={20} style={styles.hubBar}>
            {/* Small Top-Right Corner Recommended Badge */}
            <View style={styles.recommendedCornerBadge}>
              <MaterialIcons name="verified" size={10} color="#005C55" />
              <Text style={styles.recommendedCornerBadgeText}>RECOMMENDED</Text>
            </View>

            <View style={[styles.hubIconCircle, { backgroundColor: 'rgba(15, 118, 110, 0.12)' }]}>
              <MaterialIcons name="biotech" size={24} color={colors.primary} />
            </View>
            <View style={styles.hubBarContent}>
              <Text style={[styles.hubBarTitle, { color: colors.textMain }]}>Medical Lab Reports</Text>
              <Text style={[styles.hubBarSubtitle, { color: colors.textMuted }]}>
                Upload & inspect latest blood test PDF and clinical markers
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={colors.textMuted} />
          </GlassSurface>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onNavigateToAnalytics}
          activeOpacity={0.8}
        >
          <GlassSurface borderRadius={20} style={styles.hubBar}>
            <View style={[styles.hubIconCircle, { backgroundColor: 'rgba(14, 165, 233, 0.12)' }]}>
              <MaterialIcons name="insights" size={24} color={colors.chartProtein} />
            </View>
            <View style={styles.hubBarContent}>
              <Text style={[styles.hubBarTitle, { color: colors.textMain }]}>Nutrition Analytics & Trends</Text>
              <Text style={[styles.hubBarSubtitle, { color: colors.textMuted }]}>
                7-day calorie adherence, macro splits & nutrient coverage
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={24} color={colors.textMuted} />
          </GlassSurface>
        </TouchableOpacity>
      </View>

      {/* Appearance & iOS Liquid Glass Settings Card */}
      <GlassSurface borderRadius={22} style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleLeft}>
            <MaterialIcons name="palette" size={20} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Appearance & Liquid Glass</Text>
          </View>
          <View style={[styles.activeProtocolBadge, { backgroundColor: colors.mintLight }]}>
            <Text style={[styles.activeProtocolText, { color: colors.primary }]}>
              {themeMode === 'glass'
                ? `Glass • ${glassTransparency}%`
                : themeMode === 'dark'
                  ? 'Dark Mode'
                  : 'Light Mode'}
            </Text>
          </View>
        </View>

        <Text style={[styles.themeHintText, { color: colors.textMuted }]}>
          Switch between Clinical Light, Low-Glare Dark, or Apple-inspired Liquid Glass surfaces.
        </Text>

        {/* 3 Mode Selector Cards */}
        <View style={styles.themeModesRow}>
          {THEME_MODES.map((m) => {
            const active = themeMode === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                style={[
                  styles.themeModePill,
                  {
                    backgroundColor: active ? colors.primaryContainer : colors.surfaceContainerLow,
                    borderColor: active ? colors.primary : colors.cardBorder,
                  },
                ]}
                onPress={() => setThemeMode(m.id)}
                activeOpacity={0.85}
              >
                <MaterialIcons
                  name={m.icon}
                  size={20}
                  color={active ? '#FFFFFF' : colors.primary}
                />
                <Text
                  style={[
                    styles.themeModeLabel,
                    { color: active ? '#FFFFFF' : colors.textMain },
                  ]}
                >
                  {m.label}
                </Text>
                <Text
                  style={[
                    styles.themeModeSub,
                    { color: active ? 'rgba(255,255,255,0.85)' : colors.textMuted },
                  ]}
                  numberOfLines={1}
                >
                  {m.subtitle}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Glass Transparency Level Controls (visible when Liquid Glass mode selected) */}
        {isGlass && (
          <View style={[styles.glassControlBox, { backgroundColor: colors.surfaceContainerLow }]}>
            <View style={styles.glassControlTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.glassControlTitle, { color: colors.textMain }]}>
                  Glass Transparency Level
                </Text>
                <Text style={[styles.glassControlSub, { color: colors.textMuted }]}>
                  {nativeLiquidGlass
                    ? 'iOS 26 Native UIGlassEffect Active'
                    : Platform.OS === 'ios'
                      ? 'Apple Frosted BlurView Active'
                      : 'Cross-platform Frosted BlurView Active'}
                </Text>
              </View>
              <View style={styles.stepperRow}>
                <TouchableOpacity
                  style={[styles.stepBtn, { backgroundColor: colors.mintLight }]}
                  onPress={() => setGlassTransparency(glassTransparency - 5)}
                  activeOpacity={0.75}
                >
                  <MaterialIcons name="remove" size={16} color={colors.primary} />
                </TouchableOpacity>
                <Text style={[styles.stepValText, { color: colors.primary }]}>
                  {glassTransparency}%
                </Text>
                <TouchableOpacity
                  style={[styles.stepBtn, { backgroundColor: colors.mintLight }]}
                  onPress={() => setGlassTransparency(glassTransparency + 5)}
                  activeOpacity={0.75}
                >
                  <MaterialIcons name="add" size={16} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Quick Transparency Presets */}
            <View style={styles.glassPresetsRow}>
              {GLASS_LEVEL_PRESETS.map((preset) => {
                const selected = Math.abs(glassTransparency - preset.value) <= 5;
                return (
                  <TouchableOpacity
                    key={preset.value}
                    style={[
                      styles.glassPresetBtn,
                      {
                        backgroundColor: selected ? colors.primaryContainer : colors.surfaceCard,
                        borderColor: selected ? colors.primary : colors.cardBorder,
                      },
                    ]}
                    onPress={() => setGlassTransparency(preset.value)}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.glassPresetPct,
                        { color: selected ? '#FFFFFF' : colors.primary },
                      ]}
                    >
                      {preset.value}%
                    </Text>
                    <Text
                      style={[
                        styles.glassPresetName,
                        { color: selected ? 'rgba(255,255,255,0.9)' : colors.textMuted },
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </GlassSurface>

      {/* Health Baseline & Clinical Focus Card */}
      <GlassSurface borderRadius={22} style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleLeft}>
            <MaterialIcons name="track-changes" size={20} color={colors.primary} />
            <Text style={styles.sectionTitle}>Health Baseline & Clinical Focus</Text>
          </View>
          <TouchableOpacity onPress={onEditGoals} activeOpacity={0.7}>
            <Text style={styles.sectionHeaderLink}>Edit Goals</Text>
          </TouchableOpacity>
        </View>

        {/* Primary Goal Pill */}
        <View style={styles.goalHighlightBox}>
          <View style={styles.goalIconCircle}>
            <MaterialIcons name="bloodtype" size={18} color={colors.primary} />
          </View>
          <View style={styles.goalInfoCol}>
            <Text style={styles.goalMainTitle}>{goalTitle}</Text>
            <Text style={styles.goalSubtitleText}>
              Personalized glycemic calibration & Indian plate balancing
            </Text>
          </View>
          <View style={styles.activeProtocolBadge}>
            <Text style={styles.activeProtocolText}>Active</Text>
          </View>
        </View>

        {/* Dietary Archetype Row */}
        <View style={styles.dietaryRow}>
          <MaterialIcons name="grass" size={18} color={colors.chartCalories} />
          <Text style={styles.dietaryRowLabel}>Dietary Lifestyle:</Text>
          <Text style={styles.dietaryRowValue}>
            {dietLabel} ({regionalCuisine})
          </Text>
        </View>

        <View style={styles.macroSplitRow}>
          <View style={[styles.macroSplitPill, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[styles.macroSplitNum, { color: colors.textMain }]}>{calories}</Text>
            <Text style={[styles.macroSplitUnit, { color: colors.textMuted }]}>kcal / day</Text>
          </View>
          <View style={[styles.macroSplitPill, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[styles.macroSplitNum, { color: colors.textMain }]}>{protein}g</Text>
            <Text style={[styles.macroSplitUnit, { color: colors.textMuted }]}>Protein</Text>
          </View>
          <View style={[styles.macroSplitPill, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[styles.macroSplitNum, { color: colors.textMain }]}>{carbs}g</Text>
            <Text style={[styles.macroSplitUnit, { color: colors.textMuted }]}>Carbs (Low GI)</Text>
          </View>
          <View style={[styles.macroSplitPill, { backgroundColor: colors.surfaceContainerLow }]}>
            <Text style={[styles.macroSplitNum, { color: colors.textMain }]}>{fats}g</Text>
            <Text style={[styles.macroSplitUnit, { color: colors.textMuted }]}>Fats</Text>
          </View>
        </View>
      </GlassSurface>

      {/* Connected Health & Biomarkers Card */}
      <GlassSurface borderRadius={22} style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionTitleLeft}>
            <MaterialIcons name="biotech" size={20} color={colors.primary} />
            <Text style={styles.sectionTitle}>Connected Health & Biomarkers</Text>
          </View>
          <TouchableOpacity onPress={onNavigateToReports} activeOpacity={0.7}>
            <View style={styles.syncNowBadge}>
              <MaterialIcons name="add" size={14} color={colors.primary} />
              <Text style={styles.syncNowText}>Add Report</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Real Status Box */}
        <View style={styles.emptyReportBox}>
          <View style={styles.emptyReportIcon}>
            <MaterialIcons name="description" size={24} color={colors.primary} />
          </View>
          <View style={styles.emptyReportContent}>
            <Text style={styles.emptyReportTitle}>No Lab Reports Uploaded</Text>
            <Text style={styles.emptyReportSubtitle}>
              Upload your latest blood test (Lipid Profile, HbA1c, CBC) to unlock personalized clinical insights.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addReportActionBtn}
          onPress={onNavigateToReports}
          activeOpacity={0.8}
        >
          <MaterialIcons name="upload-file" size={18} color="#FFFFFF" />
          <Text style={styles.addReportActionBtnText}>Upload Blood Work / Medical PDF</Text>
        </TouchableOpacity>

        <View style={styles.divider} />

        {/* Platform Health Connect / Apple Health Integration Card */}
        <View style={styles.healthConnectCard}>
          <View style={styles.healthConnectLeft}>
            <View style={styles.healthConnectIcon}>
              <MaterialIcons name="favorite" size={20} color="#E11D48" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.healthConnectTitle}>
                {Platform.OS === 'ios' ? 'Apple HealthKit' : 'Google Health Connect'}
              </Text>
              <Text style={styles.healthConnectSub}>
                {healthConnected
                  ? 'Connected • Syncs steps, water, sleep & active calories'
                  : 'Connect to sync real-time steps, water, sleep & burned kcal'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[
              styles.healthConnectBtn,
              healthConnected && styles.healthConnectBtnActive,
            ]}
            onPress={handleConnectOrSyncHealth}
            activeOpacity={0.85}
          >
            <MaterialIcons
              name={healthConnected ? 'sync' : 'link'}
              size={15}
              color={healthConnected ? '#059669' : '#FFFFFF'}
            />
            <Text
              style={[
                styles.healthConnectBtnText,
                healthConnected && styles.healthConnectBtnTextActive,
              ]}
            >
              {isSyncingHealth
                ? 'Syncing...'
                : healthConnected
                  ? 'Sync Now'
                  : 'Connect'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Integrations Row */}
        <View style={styles.integrationsRow}>
          <View style={styles.integrationItem}>
            <View style={styles.onlineDot} />
            <MaterialIcons name="favorite" size={16} color="#E11D48" />
            <Text style={[styles.integrationLabel, { color: colors.textMain }]}>
              {Platform.OS === 'ios' ? 'Apple HealthKit' : 'Google Health Connect'}
            </Text>
          </View>
          <View style={styles.integrationItem}>
            <View style={styles.onlineDot} />
            <MaterialIcons name="cloud-done" size={16} color={colors.primary} />
            <Text style={[styles.integrationLabel, { color: colors.textMain }]}>Azure Cloud Vault</Text>
          </View>
        </View>
      </GlassSurface>

      {/* Clinical Settings & Notifications Card */}
      <GlassSurface borderRadius={22} style={styles.sectionCard}>
        <View style={styles.sectionTitleLeft}>
          <MaterialIcons name="tune" size={20} color={colors.primary} />
          <Text style={styles.sectionTitle}>Clinical Alerts & AI Settings</Text>
        </View>

        <View style={styles.toggleRow}>
          <View style={styles.toggleTextCol}>
            <Text style={styles.toggleTitle}>Real-Time Indian Plate Alerts</Text>
            <Text style={styles.toggleDesc}>
              Portion warnings for rice, roti count, and sabzi fiber ratios.
            </Text>
          </View>
          <Switch
            value={portionAlerts}
            onValueChange={setPortionAlerts}
            trackColor={{ false: colors.outlineVariant, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.toggleRow}>
          <View style={styles.toggleTextCol}>
            <Text style={styles.toggleTitle}>Smart Hydration & Evening Checks</Text>
            <Text style={styles.toggleDesc}>
              Circadian digestive window nudges and water intake prompts.
            </Text>
          </View>
          <Switch
            value={hydrationAlerts}
            onValueChange={setHydrationAlerts}
            trackColor={{ false: colors.outlineVariant, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.toggleRow}>
          <View style={styles.toggleTextCol}>
            <Text style={styles.toggleTitle}>AI Dietitian Proactive Insights</Text>
            <Text style={styles.toggleDesc}>
              Dr. Aisha real-time meal suggestions based on glycemic trends.
            </Text>
          </View>
          <Switch
            value={proactiveNudges}
            onValueChange={setProactiveNudges}
            trackColor={{ false: colors.outlineVariant, true: colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>
      </GlassSurface>

      {/* Actions Section */}
      <View style={styles.actionSection}>
        <TouchableOpacity
          style={styles.exportPdfButton}
          onPress={handleExportData}
          activeOpacity={0.85}
        >
          <MaterialIcons name="picture-as-pdf" size={20} color={colors.primary} />
          <Text style={styles.exportPdfText}>Export Health Data & Reports (PDF)</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => {
            Alert.alert('Sign Out', 'Are you sure you want to sign out of MealMentor AI?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Sign Out', style: 'destructive', onPress: onLogout },
            ]);
          }}
          activeOpacity={0.8}
        >
          <MaterialIcons name="logout" size={18} color={colors.error} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Clinical Cloud Vault Footnote with Brand Logo */}
      <View style={styles.footerTrust}>
        <Image
          source={require('../../assets/app-logo.png')}
          style={{ width: 18, height: 18, borderRadius: 5, marginRight: 6 }}
          resizeMode="contain"
        />
        <MaterialIcons name="security" size={15} color={colors.primary} />
        <Text style={styles.footerTrustText}>
          MealMentor AI • Encrypted Cloud Health Vault
        </Text>
      </View>
    </ScrollView>
  );
}

const colors = baseColors;

const styles = StyleSheet.create({
  scrollContainer: {
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 16 : 8,
    paddingBottom: 40,
    backgroundColor: colors.background,
  },
  topAmbientGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 140,
    backgroundColor: 'rgba(204, 251, 241, 0.45)',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    zIndex: 2,
  },
  headerTitle: {
    ...typography.headlineLg,
    fontSize: 24,
    color: colors.primary,
    fontWeight: '800',
  },
  editHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    elevation: 1,
  },
  editHeaderBtnText: {
    ...typography.bodySm,
    color: colors.primary,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    borderWidth: 0,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    marginBottom: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarRing: {
    position: 'relative',
    marginRight: 16,
  },
  avatarGradient: {
    width: 68,
    height: 68,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  avatarInitials: {
    ...typography.headlineMd,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  avatarBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.chartCalories,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfoCol: {
    flex: 1,
  },
  userNameText: {
    ...typography.headlineSm,
    color: colors.textMain,
    fontWeight: '800',
  },
  verifiedEmailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  userEmailText: {
    ...typography.bodySm,
    color: colors.textMuted,
  },
  memberPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.mintLight,
    borderRadius: 9999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 6,
    alignSelf: 'flex-start',
    gap: 4,
  },
  memberPillText: {
    ...typography.labelCaps,
    fontSize: 10,
    color: colors.primary,
    fontWeight: '700',
  },
  biometricGrid: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 14,
  },
  bioChip: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 0,
  },
  bioChipLabel: {
    ...typography.labelCaps,
    fontSize: 9,
    color: colors.textMuted,
    fontWeight: '700',
  },
  bioChipValue: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textMain,
    fontWeight: '700',
    marginTop: 2,
  },
  bmiStatusText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.primary,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 0,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  sectionTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    flexShrink: 1,
  },
  sectionTitle: {
    ...typography.headlineSm,
    fontSize: 16,
    color: colors.textPrimary,
    fontWeight: '700',
    flexShrink: 1,
  },
  sectionHeaderLink: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
  },
  goalHighlightBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.mintLight,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(15, 118, 110, 0.25)',
    marginBottom: 12,
    gap: 10,
  },
  goalIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalInfoCol: {
    flex: 1,
  },
  goalMainTitle: {
    ...typography.bodyMd,
    fontWeight: '700',
    color: colors.primary,
  },
  goalSubtitleText: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  activeProtocolBadge: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  activeProtocolText: {
    ...typography.labelCaps,
    fontSize: 9,
    color: '#FFFFFF',
    fontWeight: '800',
  },
  dietaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 14,
  },
  dietaryRowLabel: {
    ...typography.bodySm,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  dietaryRowValue: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  macroSplitRow: {
    flexDirection: 'row',
    gap: 6,
  },
  macroSplitPill: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 0,
  },
  macroSplitNum: {
    ...typography.bodySm,
    fontWeight: '800',
    color: colors.primary,
  },
  macroSplitUnit: {
    ...typography.labelCaps,
    fontSize: 9,
    color: colors.textSecondary,
  },
  syncNowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.mintLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    flexShrink: 0,
  },
  syncNowText: {
    ...typography.labelCaps,
    fontSize: 10,
    color: colors.primary,
    fontWeight: '700',
  },
  labSubtitle: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  biomarkerRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  markerChip: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 10,
    borderWidth: 0,
    alignItems: 'center',
  },
  markerName: {
    ...typography.labelCaps,
    fontSize: 9,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  markerVal: {
    ...typography.bodySm,
    fontWeight: '800',
    color: colors.textPrimary,
    marginVertical: 4,
  },
  markerStatusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  markerStatusText: {
    ...typography.labelCaps,
    fontSize: 9,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    marginVertical: 12,
  },
  integrationsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  integrationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.chartCalories,
  },
  integrationLabel: {
    ...typography.bodySm,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  toggleTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  toggleTitle: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  toggleDesc: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  actionSection: {
    gap: 12,
    marginBottom: 20,
  },
  exportPdfButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surfaceCard,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 18,
    paddingVertical: 14,
  },
  exportPdfText: {
    ...typography.bodyMd,
    fontWeight: '700',
    color: colors.primary,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
  },
  logoutText: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.error,
  },
  footerTrust: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerTrustText: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  hubBarsSection: {
    gap: 10,
    marginBottom: 16,
  },
  hubBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.08)',
    elevation: 2,
    shadowColor: '#005C55',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    gap: 14,
  },
  hubIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubBarContent: {
    flex: 1,
  },
  hubBarTitle: {
    ...typography.bodyMd,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  hubBarSubtitle: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  recommendedCornerBadge: {
    position: 'absolute',
    top: 10,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#E6F4F1',
    borderWidth: 1,
    borderColor: 'rgba(0, 92, 85, 0.25)',
    borderRadius: 9999,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  recommendedCornerBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#005C55',
    letterSpacing: 0.5,
  },
  avatarImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthConnectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    gap: 10,
  },
  healthConnectLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  healthConnectIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFE4E6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthConnectTitle: {
    ...typography.bodySm,
    fontSize: 13,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  healthConnectSub: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 15,
  },
  healthConnectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  healthConnectBtnActive: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  healthConnectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  healthConnectBtnTextActive: {
    color: '#059669',
  },
  emptyReportBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    gap: 12,
    marginBottom: 12,
  },
  emptyReportIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E6F4F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyReportContent: {
    flex: 1,
  },
  emptyReportTitle: {
    ...typography.bodySm,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  emptyReportSubtitle: {
    ...typography.bodySm,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  addReportActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  addReportActionBtnText: {
    ...typography.bodySm,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  themeHintText: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  themeModesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeModePill: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  themeModeLabel: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  themeModeSub: {
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'center',
  },
  glassControlBox: {
    marginTop: 14,
    borderRadius: 16,
    padding: 12,
  },
  glassControlTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  glassControlTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  glassControlSub: {
    fontSize: 11,
    marginTop: 2,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValText: {
    fontSize: 14,
    fontWeight: '800',
    minWidth: 40,
    textAlign: 'center',
  },
  glassPresetsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  glassPresetBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  glassPresetPct: {
    fontSize: 12,
    fontWeight: '800',
  },
  glassPresetName: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
});
