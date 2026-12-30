import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
  Text,
  Linking,
  BackHandler,
  AppState,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors as baseColors } from '../theme/colors';
import { typography } from '../theme/typography';
import { useTheme } from '../context/ThemeContext';
import TopAppBar from '../components/TopAppBar';
import BottomNavBar from '../components/BottomNavBar';
import NotificationsModal from '../components/NotificationsModal';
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
  updateMeal,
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
  syncFirebaseUserWithAzure,
  logMealToAzure,
  updateMealInAzure,
  getMealHistoryFromAzure,
  deleteMealFromAzure,
  getWaterFromAzure,
  saveWaterToAzure,
  getProfileFromAzure,
  saveProfileToAzure,
  getTrackersFromAzure,
  saveTrackersToAzure,
  clearAzureTokenCache,
} from '../services/azureStorageService';
import { getLocalDateString, normalizeMealDate } from '../utils/dateUtils';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';
import {
  fetchUserNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  requestAndroidPushPermission,
  triggerNativePopupIfNew,
} from '../services/notificationService';

const MEALS_CACHE_KEY = (uid) => `mealmentor_meals_${uid}`;

function mergeMealsByIdentity(primaryMeals = [], secondaryMeals = []) {
  const merged = [...primaryMeals];
  for (const item of secondaryMeals) {
    const exists = merged.some(
      (m) =>
        m.id === item.id ||
        (item.localId && (m.localId === item.localId || m.id === item.localId)) ||
        (m.localId && (item.id === m.localId || item.localId === m.localId)) ||
        (m.title === item.title && m.time === item.time && normalizeMealDate(m) === normalizeMealDate(item))
    );
    if (!exists) {
      merged.push(item);
    }
  }
  merged.sort((a, b) => {
    const dateCmp = String(normalizeMealDate(b)).localeCompare(String(normalizeMealDate(a)));
    if (dateCmp !== 0) return dateCmp;
    return String(b.createdAtIso || '').localeCompare(String(a.createdAtIso || ''));
  });
  return merged;
}

