import React, { useState, useEffect } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar, Alert, ActivityIndicator, Text, Platform, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import TopAppBar from '../components/TopAppBar';
import BottomNavBar from '../components/BottomNavBar';
import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import VerifyOtpScreen from '../screens/VerifyOtpScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import DashboardScreen from '../screens/DashboardScreen';
import FoodScanScreen from '../screens/FoodScanScreen';
import AiChatScreen from '../screens/AiChatScreen';
import ReportsScreen from '../screens/ReportsScreen';
import MealHistoryScreen from '../screens/MealHistoryScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import SuggestionsScreen from '../screens/SuggestionsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import EditGoalsScreen from '../screens/EditGoalsScreen';
import { subscribeToAuthChanges, logoutUser, checkRedirectResult } from '../services/authService';
import {
  saveUserProfile,
  subscribeToUserProfile,
  logMeal,
  subscribeToMeals,
  deleteMeal,
  saveWaterIntake,
  subscribeToWaterIntake,
} from '../services/firestoreService';
import {
  getTrackerPreferences,
  saveTrackerPreferences,
  getDailyTrackersData,
  saveDailyTrackersData,
  DEFAULT_TRACKER_PREFS,
  DEFAULT_TRACKER_DATA,
} from '../services/trackerService';
import { syncWidgetsWithApp } from '../services/widgetService';
import {
  logMealToAzure,
  getMealsFromAzure,
  deleteMealFromAzure,
  saveWaterToAzure,
  saveProfileToAzure,
} from '../services/azureStorageService';

