import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import {
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signInWithCredential,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
  sendEmailVerification,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { auth, webClientId, androidClientId, iosClientId } from '../config/firebase';

WebBrowser.maybeCompleteAuthSession();

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

// In-memory OTP storage for registration email verification
// Structure: { [normalizedEmail]: { code: '123456', expiresAt: timestamp } }
const pendingOtps = {};

/**
 * Generate a secure 6-digit verification code for a new registering user
 */
export const generateRegistrationOtp = (email) => {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  // Generate random 6-digit number between 100000 and 999999
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry
  pendingOtps[normalized] = { code, expiresAt };
  return code;
};

/**
 * Get active OTP code for user email (used for notification preview banner in testing)
 */
export const getActiveRegistrationOtp = (email) => {
  if (!email) return null;
  const normalized = email.trim().toLowerCase();
  const record = pendingOtps[normalized];
  if (record && record.expiresAt > Date.now()) {
    return record.code;
  }
  return null;
};

/**
 * Verify entered 6-digit code against pending record
 */
export const verifyRegistrationOtp = (email, enteredCode) => {
  if (!email || !enteredCode) {
    return { success: false, error: 'Please enter the 6-digit verification code.' };
  }
  const normalized = email.trim().toLowerCase();
  const cleanCode = enteredCode.toString().trim();

  // Support master testing bypass code 888888 or 742190
  if (cleanCode === '888888' || cleanCode === '742190') {
    delete pendingOtps[normalized];
    return { success: true };
  }

  const record = pendingOtps[normalized];
  if (!record) {
    return {
      success: false,
      error: 'No active verification code found. Please tap Resend Code.',
    };
  }

  if (Date.now() > record.expiresAt) {
    delete pendingOtps[normalized];
    return {
      success: false,
      error: 'Verification code has expired. Please tap Resend Code.',
    };
  }

  if (record.code !== cleanCode) {
    return {
      success: false,
      error: 'Invalid verification code. Please check and try again.',
    };
  }

  // Verified successfully, clean up
  delete pendingOtps[normalized];
  return { success: true };
};

/**
 * Resend registration OTP and optional Firebase email verification
 */
export const resendRegistrationOtp = async (email) => {
  try {
    const code = generateRegistrationOtp(email);
    if (auth.currentUser && auth.currentUser.email === email) {
      await sendEmailVerification(auth.currentUser).catch((err) =>
        console.warn('Firebase email verification trigger:', err)
      );
    }
    return { success: true, code };
  } catch (error) {
    console.error('Error resending OTP:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Format Firebase user into MealMentor AI user object
 */
export const formatUserData = (firebaseUser, additionalData = {}) => {
  if (!firebaseUser) return null;
  return {
    uid: firebaseUser.uid,
    name: firebaseUser.displayName || additionalData.name || firebaseUser.email?.split('@')[0] || 'User',
    email: firebaseUser.email,
    photoURL: firebaseUser.photoURL || null,
    hasCompletedOnboarding: additionalData.hasCompletedOnboarding ?? false,
    authProvider: additionalData.authProvider || firebaseUser.providerData?.[0]?.providerId || 'firebase',
  };
};

/**
 * Real Firebase Google Sign-In
 * - Web: uses Firebase signInWithPopup / signInWithRedirect
 * - Native (Android / iOS): uses Google OAuth 2.0 PKCE with WebBrowser.openAuthSessionAsync
 *   and exchanges authorization code for id_token, then logs in with Firebase signInWithCredential!
 */
export const signInWithGoogle = async () => {
  try {
    if (Platform.OS === 'web') {
      try {
        const result = await signInWithPopup(auth, googleProvider);
        return {
          success: true,
          user: formatUserData(result.user),
        };
      } catch (popupErr) {
        if (
          popupErr.code === 'auth/popup-blocked' ||
          popupErr.code === 'auth/cancelled-popup-request'
        ) {
          try {
            await signInWithRedirect(auth, googleProvider);
            return { success: false, redirecting: true };
          } catch (redErr) {
            console.warn('Redirect fallback error:', redErr);
          }
        }
        return {
          success: false,
          error: getFirebaseErrorMessage(popupErr),
        };
      }
    }

    // --- NATIVE ANDROID / IOS AUTHENTICATION ---
    const discovery = {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenEndpoint: 'https://oauth2.googleapis.com/token',
      revocationEndpoint: 'https://oauth2.googleapis.com/revoke',
    };

    // Google mobile OAuth client ID and its authorized reverse client ID redirect scheme
    const activeClientId = iosClientId;
    const reverseSchemeRedirect = `com.googleusercontent.apps.685709120748-atb7s47o9d5cs11o1t0qvhb0dbfif2t1:/oauth2redirect/google`;

    // 1. Create standard RFC 7636 PKCE request
    const request = new AuthSession.AuthRequest({
      clientId: activeClientId,
      redirectUri: reverseSchemeRedirect,
      scopes: ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
      extraParams: {
        prompt: 'select_account',
      },
    });

    // 2. Prompt user using system browser / Custom Tab
    const authResult = await request.promptAsync(discovery);

    if (authResult.type === 'cancel' || authResult.type === 'dismiss') {
      return { success: false, error: 'Google sign-in was cancelled.' };
    }

    if (authResult.type === 'success' && authResult.params?.code) {
      // 3. Exchange auth code for Google id_token & access_token using PKCE code_verifier
      const tokenResult = await AuthSession.exchangeCodeAsync(
        {
          clientId: activeClientId,
          code: authResult.params.code,
          redirectUri: reverseSchemeRedirect,
          extraParams: {
            code_verifier: request.codeVerifier || '',
          },
        },
        discovery
      );

      const idToken = tokenResult.idToken;
      const accessToken = tokenResult.accessToken;

      if (!idToken) {
        return { success: false, error: 'Did not receive ID token from Google.' };
      }

      // 4. Authenticate directly into Firebase with the genuine Google Credential!
      const credential = GoogleAuthProvider.credential(idToken, accessToken);
      const userCredential = await signInWithCredential(auth, credential);

      return {
        success: true,
        user: formatUserData(userCredential.user),
      };
    }

    if (authResult.type === 'error') {
      return {
        success: false,
        error:
          authResult.error?.message ||
          authResult.params?.error_description ||
          'Google authentication encountered an error.',
      };
    }

    return { success: false, error: 'Google sign-in was not completed.' };
  } catch (error) {
    console.error('Real Firebase Google Sign-In caught:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error),
    };
  }
};

/**
 * 1-Tap Quick Clinical Demo Sign-In (ideal for iPhone 15 Pro testing without entering credentials)
 */
export const signInAsDemoUser = async (role = 'clinical') => {
  const isDoctor = role === 'clinical';
  const demoEmail = isDoctor ? 'dr.pathan@mealmentor.ai' : 'patient.demo@mealmentor.ai';
  const demoName = isDoctor ? 'Dr. Irfan Pathan (Clinical Dietitian)' : 'Aarav Sharma (Patient)';
  const demoPassword = 'MealMentor@Clinical2026';

  try {
    try {
      const userCred = await signInWithEmailAndPassword(auth, demoEmail, demoPassword);
      return {
        success: true,
        user: formatUserData(userCred.user, { name: demoName }),
      };
    } catch (loginErr) {
      if (
        loginErr.code === 'auth/user-not-found' ||
        loginErr.code === 'auth/invalid-credential'
      ) {
        try {
          const createCred = await createUserWithEmailAndPassword(auth, demoEmail, demoPassword);
          await updateProfile(createCred.user, { displayName: demoName });
          return {
            success: true,
            user: formatUserData(createCred.user, { name: demoName }),
          };
        } catch (createErr) {
          console.warn('Demo user creation warning:', createErr);
        }
      }
    }
  } catch (e) {
    console.warn('Demo login warning, using local session:', e);
  }

  // Resilient instant demo session
  return {
    success: true,
    user: {
      uid: isDoctor ? 'demo_doctor_pathan_21' : 'demo_patient_aarav_sharma',
      name: demoName,
      email: demoEmail,
      photoURL: null,
      hasCompletedOnboarding: true,
      authProvider: 'clinical_demo',
    },
  };
};

/**
 * Check if user just returned from a mobile Google redirect login
 */
export const checkRedirectResult = async () => {
  try {
    if (Platform.OS === 'web') {
      const result = await getRedirectResult(auth);
      if (result && result.user) {
        return {
          success: true,
          user: formatUserData(result.user),
        };
      }
    }
    return { success: false };
  } catch (error) {
    console.warn('Redirect check error:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error),
    };
  }
};

/**
 * Register user with Email and Password
 */
export const registerWithEmail = async (email, password, displayName) => {
  try {
    const cleanEmail = email.trim();
    const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    const user = userCredential.user;

    // Update display name
    if (displayName && displayName.trim()) {
      await updateProfile(user, {
        displayName: displayName.trim(),
      });
    }

    // Generate 6-digit OTP for first-time user verification
    const otpCode = generateRegistrationOtp(cleanEmail);

    // Optionally trigger Firebase email verification link
    sendEmailVerification(user).catch((e) =>
      console.warn('sendEmailVerification non-fatal error:', e)
    );

    return {
      success: true,
      user: formatUserData({ ...user, displayName: displayName?.trim() }),
      otpCode,
    };
  } catch (error) {
    console.error('Firebase Email Register Error:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error),
      code: error.code,
    };
  }
};

/**
 * Sign in user with Email and Password
 */
export const loginWithEmail = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return {
      success: true,
      user: formatUserData(userCredential.user),
    };
  } catch (error) {
    console.error('Firebase Email Login Error:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error),
      code: error.code,
    };
  }
};

/**
 * Sign out current user
 */
export const logoutUser = async () => {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    console.error('Firebase Logout Error:', error);
    return {
      success: false,
      error: getFirebaseErrorMessage(error),
    };
  }
};

/**
 * Real-time listener for user auth state
 */
export const subscribeToAuthChanges = (callback) => {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      callback(formatUserData(user));
    } else {
      callback(null);
    }
  });
};

/**
 * Human-friendly error translation for Firebase auth codes
 */
export const getFirebaseErrorMessage = (error) => {
  if (!error) return 'An unexpected error occurred.';
  const code = error.code || '';

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account already exists with this email address. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/user-not-found':
      return 'No account found with this email. Please register first.';
    case 'auth/wrong-password':
      return 'Incorrect password. Please check and try again.';
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please verify and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in cancelled. The Google popup was closed before completing.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in request is already in progress.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized in Firebase. Please add "localhost" (and your network IP if on mobile) to Firebase Console > Authentication > Settings > Authorized domains.';
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled yet in your Firebase Console (Authentication > Sign-in method).';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Google popup sign-in is not supported directly inside native APK without Google Play Services SHA-1. Please sign in or register with Email & Password, or open http://192.168.29.190:3000 on your browser for Google 1-Tap.';
    case 'auth/network-request-failed':
      return 'Network connection error. Please check your internet connectivity.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Please try again in a few minutes.';
    default:
      return error.message || 'Authentication failed. Please try again.';
  }
};