export default function AppNavigator() {
  const [authView, setAuthView] = useState('welcome');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [pendingEmail, setPendingEmail] = useState('');
  const [pendingOtpError, setPendingOtpError] = useState(null);
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [showEditGoals, setShowEditGoals] = useState(false);

  const { colors, themeMode, isDark, isGlass, glassTransparency } = useTheme();
  const awaitingOtpRef = useRef(false);
  useEffect(() => {
    awaitingOtpRef.current = awaitingOtp;
  }, [awaitingOtp]);

  const handleSignupStart = () => {
    awaitingOtpRef.current = true;
    setAwaitingOtp(true);
  };

  const handleSignupCancel = () => {
    awaitingOtpRef.current = false;
    setAwaitingOtp(false);
  };

  const { isKeyboardVisible } = useKeyboardHeight();

  // Profile-scoped state: Meals, Water, Trackers
  const [meals, setMeals] = useState([]);
  const [waterGlasses, setWaterGlasses] = useState(0);
  const [trackerPrefs, setTrackerPrefs] = useState(DEFAULT_TRACKER_PREFS);
  const [trackersData, setTrackersData] = useState(DEFAULT_TRACKER_DATA);

  // Main App Tab State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [previousTab, setPreviousTab] = useState('dashboard');

  // Notifications state (in-app modal + Android system popup triggers)
  const [notifications, setNotifications] = useState([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);

  const syncNotifications = useCallback(async (userObj, triggerNative = true) => {
    if (!userObj?.uid) return;
    const res = await fetchUserNotifications(userObj.uid, userObj);
    if (res) {
      setNotifications(res.notifications);
      setUnreadNotifCount(res.unreadCount);
      if (triggerNative) {
        await triggerNativePopupIfNew(userObj.uid, res.notifications);
      }
    }
  }, []);

  const hydrateFromAzure = useCallback(async (userObj) => {
    if (!userObj?.uid) return;
    try {
      const syncRes = await syncFirebaseUserWithAzure(userObj);
      const azProfile = syncRes?.profile || (await getProfileFromAzure(userObj.uid, userObj));
      if (azProfile) {
        setUserProfile((prev) => ({ ...(prev || {}), ...azProfile }));
        if (azProfile.hasCompletedOnboarding || azProfile.onboardingCompleted) {
          setHasCompletedOnboarding(true);
        }
      }

      const [azMealsRes, azWater, azTrackers] = await Promise.all([
        getMealHistoryFromAzure(userObj.uid, userObj),
        getWaterFromAzure(userObj.uid, null, userObj),
        getTrackersFromAzure(userObj.uid, null, userObj),
      ]);
      syncNotifications(userObj, true).catch(() => { });

      if (azMealsRes?.success && Array.isArray(azMealsRes.meals)) {
        setMeals((prev) => {
          const merged = mergeMealsByIdentity(azMealsRes.meals, prev);
          AsyncStorage.setItem(MEALS_CACHE_KEY(userObj.uid), JSON.stringify(merged.slice(0, 150))).catch(() => { });
          return merged;
        });
      }

      if (typeof azWater === 'number') {
        setWaterGlasses(azWater);
      }

      if (azTrackers) {
        if (azTrackers.trackerData && Object.keys(azTrackers.trackerData).length > 0) {
          setTrackersData((prev) => {
            const next = { ...DEFAULT_TRACKER_DATA, ...prev, ...azTrackers.trackerData };
            saveDailyTrackersData(userObj.uid, next).catch(() => { });
            return next;
          });
        }
        if (azTrackers.trackerPrefs && Object.keys(azTrackers.trackerPrefs).length > 0) {
          setTrackerPrefs((prev) => {
            const next = { ...DEFAULT_TRACKER_PREFS, ...prev, ...azTrackers.trackerPrefs };
            saveTrackerPreferences(userObj.uid, next).catch(() => { });
            return next;
          });
        }
      }
    } catch (err) {
      console.warn('Azure hydration notice:', err.message);
    }
  }, []);

  // Re-sync from Azure whenever app returns to foreground (e.g. after backgrounding or RAM pressure)
  useEffect(() => {
    let sub = null;
    try {
      sub = AppState.addEventListener('change', (nextState) => {
        try {
          if (nextState === 'active' && isAuthenticated && currentUser?.uid) {
            hydrateFromAzure(currentUser);
          }
        } catch {}
      });
    } catch {}
    return () => {
      try {
        sub?.remove?.();
      } catch {}
    };
  }, [isAuthenticated, currentUser, hydrateFromAzure]);

  // Handle Android hardware back button cleanly inside app navigation
  useEffect(() => {
    const onBackPress = () => {
      if (showEditGoals) {
        setShowEditGoals(false);
        return true;
      }
      if (!isAuthenticated) {
        if (authView === 'verify_otp') {
          setAwaitingOtp(false);
          setAuthView('register');
          return true;
        }
        if (authView === 'login' || authView === 'register') {
          setAuthView('welcome');
          return true;
        }
        return false;
      }
      if (activeTab !== 'dashboard') {
        setActiveTab('dashboard');
        return true;
      }
      return false;
    };

    let subscription = null;
    try {
      subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    } catch {}
    return () => {
      try {
        subscription?.remove?.();
      } catch {}
    };
  }, [showEditGoals, isAuthenticated, authView, activeTab]);

  // Listen for Deep Link from Home Screen Widgets
  useEffect(() => {
    const handleDeepLink = (event) => {
      try {
        if (event?.url && event.url.toLowerCase().includes('scan')) {
          setActiveTab('scan');
        }
      } catch {}
    };

    try {
      Linking.getInitialURL()
        .then((initialUrl) => {
          if (initialUrl && initialUrl.toLowerCase().includes('scan')) {
            setActiveTab('scan');
          }
        })
        .catch(() => { });
    } catch {}

    let subscription = null;
    try {
      subscription = Linking.addEventListener('url', handleDeepLink);
    } catch {}
    return () => {
      try {
        if (subscription && typeof subscription.remove === 'function') {
          subscription.remove();
        }
      } catch {}
    };
  }, []);

  // Keep Android & iOS Home Screen Widgets updated with live macros, enabled trackers & theme
  useEffect(() => {
    try {
      const today = getLocalDateString();
      const todayMeals = (Array.isArray(meals) ? meals : []).filter((m) => normalizeMealDate(m) === today);
      const totalCalories = todayMeals.reduce((sum, m) => sum + (Number(m.calories) || 0), 0);
      const totalProtein = todayMeals.reduce((sum, m) => sum + (Number(m.protein) || 0), 0);
      const totalCarbs = todayMeals.reduce((sum, m) => sum + (Number(m.carbs) || 0), 0);
      const totalFat = todayMeals.reduce((sum, m) => sum + (Number(m.fat) || 0), 0);

      const targetCalories = Number(userProfile?.dailyCalorieTarget) || 2100;
      const targetProtein = Number(userProfile?.dailyProteinTarget || userProfile?.macroGrams?.protein) || 125;
      const targetCarbs = Number(userProfile?.dailyCarbsTarget || userProfile?.macroGrams?.carbs) || 220;
      const targetFat = Number(userProfile?.dailyFatTarget || userProfile?.macroGrams?.fats) || 55;

      const medsList = Array.isArray(trackersData?.medicine) ? trackersData.medicine : [];
      const medicineTaken = medsList.filter((m) => m.taken).length;
      const enabledTrackers = Object.entries(trackerPrefs || {})
        .filter(([key, val]) => key !== 'overview' && val !== false)
        .map(([key]) => key);

      syncWidgetsWithApp({
        calories: totalCalories,
        targetCalories,
        protein: totalProtein,
        targetProtein,
        carbs: totalCarbs,
        targetCarbs,
        fat: totalFat,
        targetFat,
        steps: trackersData?.steps?.count || 0,
        targetSteps: trackersData?.steps?.target || 8000,
        water: waterGlasses || 0,
        targetWater: trackersData?.hydration?.target || 8,
        sleep: trackersData?.sleep?.hours || 0,
        targetSleep: trackersData?.sleep?.target || 8,
        workout: trackersData?.workout?.minutes || 0,
        targetWorkout: trackersData?.workout?.target || 45,
        medicineTaken,
        medicineTotal: medsList.length,
        weight: trackersData?.weight?.current ?? userProfile?.weightKg ?? 70,
        targetWeight: trackersData?.weight?.target ?? 68,
        enabledTrackers,
        themeMode,
        glassTransparency,
      });
    } catch {}
  }, [meals, waterGlasses, trackersData, trackerPrefs, userProfile, themeMode, glassTransparency]);

  // Subscribe to Firebase Auth state on mount
  useEffect(() => {
    const fallbackTimer = setTimeout(() => {
      setIsAuthLoading(false);
    }, 4500);

    try {
      checkRedirectResult()
        .then((res) => {
          if (res && res.success && res.user) {
            setCurrentUser(res.user);
            if (!awaitingOtpRef.current) {
              setIsAuthenticated(true);
            }
          }
        })
        .catch(() => { });
    } catch {}

    let unsubscribe = () => {};
    try {
      unsubscribe = subscribeToAuthChanges((user) => {
        clearTimeout(fallbackTimer);
        if (user) {
          setCurrentUser(user);
          if (!awaitingOtpRef.current) {
            setIsAuthenticated(true);
          }
        } else {
          setCurrentUser(null);
          setIsAuthenticated(false);
          setUserProfile(null);
          setMeals([]);
          setWaterGlasses(0);
          setHasCompletedOnboarding(false);
        }
        setIsAuthLoading(false);
      });
    } catch {
      clearTimeout(fallbackTimer);
      setIsAuthLoading(false);
    }

    return () => {
      clearTimeout(fallbackTimer);
      try {
        if (typeof unsubscribe === 'function') unsubscribe();
      } catch {}
    };
  }, []);

  // Hydrate profile, meals, water, and trackers from Azure PostgreSQL + Firestore for the active user profile
  useEffect(() => {
    if (!currentUser?.uid || awaitingOtp) return;

    // 1. Hydrate from Azure PostgreSQL for this profile
    hydrateFromAzure(currentUser);
    requestAndroidPushPermission().catch(() => { });

    // Poll notifications every 15s while app is open so owner pushes pop up promptly
    const notifInterval = setInterval(() => {
      syncNotifications(currentUser, true).catch(() => { });
    }, 15000);

    // 2. Also keep Firestore real-time listeners active
    const unsubProfile = subscribeToUserProfile(currentUser.uid, (profile) => {
      if (profile) {
        setUserProfile((prev) => ({ ...(prev || {}), ...profile }));
        if (profile.hasCompletedOnboarding || profile.onboardingCompleted) {
          setHasCompletedOnboarding(true);
        }
      }
    });

    const unsubMeals = subscribeToMeals(currentUser.uid, (cloudMeals) => {
      if (Array.isArray(cloudMeals)) {
        setMeals((prev) => mergeMealsByIdentity(prev, cloudMeals));
      }
    });

    const unsubWater = subscribeToWaterIntake(currentUser.uid, (glasses) => {
      setWaterGlasses((prev) => (glasses > 0 ? glasses : prev));
    });

    getTrackerPreferences(currentUser.uid).then((prefs) => {
      if (prefs) setTrackerPrefs((prev) => ({ ...prev, ...prefs }));
    });
    getDailyTrackersData(currentUser.uid).then((data) => {
      if (data) setTrackersData((prev) => ({ ...prev, ...data }));
    });

    return () => {
      clearInterval(notifInterval);
      unsubProfile();
      unsubMeals();
      unsubWater();
    };
  }, [currentUser?.uid, awaitingOtp, hydrateFromAzure, syncNotifications]);

  const handleUpdateTrackerData = (updater) => {
    setTrackersData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (!next || typeof next !== 'object') return prev;
      if (currentUser?.uid) {
        saveDailyTrackersData(currentUser.uid, next).catch(() => { });
        saveTrackersToAzure(currentUser.uid, { trackerData: next }, null, currentUser).catch(() => { });
      }
      return next;
    });
  };

  const handleUpdateTrackerPreferences = async (newPrefs) => {
    setTrackerPrefs(newPrefs);
    if (currentUser?.uid) {
      await saveTrackerPreferences(currentUser.uid, newPrefs);
      saveTrackersToAzure(currentUser.uid, { trackerPrefs: newPrefs }, null, currentUser).catch(() => { });
    }
  };

  const handleHealthSynced = (metrics) => {
    if (!metrics) return;
    if (metrics.waterGlasses > 0) {
      handleUpdateWater(metrics.waterGlasses);
    }
    handleUpdateTrackerData((prev) => {
      const nextSteps = metrics.steps > 0 ? metrics.steps : prev?.steps?.count || 0;
      return {
        ...prev,
        steps: {
          ...prev?.steps,
          count: nextSteps,
          distanceKm: +(nextSteps * 0.00075).toFixed(2),
          caloriesBurned: Math.round(nextSteps * 0.04),
          isLiveSensor: true,
        },
        ...(metrics.sleepHours > 0
          ? {
            sleep: {
              ...prev?.sleep,
              hours: metrics.sleepHours,
              quality:
                metrics.sleepHours >= 7.5
                  ? 'Optimal Rest'
                  : metrics.sleepHours >= 6
                    ? 'Fair Sleep'
                    : 'Needs Rest',
            },
          }
          : {}),
        ...(metrics.workoutMinutes > 0
          ? {
            workout: {
              ...prev?.workout,
              minutes: metrics.workoutMinutes,
              calories: metrics.workoutCalories || Math.round(metrics.workoutMinutes * 5.5),
              type: 'Health Connect Sync',
            },
          }
          : {}),
        ...(metrics.weightKg > 0
          ? {
            weight: {
              ...prev?.weight,
              current: metrics.weightKg,
              lastLoggedDate: 'Health Sync',
            },
          }
          : {}),
      };
    });
  };

  // Direct login (Email or Google) — no OTP required on returning login
  const handleLoginSuccess = (userData) => {
    setAwaitingOtp(false);
    setCurrentUser(userData);
    setIsAuthenticated(true);
  };

  // First Sign-Up (Email OR Google) — OTP is compulsory
  const handleRegisterSuccess = (userData, otpError = null) => {
    awaitingOtpRef.current = true;
    setCurrentUser(userData);
    setPendingEmail(userData?.email || '');
    setPendingOtpError(otpError || null);
    setAwaitingOtp(true);
    setIsAuthenticated(false);
    setAuthView('verify_otp');
  };

  const handleOtpVerified = () => {
    awaitingOtpRef.current = false;
    setPendingOtpError(null);
    setAwaitingOtp(false);
    setIsAuthenticated(true);
    setHasCompletedOnboarding(false);
    setAuthView('login');
  };

  const handleCompleteOnboarding = async (onboardingData) => {
    setUserProfile(onboardingData);
    setHasCompletedOnboarding(true);
    setActiveTab('dashboard');

    if (currentUser?.uid) {
      await Promise.allSettled([
        saveProfileToAzure(onboardingData, currentUser.uid, currentUser),
        saveUserProfile(currentUser.uid, onboardingData),
      ]);
    }

    Alert.alert(
      'Profile Saved',
      `Your clinical nutrition plan is now active for ${onboardingData.goalTitle} (${onboardingData.dietLabel}).`,
      [{ text: 'Explore Dashboard' }]
    );
  };

  const handleSelectTab = (tabKey) => {
    setPreviousTab(activeTab);
    setActiveTab(tabKey);
  };

  const handleSignOut = async () => {
    const uid = currentUser?.uid;
    await logoutUser();
    if (uid) clearAzureTokenCache(uid);
    setAwaitingOtp(false);
    setIsAuthenticated(false);
    setCurrentUser(null);
    setUserProfile(null);
    setMeals([]);
    setWaterGlasses(0);
    setHasCompletedOnboarding(false);
    setAuthView('welcome');
    setActiveTab('dashboard');
    setShowEditGoals(false);
  };

  const handleUpdateGoals = async (updated) => {
    setUserProfile(updated);
    setShowEditGoals(false);
    if (currentUser?.uid) {
      await Promise.allSettled([
        saveProfileToAzure(updated, currentUser.uid, currentUser),
        saveUserProfile(currentUser.uid, updated),
      ]);
    }
  };

  const parseMacroNum = (val) => {
    if (typeof val === 'number' && !Number.isNaN(val)) return Math.round(val);
    if (typeof val === 'string') {
      const parsed = parseFloat(val);
      return Number.isNaN(parsed) ? 0 : Math.round(parsed);
    }
    return 0;
  };

  const handleLogMeal = async (food) => {
    const tempId =
      food.id && !/^p\d+$/.test(String(food.id))
        ? String(food.id)
        : 'meal_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);

    const rawImage = food.imageUri || food.imageUrl || food.image || null;
    const safeImageUri =
      typeof rawImage === 'string' && (!rawImage.startsWith('data:') || rawImage.length < 10000)
        ? rawImage
        : null;

    const newMeal = {
      id: tempId,
      localId: tempId,
      title: food.title || food.name || 'Indian Meal',
      mealType: food.mealType || 'Lunch',
      time: food.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: food.date ? normalizeMealDate(food) : getLocalDateString(),
      calories: parseMacroNum(food.calories),
      protein: parseMacroNum(food.protein),
      carbs: parseMacroNum(food.carbs),
      fat: parseMacroNum(food.fat),
      fiber: parseMacroNum(food.fiber),
      imageUri: safeImageUri,
      createdAtIso: new Date().toISOString(),
    };

    setMeals((prev) => {
      const updated = [newMeal, ...prev.filter((m) => m.id !== newMeal.id)];
      if (currentUser?.uid) {
        AsyncStorage.setItem(MEALS_CACHE_KEY(currentUser.uid), JSON.stringify(updated.slice(0, 150))).catch(() => { });
      }
      return updated;
    });

    setActiveTab('dashboard');

    if (currentUser?.uid) {
      const [azRes, fsRes] = await Promise.allSettled([
        logMealToAzure(newMeal, currentUser.uid, currentUser),
        logMeal(currentUser.uid, newMeal),
      ]);

      const azureId = azRes.status === 'fulfilled' ? azRes.value?.meal?.azureId : null;
      const fsId = fsRes.status === 'fulfilled' ? fsRes.value?.id : null;
      const resolvedId = azureId || fsId;

      if (resolvedId && resolvedId !== tempId) {
        setMeals((prev) => {
          const updated = prev.map((m) =>
            m.id === tempId || m.localId === tempId
              ? { ...m, id: resolvedId, azureId: azureId || m.azureId, azureSynced: Boolean(azureId) }
              : m
          );
          AsyncStorage.setItem(MEALS_CACHE_KEY(currentUser.uid), JSON.stringify(updated.slice(0, 150))).catch(() => { });
          return updated;
        });
      }
    }

    Alert.alert(
      'Meal Logged',
      `${newMeal.title} (${newMeal.calories} kcal) saved to your profile diary.`,
      [{ text: 'View Dashboard' }]
    );
  };

  const handleUpdateMeal = async (mealId, updatedFields) => {
    if (!mealId) return;
    const cleanUpdates = {
      ...updatedFields,
      date: updatedFields.date ? normalizeMealDate({ date: updatedFields.date }) : undefined,
    };

    let targetMeal = null;
    setMeals((prev) => {
      const updated = prev.map((m) => {
        if (m.id === mealId || m.localId === mealId) {
          targetMeal = m;
          return { ...m, ...cleanUpdates };
        }
        return m;
      });
      if (currentUser?.uid) {
        AsyncStorage.setItem(MEALS_CACHE_KEY(currentUser.uid), JSON.stringify(updated.slice(0, 150))).catch(() => { });
      }
      return updated;
    });

    if (currentUser?.uid) {
      const azTarget = targetMeal?.azureId || targetMeal?.localId || mealId;
      await Promise.allSettled([
        updateMealInAzure(currentUser.uid, azTarget, cleanUpdates, currentUser),
        updateMeal(currentUser.uid, mealId, cleanUpdates),
      ]);
    }
  };

  const handleDeleteMeal = async (mealId) => {
    if (!mealId) return;
    let targetMeal = null;
    setMeals((prev) => {
      targetMeal = prev.find((m) => m.id === mealId || m.localId === mealId) || null;
      const filtered = prev.filter((m) => m.id !== mealId && m.localId !== mealId);
      if (currentUser?.uid) {
        AsyncStorage.setItem(MEALS_CACHE_KEY(currentUser.uid), JSON.stringify(filtered.slice(0, 150))).catch(() => { });
      }
      return filtered;
    });

    if (currentUser?.uid) {
      const azTarget = targetMeal?.azureId || targetMeal?.localId || mealId;
      await Promise.allSettled([
        deleteMealFromAzure(azTarget, currentUser.uid, currentUser),
        deleteMeal(currentUser.uid, mealId),
      ]);
    }
  };

  const handleUpdateWater = async (newCount) => {
    setWaterGlasses(newCount);
    if (currentUser?.uid) {
      saveWaterToAzure(newCount, currentUser.uid, currentUser).catch(() => { });
      await saveWaterIntake(currentUser.uid, newCount);
    }
  };

  const handleNotificationPress = () => {
    setShowNotificationsModal(true);
    if (currentUser?.uid) {
      syncNotifications(currentUser, false).catch(() => { });
    }
  };

  const handleMarkNotificationRead = async (notificationId) => {
    setNotifications((prev) =>
      prev.filter((n) => String(n.id) !== String(notificationId))
    );
    setUnreadNotifCount((prev) => Math.max(0, prev - 1));
    if (currentUser?.uid) {
      await markNotificationRead(currentUser.uid, notificationId, currentUser);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    setNotifications([]);
    setUnreadNotifCount(0);
    if (currentUser?.uid) {
      await markAllNotificationsRead(currentUser.uid, currentUser);
    }
  };

  // Auth Loading Splash Screen
  if (isAuthLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: isDark ? '#091114' : '#FFFFFF' }]}>
        <MaterialIcons name="local-dining" size={48} color={colors.primary} />
        <Text style={[styles.loadingTitle, { color: colors.primary }]}>MealMentor AI</Text>
        <Text style={[styles.loadingSubtitle, { color: colors.textMuted }]}>Clinical Nutrition & Metabolic Health</Text>
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
      </View>
    );
  }

  // 1. Unauthenticated Auth Flows (Welcome -> Login / Register -> Mandatory Verify OTP)
  if (!isAuthenticated) {
    return (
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
            onForgotPassword={() =>
              Alert.alert('Password Reset', 'Please use your registered email or sign in with Google.')
            }
          />
        )}
        {authView === 'register' && (
          <RegisterScreen
            onRegisterSuccess={handleRegisterSuccess}
            onNavigateToLogin={() => setAuthView('login')}
            onSignupStart={handleSignupStart}
            onSignupCancel={handleSignupCancel}
          />
        )}
        {authView === 'verify_otp' && (
          <VerifyOtpScreen
            email={pendingEmail}
            initialOtpError={pendingOtpError}
            onVerifySuccess={handleOtpVerified}
            onBackToRegister={() => {
              awaitingOtpRef.current = false;
              setPendingOtpError(null);
              setAwaitingOtp(false);
              setAuthView('register');
            }}
          />
        )}
      </SafeAreaView>
    );
  }

  // 2. Edit Goals Modal Screen
  if (showEditGoals) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <EditGoalsScreen
          userProfile={userProfile}
          onSaveGoals={handleUpdateGoals}
          onClose={() => setShowEditGoals(false)}
        />
      </SafeAreaView>
    );
  }

  // 3. Compulsory Onboarding Flow (Only Lab Report PDF is optional)
  if (!hasCompletedOnboarding) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.bgCreamSurface} />
        <OnboardingScreen
          currentUser={currentUser}
          onCompleteOnboarding={handleCompleteOnboarding}
        />
      </SafeAreaView>
    );
  }

  // 4. Main Application Flow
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
            onHealthSynced={handleHealthSynced}
            onUpdateMeal={handleUpdateMeal}
            onDeleteMeal={handleDeleteMeal}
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
            onUpdateMeal={handleUpdateMeal}
            onDeleteMeal={handleDeleteMeal}
            onNavigateToScan={() => handleSelectTab('scan')}
          />
        );
      case 'analytics':
        return (
          <AnalyticsScreen
            meals={meals}
            userProfile={userProfile}
            onNavigateToScan={() => handleSelectTab('scan')}
          />
        );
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
            onHealthSynced={handleHealthSynced}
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
            onHealthSynced={handleHealthSynced}
            onUpdateMeal={handleUpdateMeal}
            onDeleteMeal={handleDeleteMeal}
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
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: isDark ? '#091114' : isGlass ? '#E6F7F4' : '#FFFFFF' },
      ]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={colors.statusBarStyle}
        backgroundColor={isDark ? '#091114' : isGlass ? '#E6F7F4' : '#FFFFFF'}
      />

      {isGlass && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <LinearGradient
            colors={['#CCFBF1', '#E0F2FE', '#F0FDF4', '#FEF3C7']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.glassOrb, styles.glassOrbOne]} />
          <View style={[styles.glassOrb, styles.glassOrbTwo]} />
          <View style={[styles.glassOrb, styles.glassOrbThree]} />
        </View>
      )}

      {/* Top App Bar with Clinical Brand & Avatar */}
      <TopAppBar
        currentUser={currentUser}
        unreadCount={unreadNotifCount}
        onNotificationPress={handleNotificationPress}
        onProfilePress={() => handleSelectTab('profile')}
      />

      <NotificationsModal
        visible={showNotificationsModal}
        notifications={notifications}
        unreadCount={unreadNotifCount}
        onClose={() => setShowNotificationsModal(false)}
        onMarkRead={handleMarkNotificationRead}
        onMarkAllRead={handleMarkAllNotificationsRead}
      />

      {/* Main Content Viewport */}
      <View style={styles.content}>{renderCurrentScreen()}</View>

      {/* Bottom Navigation Bar (auto-hidden when keyboard is open so typing areas stay visible) */}
      {!isKeyboardVisible && (
        <BottomNavBar
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
        />
      )}
    </SafeAreaView>
  );
}

const colors = baseColors;

const styles = StyleSheet.create({
  glassOrb: {
    position: 'absolute',
    borderRadius: 999,
  },
  glassOrbOne: {
    width: 240,
    height: 240,
    top: -40,
    right: -60,
    backgroundColor: 'rgba(16, 185, 129, 0.24)',
  },
  glassOrbTwo: {
    width: 220,
    height: 220,
    top: 260,
    left: -70,
    backgroundColor: 'rgba(14, 165, 233, 0.22)',
  },
  glassOrbThree: {
    width: 200,
    height: 200,
    bottom: 60,
    right: -40,
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
  },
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
    ...typography.headlineSm,
    color: colors.primary,
    fontWeight: '700',
    marginTop: 12,
  },
  loadingSubtitle: {
    ...typography.bodyMd,
    color: colors.textMuted,
    marginTop: 4,
  },
});