export default function AppNavigator() {
  const [authView, setAuthView] = useState('welcome');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [pendingEmail, setPendingEmail] = useState('');
  const [showEditGoals, setShowEditGoals] = useState(false);

  // Real Dynamic State: Logged Meals & Hydration (persisted per user in Firestore)
  const [meals, setMeals] = useState([]);
  const [waterGlasses, setWaterGlasses] = useState(0);

  // Modular Health Trackers State (Healthify-style)
  const [trackerPrefs, setTrackerPrefs] = useState(DEFAULT_TRACKER_PREFS);
  const [trackersData, setTrackersData] = useState(DEFAULT_TRACKER_DATA);

  // Main App Tab State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [previousTab, setPreviousTab] = useState('dashboard');

  // Listen for Deep Link from Android Home Screen Widgets (e.g. Scan Food widget: mealmentorai://scan)
  useEffect(() => {
    const handleDeepLink = (event) => {
      if (event?.url && event.url.toLowerCase().includes('scan')) {
        setActiveTab('scan');
      }
    };

    Linking.getInitialURL().then((initialUrl) => {
      if (initialUrl && initialUrl.toLowerCase().includes('scan')) {
        setActiveTab('scan');
      }
    });

    const subscription = Linking.addEventListener('url', handleDeepLink);
    return () => {
      if (subscription && typeof subscription.remove === 'function') {
        subscription.remove();
      }
    };
  }, []);

  // Preload cached meals immediately from local storage so meals never vanish on startup
  useEffect(() => {
    AsyncStorage.getItem('mealmentor_global_meals').then((stored) => {
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMeals(parsed);
          }
        } catch (e) {}
      }
    });
  }, []);

  // Keep all Android Home Screen Widgets updated with live calories, water, steps, sleep, & workout
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayMeals = meals.filter((m) => m.date === today || !m.date);
    const totalCalories = todayMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
    const targetCalories = userProfile?.dailyCalorieTarget || 2100;

    syncWidgetsWithApp({
      calories: totalCalories,
      targetCalories: targetCalories,
      steps: trackersData?.steps?.current || 0,
      targetSteps: trackersData?.steps?.target || 8000,
      water: waterGlasses || 0,
      targetWater: 8,
      sleep: trackersData?.sleep?.current || 0,
      targetSleep: trackersData?.sleep?.target || 8,
      workout: trackersData?.workout?.current || 0,
    });
  }, [meals, waterGlasses, trackersData, userProfile?.dailyCalorieTarget]);

  // Subscribe to Firebase Auth state on mount
  useEffect(() => {
    // Check if returning from OAuth redirect
    checkRedirectResult().then((res) => {
      if (res && res.success && res.user) {
        setCurrentUser(res.user);
        setIsAuthenticated(true);
      }
    });

    const unsubscribe = subscribeToAuthChanges((user) => {
      if (user) {
        setCurrentUser(user);
        setIsAuthenticated(true);
      } else {
        setCurrentUser(null);
        setIsAuthenticated(false);
        setUserProfile(null);
        setMeals([]);
        setWaterGlasses(0);
      }
      setIsAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Request all necessary permissions upfront on startup for Android/iOS
  useEffect(() => {
    if (Platform.OS !== 'web') {
      (async () => {
        try {
          const { requestCameraPermissionsAsync } = await import('expo-camera');
          if (requestCameraPermissionsAsync) {
            await requestCameraPermissionsAsync();
          }
          const { requestCameraPermissionsAsync: reqImgCam, requestMediaLibraryPermissionsAsync } = await import('expo-image-picker');
          if (reqImgCam) {
            await reqImgCam();
          }
          if (requestMediaLibraryPermissionsAsync) {
            await requestMediaLibraryPermissionsAsync();
          }
        } catch (e) {
          console.warn('Startup permission request notice:', e);
        }
      })();
    }
  }, []);

  // Sync profile, meals, and water from Firestore whenever user is logged in
  useEffect(() => {
    if (!currentUser?.uid) return;

    const unsubProfile = subscribeToUserProfile(currentUser.uid, (profile) => {
      if (profile) {
        setUserProfile(profile);
        setHasCompletedOnboarding(true);
      }
    });

    // Real-time listener for meals logged to Cloud Firestore
    const unsubMeals = subscribeToMeals(currentUser.uid, (cloudMeals) => {
      if (cloudMeals) {
        setMeals(cloudMeals);
      }
    });

    // Real-time listener for today's water intake
    const unsubWater = subscribeToWaterIntake(currentUser.uid, (glasses) => {
      setWaterGlasses(glasses || 0);
    });

    // Load custom tracker preferences and daily health stats
    getTrackerPreferences(currentUser.uid).then((prefs) => {
      if (prefs) setTrackerPrefs(prefs);
    });
    getDailyTrackersData(currentUser.uid).then((data) => {
      if (data) setTrackersData(data);
    });

    return () => {
      unsubProfile();
      unsubMeals();
      unsubWater();
    };
  }, [currentUser?.uid]);

  const handleUpdateTrackerData = async (newData) => {
    setTrackersData(newData);
    if (currentUser?.uid) {
      await saveDailyTrackersData(currentUser.uid, newData);
    }
  };

  const handleUpdateTrackerPreferences = async (newPrefs) => {
    setTrackerPrefs(newPrefs);
    if (currentUser?.uid) {
      await saveTrackerPreferences(currentUser.uid, newPrefs);
    }
  };

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
    setIsAuthenticated(true);
  };

  const handleRegisterSuccess = (userData) => {
    setCurrentUser(userData);
    setPendingEmail(userData?.email || '');
    setAuthView('verify_otp');
  };

  const handleOtpVerified = () => {
    setIsAuthenticated(true);
    setHasCompletedOnboarding(false);
    setAuthView('login');
  };

  const handleCompleteOnboarding = async (onboardingData) => {
    setUserProfile(onboardingData);
    setHasCompletedOnboarding(true);
    setActiveTab('dashboard');

    saveProfileToAzure(onboardingData).catch(() => {});

    if (currentUser?.uid) {
      await saveUserProfile(currentUser.uid, onboardingData);
    }

    Alert.alert(
      'Profile Saved',
      `Your clinical nutrition plan is now active for ${onboardingData.goalTitle} (${onboardingData.dietLabel}).`,
      [{ text: 'Explore Dashboard' }]
    );
  };

  const handleSkipOnboarding = () => {
    setHasCompletedOnboarding(true);
    setActiveTab('dashboard');
  };

  const handleSelectTab = (tabKey) => {
    setPreviousTab(activeTab);
    setActiveTab(tabKey);
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of your account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logoutUser();
            setIsAuthenticated(false);
            setCurrentUser(null);
            setUserProfile(null);
            setMeals([]);
            setWaterGlasses(0);
            setHasCompletedOnboarding(false);
            setAuthView('welcome');
            setActiveTab('dashboard');
            setShowEditGoals(false);
          },
        },
      ]
    );
  };

  const handleUpdateGoals = async (updated) => {
    setUserProfile(updated);
    setShowEditGoals(false);
    saveProfileToAzure(updated).catch(() => {});
    if (currentUser?.uid) {
      await saveUserProfile(currentUser.uid, updated);
    }
  };

  const handleLogMeal = async (food) => {
    const newMeal = {
      id: food.id || 'meal_' + Date.now().toString(36),
      title: food.title || 'Indian Meal',
      mealType: food.mealType || 'Lunch',
      time: food.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: food.date || new Date().toISOString().split('T')[0],
      calories: Number(food.calories) || 0,
      protein: Number(food.protein) || 0,
      carbs: Number(food.carbs) || 0,
      fat: Number(food.fat) || 0,
      imageUri: food.imageUri || null,
    };

    setMeals((prev) => {
      const updated = [newMeal, ...prev.filter((m) => m.id !== newMeal.id)];
      AsyncStorage.setItem('mealmentor_global_meals', JSON.stringify(updated.slice(0, 50))).catch(() => {});
      return updated;
    });

    // Azure Cloud Storage & PostgreSQL Database persistence
    logMealToAzure(newMeal).catch((e) => console.warn('Azure logMeal notice:', e));

    if (currentUser?.uid) {
      await logMeal(currentUser.uid, newMeal);
    }

    setActiveTab('dashboard');
    Alert.alert(
      'Meal Logged',
      `${newMeal.title} (${newMeal.calories} kcal) added to your daily nutrition records.`,
      [{ text: 'View Dashboard' }]
    );
  };

  const handleDeleteMeal = async (mealId) => {
    setMeals((prev) => {
      const filtered = prev.filter((m) => m.id !== mealId);
      AsyncStorage.setItem('mealmentor_global_meals', JSON.stringify(filtered.slice(0, 50))).catch(() => {});
      return filtered;
    });
    deleteMealFromAzure(mealId).catch(() => {});
    if (currentUser?.uid) {
      await deleteMeal(currentUser.uid, mealId);
    }
  };

  const handleUpdateWater = async (newCount) => {
    setWaterGlasses(newCount);
    saveWaterToAzure(newCount).catch(() => {});
    if (currentUser?.uid) {
      await saveWaterIntake(currentUser.uid, newCount);
    }
  };

  const handleNotificationPress = () => {
    Alert.alert(
      'MealMentor AI Nudge',
      'Time for your hydration and macro check. Keep your metabolic goals on track.',
      [{ text: 'Dismiss' }]
    );
  };

  // Auth Loading Splash Screen
  if (isAuthLoading) {
    return (
      <View style={styles.loadingContainer}>
        <MaterialIcons name="local-dining" size={48} color={colors.primary} />
        <Text style={styles.loadingTitle}>MealMentor AI</Text>
        <Text style={styles.loadingSubtitle}>Clinical Nutrition & Metabolic Health</Text>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
      </View>
    );
  }

  // 1. Unauthenticated Auth Flows (Welcome -> Login / Register -> Verify OTP)
  if (!isAuthenticated) {
    return (
      <SafeAreaProvider style={{ flex: 1 }}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
          {authView === 'welcome' && (
            <WelcomeScreen
              onGetStarted={() => setAuthView('register')}
              onNavigateToLogin={() => setAuthView('login')}
            />
          )}
          {authView === 'login' && (
            <LoginScreen
              onLoginSuccess={handleLoginSuccess}
              onNavigateToRegister={() => setAuthView('register')}
              onForgotPassword={() => Alert.alert('Password Reset', 'A password reset link will be sent to your email.')}
            />
          )}
          {authView === 'register' && (
            <RegisterScreen
              onRegisterSuccess={handleRegisterSuccess}
              onNavigateToLogin={() => setAuthView('login')}
            />
          )}
          {authView === 'verify_otp' && (
            <VerifyOtpScreen
              email={pendingEmail}
              onVerified={handleOtpVerified}
              onBack={() => setAuthView('register')}
            />
          )}
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  // 2. Edit Goals Modal Screen
  if (showEditGoals) {
    return (
      <SafeAreaProvider style={{ flex: 1 }}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
          <EditGoalsScreen
            userProfile={userProfile}
            onSaveGoals={handleUpdateGoals}
            onClose={() => setShowEditGoals(false)}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  // 2. Onboarding Flow
  if (!hasCompletedOnboarding) {
    return (
      <SafeAreaProvider style={{ flex: 1 }}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="dark-content" backgroundColor={colors.bgCreamSurface} />
          <OnboardingScreen
            currentUser={currentUser}
            onCompleteOnboarding={handleCompleteOnboarding}
            onSkip={handleSkipOnboarding}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  // 3. Main Application Flow
  const renderCurrentScreen = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardScreen
            currentUser={currentUser}
            userProfile={userProfile}
            meals={meals}
            waterGlasses={waterGlasses}
            onUpdateWater={handleUpdateWater}
            trackerPreferences={trackerPrefs}
            trackersData={trackersData}
            onUpdateTrackerData={handleUpdateTrackerData}
            onUpdateTrackerPreferences={handleUpdateTrackerPreferences}
            onNavigateToScan={() => handleSelectTab('scan')}
            onNavigateToChat={() => handleSelectTab('chat')}
            onNavigateToReports={() => handleSelectTab('reports')}
            onNavigateToAnalytics={() => handleSelectTab('analytics')}
            onNavigateToSuggestions={() => handleSelectTab('suggestions')}
            onEditGoals={() => setShowEditGoals(true)}
          />
        );
      case 'scan':
        return (
          <FoodScanScreen
            userProfile={userProfile}
            onClose={() => setActiveTab(previousTab === 'scan' ? 'dashboard' : previousTab)}
            onFoodLogged={handleLogMeal}
          />
        );
      case 'chat':
        return (
          <AiChatScreen
            currentUser={currentUser}
            userProfile={userProfile}
            meals={meals}
          />
        );
      case 'reports':
        return <ReportsScreen userProfile={userProfile} />;
      case 'history':
        return (
          <MealHistoryScreen
            meals={meals}
            onDeleteMeal={handleDeleteMeal}
            onNavigateToScan={() => handleSelectTab('scan')}
          />
        );
      case 'analytics':
        return <AnalyticsScreen meals={meals} userProfile={userProfile} />;
      case 'suggestions':
        return (
          <SuggestionsScreen
            userProfile={userProfile}
            onSelectMeal={(item) => {
              handleLogMeal(item);
            }}
          />
        );
      case 'profile':
        return (
          <ProfileScreen
            currentUser={currentUser}
            userProfile={userProfile}
            onEditGoals={() => setShowEditGoals(true)}
            onLogout={handleSignOut}
            onNavigateToReports={() => handleSelectTab('reports')}
            onNavigateToAnalytics={() => handleSelectTab('analytics')}
          />
        );
      default:
        return (
          <DashboardScreen
            currentUser={currentUser}
            userProfile={userProfile}
            meals={meals}
            waterGlasses={waterGlasses}
            onUpdateWater={handleUpdateWater}
            trackerPreferences={trackerPrefs}
            trackersData={trackersData}
            onUpdateTrackerData={handleUpdateTrackerData}
            onUpdateTrackerPreferences={handleUpdateTrackerPreferences}
            onNavigateToScan={() => handleSelectTab('scan')}
            onNavigateToChat={() => handleSelectTab('chat')}
            onNavigateToReports={() => handleSelectTab('reports')}
            onNavigateToAnalytics={() => handleSelectTab('analytics')}
            onNavigateToSuggestions={() => handleSelectTab('suggestions')}
            onEditGoals={() => setShowEditGoals(true)}
          />
        );
    }
  };

  return (
    <SafeAreaProvider style={{ flex: 1 }}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        {/* Top App Bar with Clinical Brand & Avatar */}
        <TopAppBar
          userName={currentUser?.name || userProfile?.goalTitle || 'Health Member'}
          userPhoto={currentUser?.photoURL || null}
          activeTab={activeTab}
          onNotificationPress={handleNotificationPress}
          onProfilePress={() => handleSelectTab('profile')}
        />

        {/* Main Content Viewport */}
        <View style={styles.content}>{renderCurrentScreen()}</View>

        {/* Bottom Navigation Bar */}
        <BottomNavBar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24,
  },
  loadingTitle: {
    ...typography.headlineSmall,
    color: colors.primary,
    fontWeight: '700',
    marginTop: 12,
  },
  loadingSubtitle: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginTop: 4,
  },
});
