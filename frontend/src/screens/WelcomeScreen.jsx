import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Platform,
  Image,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';

const { width, height } = Dimensions.get('window');

/**
 * Screen 1 — Welcome & Splash
 * Direct faithful implementation of Stitch Project "MealMentor AI Dietitian Final" (Screen 1)
 */
export default function WelcomeScreen({ onGetStarted, onNavigateToLogin }) {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#003D38" />

      {/* Dynamic Clinical Fluid Background Gradient */}
      <LinearGradient
        colors={['#003D38', '#005C55', '#00796B']}
        style={StyleSheet.absoluteFillObject}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
      />

      {/* Ambient Radial Glowing Spheres */}
      <View style={styles.topAmbientOrb} />
      <View style={styles.bottomAmbientOrb} />

      {/* Main Responsive Content */}
      <View style={styles.content}>
        {/* Top Trust Header */}
        <View style={styles.trustBadge}>
          <MaterialIcons name="verified-user" size={14} color="#8CD4CA" />
          <Text style={styles.trustBadgeText}>CLINICAL NUTRITION PLATFORM</Text>
        </View>

        {/* Center Hero Identity */}
        <View style={styles.heroSection}>
          {/* Glassmorphic Brand Logo Frame */}
          <View style={styles.logoOuterGlow}>
            <View style={styles.logoGlassContainer}>
              <LinearGradient
                colors={['rgba(255, 255, 255, 0.25)', 'rgba(255, 255, 255, 0.08)']}
                style={styles.logoGlassGradient}
              >
                <View style={styles.logoInnerBox}>
                  <Image
                    source={require('../../assets/app-logo.png')}
                    style={styles.brandLogoImage}
                    resizeMode="contain"
                  />
                  {/* Technical Accent Dots */}
                  <View style={styles.notchTopLeft} />
                  <View style={styles.notchBottomRight} />
                </View>
              </LinearGradient>
            </View>
          </View>

          {/* Typography */}
          <Text style={styles.appName}>MealMentor AI</Text>
          <Text style={styles.tagline}>Your AI-Powered Dietitian</Text>

          {/* Feature Highlights Pill Bar */}
          <View style={styles.pillContainer}>
            <View style={styles.featurePill}>
              <MaterialIcons name="restaurant-menu" size={14} color="#8CD4CA" />
              <Text style={styles.pillText}>Indian Cuisines</Text>
            </View>
            <View style={styles.featurePill}>
              <MaterialIcons name="analytics" size={14} color="#8CD4CA" />
              <Text style={styles.pillText}>Lab Biomarkers</Text>
            </View>
            <View style={styles.featurePill}>
              <MaterialIcons name="camera-alt" size={14} color="#8CD4CA" />
              <Text style={styles.pillText}>Food Vision AI</Text>
            </View>
          </View>
        </View>

        {/* Bottom Actions */}
        <View style={styles.bottomSection}>
          {/* Primary CTA: Get Started */}
          <TouchableOpacity
            style={styles.getStartedButton}
            onPress={onGetStarted}
            activeOpacity={0.88}
          >
            <LinearGradient
              colors={['rgba(255, 255, 255, 0.22)', 'rgba(255, 255, 255, 0.12)']}
              style={styles.btnGradient}
            >
              <Text style={styles.getStartedText}>Get Started</Text>
              <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>

          {/* Secondary CTA: Already have an account? Log In */}
          <TouchableOpacity
            style={styles.loginOption}
            onPress={onNavigateToLogin}
            activeOpacity={0.7}
          >
            <Text style={styles.loginPrompt}>
              Already have an account?{' '}
              <Text style={styles.loginLink}>Log In</Text>
            </Text>
          </TouchableOpacity>

          {/* Security & HIPAA Compliance Footer */}
          <View style={styles.securityFooter}>
            <MaterialIcons name="lock" size={13} color="rgba(255, 255, 255, 0.6)" />
            <Text style={styles.securityText}>End-to-End Secure & Private • Firebase Auth</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#003D38',
  },
  topAmbientOrb: {
    position: 'absolute',
    top: -60,
    left: -60,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: 'rgba(140, 212, 202, 0.14)',
  },
  bottomAmbientOrb: {
    position: 'absolute',
    bottom: -80,
    right: -60,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(254, 106, 52, 0.12)',
  },
  content: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: Platform.OS === 'ios' ? 56 : 40,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    justifyContent: 'space-between',
    alignItems: 'center',
    maxWidth: 480,
    alignSelf: 'center',
    width: '100%',
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  trustBadgeText: {
    ...typography.labelCaps,
    fontSize: 10,
    color: '#8CD4CA',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  heroSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 'auto',
    width: '100%',
  },
  logoOuterGlow: {
    marginBottom: 26,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
  },
  logoGlassContainer: {
    width: 108,
    height: 108,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    overflow: 'hidden',
  },
  logoGlassGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  logoInnerBox: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    backgroundColor: 'rgba(0, 67, 61, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  brandLogoImage: {
    width: 68,
    height: 68,
    borderRadius: 16,
  },
  notchTopLeft: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#8CD4CA',
  },
  notchBottomRight: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#8CD4CA',
  },
  appName: {
    ...typography.headlineLg,
    fontSize: 34,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  tagline: {
    ...typography.bodyMd,
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.82)',
    marginTop: 6,
    textAlign: 'center',
    fontWeight: '500',
  },
  pillContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    marginTop: 26,
  },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0, 67, 61, 0.55)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(140, 212, 202, 0.3)',
  },
  pillText: {
    ...typography.bodySm,
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  bottomSection: {
    width: '100%',
    alignItems: 'center',
    gap: 14,
  },
  getStartedButton: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  btnGradient: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  getStartedText: {
    ...typography.labelLg,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  loginOption: {
    paddingVertical: 6,
  },
  loginPrompt: {
    ...typography.bodyMd,
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 14,
  },
  loginLink: {
    color: '#8CD4CA',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  securityFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  securityText: {
    ...typography.bodySm,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.55)',
  },
});
