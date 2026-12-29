import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  ActivityIndicator,
  Dimensions,
  StatusBar,
  Platform,
  Alert,
  TextInput,
  ScrollView,
  Modal,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { colors } from '../theme/colors';
import { typography } from '../theme/typography';
import { analyzeFoodPhoto } from '../services/aiService';
import { getLocalDateString } from '../utils/dateUtils';
import { useKeyboardHeight } from '../hooks/useKeyboardHeight';

const { width, height } = Dimensions.get('window');

const PRESET_MEALS = [
  { title: 'Dal Tadka & 2 Rotis', calories: 420, protein: 16, carbs: 62, fat: 12, fiber: 8 },
  { title: 'Paneer Bhurji & Multigrain Roti', calories: 460, protein: 24, carbs: 38, fat: 22, fiber: 6 },
  { title: 'Masala Dosa & Sambar', calories: 380, protein: 10, carbs: 66, fat: 10, fiber: 5 },
  { title: 'Brown Rice & Rajma Bowl', calories: 450, protein: 18, carbs: 76, fat: 8, fiber: 11 },
  { title: 'Oats, Chia & Mixed Berries', calories: 320, protein: 12, carbs: 52, fat: 6, fiber: 9 },
  { title: 'Grilled Chicken & Steamed Veggies', calories: 440, protein: 44, carbs: 14, fat: 12, fiber: 4 },
  { title: 'Egg Curry & Jeera Rice', calories: 480, protein: 22, carbs: 58, fat: 18, fiber: 3 },
  { title: 'Sprouts Salad & Lemon Dressing', calories: 210, protein: 14, carbs: 32, fat: 3, fiber: 7 },
];

/**
 * Helper to convert any local URI to base64 if needed
 */
async function getBase64FromUri(uri) {
  try {
    const res = await fetch(uri);
    const blob = await res.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const resultStr = reader.result;
        if (typeof resultStr === 'string') {
          resolve(resultStr.replace(/^data:image\/\w+;base64,/, ''));
        } else {
          resolve(null);
        }
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    console.warn('Fallback URI to base64 conversion error:', err);
    return null;
  }
}

/**
 * Helper to extract photo capture date from EXIF or file metadata
 */
function extractDateFromAsset(asset, fileObj) {
  try {
    if (asset?.exif) {
      const dateStr = asset.exif.DateTimeOriginal || asset.exif.DateTime || asset.exif.DateTimeDigitized;
      if (dateStr) {
        const parts = String(dateStr).trim().split(/[\sT]+/);
        if (parts[0]) {
          const datePart = parts[0].replace(/:/g, '-');
          const timePart = parts[1] || '12:00:00';
          const d = new Date(`${datePart}T${timePart}`);
          if (!isNaN(d.getTime())) return d;
        }
      }
    }
    if (fileObj?.lastModified) {
      const d = new Date(fileObj.lastModified);
      if (!isNaN(d.getTime())) return d;
    }
    if (fileObj?.lastModifiedDate) {
      const d = new Date(fileObj.lastModifiedDate);
      if (!isNaN(d.getTime())) return d;
    }
  } catch (err) {
    console.warn('Date extract error:', err);
  }
  return null;
}

const ANALYSIS_STAGES = [
  'Scanning Plate Contours & Food Geometry...',
  'Identifying Indian Dishes & Ingredients...',
  'Computing Clinical Calories & Macro Targets...',
];

export default function FoodScanScreen({ onClose, onFoodLogged, userProfile }) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);
  const { keyboardHeight } = useKeyboardHeight();

  const [isScanning, setIsScanning] = useState(true);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState(0);
  const [scanDuration, setScanDuration] = useState(0);
  const [aiConfidence, setAiConfidence] = useState(null);
  const [azureBlobUrl, setAzureBlobUrl] = useState(null);
  const [servingSizeNote, setServingSizeNote] = useState('');
  const [aiNotes, setAiNotes] = useState('');

  // Camera Guidance & Guide Modal (Full-Screen for first time users)
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Check if first-time user to automatically show guidance card
  useEffect(() => {
    (async () => {
      try {
        const seen = await AsyncStorage.getItem('@mealmentor_food_guide_seen');
        if (!seen) {
          setShowGuideModal(true);
        }
      } catch (e) {
        console.warn('Guide check error:', e);
      }
    })();
  }, []);

  // Request camera permission once on mount for native viewfinder (avoid re-trigger loop on denial)
  useEffect(() => {
    if (Platform.OS !== 'web' && !permission?.granted) {
      requestPermission().catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDismissGuide = async () => {
    setShowGuideModal(false);
    try {
      await AsyncStorage.setItem('@mealmentor_food_guide_seen', 'true');
    } catch (e) {
      console.warn('Save guide error:', e);
    }
    if (Platform.OS !== 'web' && (!permission || !permission.granted)) {
      requestPermission();
    }
  };

  // Dedicated Phone Hardware Camera Launcher
  const handleLaunchDirectCamera = async () => {
    setNoFoodAlert(null);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera Permission Required', 'Please allow camera access to photograph your meal.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.72,
        base64: true,
        exif: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedLogDate(new Date());
        processCapturedPhoto(asset.uri, asset.base64, new Date());
      }
    } catch (err) {
      console.warn('Direct camera error:', err);
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    }
  };

  // Past Photo Date Prompt (Healthify-style)
  const [datePrompt, setDatePrompt] = useState(null);
  const [selectedLogDate, setSelectedLogDate] = useState(null);

  // In-Screen No Food Alert
  const [noFoodAlert, setNoFoodAlert] = useState(null);

  // Verification & Portion Adjustment State
  const [showVerification, setShowVerification] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [selectedMealType, setSelectedMealType] = useState('Lunch');
  const [portionMultiplier, setPortionMultiplier] = useState(1.0);
  const [baseMacros, setBaseMacros] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fiber: 0,
  });

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);

  // Animated laser scan line & Circular Radar HUD animations
  const scanAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const radarAnim = useRef(new Animated.Value(0)).current;

  // Radar loading animation & timer loop
  useEffect(() => {
    let timerInterval = null;
    let stageInterval = null;
    let rotateLoop = null;
    let pulseLoop = null;
    let radarLoop = null;

    if (isAnalyzing) {
      setScanDuration(0);
      setAnalysisStage(0);

      const startTime = Date.now();
      timerInterval = setInterval(() => {
        setScanDuration((Date.now() - startTime) / 1000);
      }, 100);

      stageInterval = setInterval(() => {
        setAnalysisStage((prev) => (prev + 1) % ANALYSIS_STAGES.length);
      }, 650);

      rotateAnim.setValue(0);
      rotateLoop = Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        })
      );
      rotateLoop.start();

      pulseAnim.setValue(1);
      pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.15,
            duration: 550,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1.0,
            duration: 550,
            useNativeDriver: true,
          }),
        ])
      );
      pulseLoop.start();

      radarAnim.setValue(0);
      radarLoop = Animated.loop(
        Animated.timing(radarAnim, {
          toValue: 1,
          duration: 1300,
          useNativeDriver: true,
        })
      );
      radarLoop.start();
    }

    return () => {
      if (timerInterval) clearInterval(timerInterval);
      if (stageInterval) clearInterval(stageInterval);
      if (rotateLoop) rotateLoop.stop();
      if (pulseLoop) pulseLoop.stop();
      if (radarLoop) radarLoop.stop();
    };
  }, [isAnalyzing]);

  // Web camera streaming fallback
  useEffect(() => {
    let activeStream = null;

    const startWebCamera = async () => {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.mediaDevices) {
        try {
          const constraints = {
            video: {
              facingMode: { ideal: 'environment' },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          };

          const stream = await navigator.mediaDevices.getUserMedia(constraints);
          activeStream = stream;
          streamRef.current = stream;

          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch((e) => console.log('Video play error:', e));
          }
          setCameraActive(true);
        } catch (err) {
          console.warn('Web camera stream error:', err.message);
        }
      }
    };

    startWebCamera();

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((track) => track.stop());
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Scanning laser animation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 2200,
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 2200,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [scanAnim]);

  const translateY = scanAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [height * 0.16, height * 0.52],
  });

  // Launch device photo gallery with EXIF extraction & date check
  const handleLaunchGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Gallery Permission Required', 'Please grant photo library access to choose meal photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.68,
        base64: true,
        exif: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const detectedDate = extractDateFromAsset(asset);

        // Healthify-style check: If photo was taken on another date, prompt user!
        if (detectedDate && detectedDate.toDateString() !== new Date().toDateString()) {
          const formattedDate = detectedDate.toLocaleDateString([], {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
          const todayFormatted = new Date().toLocaleDateString([], {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });

          setDatePrompt({
            photoDate: detectedDate,
            formattedDate,
            todayFormatted,
            onConfirm: (usePhotoDate) => {
              const chosenDate = usePhotoDate ? detectedDate : new Date();
              setSelectedLogDate(chosenDate);
              setDatePrompt(null);
              processCapturedPhoto(asset.uri, asset.base64, chosenDate);
            },
          });
          return;
        }

        setSelectedLogDate(new Date());
        processCapturedPhoto(asset.uri, asset.base64, new Date());
      }
    } catch (err) {
      console.warn('Gallery launch error, falling back to file input:', err);
      if (fileInputRef.current) {
        fileInputRef.current.click();
      }
    }
  };

  // Main capture handler (Native CameraView or Web canvas)
  const handleCapture = async () => {
    setNoFoodAlert(null);
    setSelectedLogDate(new Date());

    // 1. Native mobile live camera capture via CameraView
    if (Platform.OS !== 'web') {
      if (cameraRef.current) {
        try {
          const photo = await cameraRef.current.takePictureAsync({
            quality: 0.72,
            base64: true,
          });
          if (photo?.uri) {
            processCapturedPhoto(photo.uri, photo.base64, new Date());
            return;
          }
        } catch (err) {
          console.warn('Native CameraView capture error, opening direct phone camera:', err);
          return handleLaunchDirectCamera();
        }
      } else {
        return handleLaunchDirectCamera();
      }
    }

    // 2. Web browser canvas stream capture with fast downscaling
    if (cameraActive && videoRef.current && Platform.OS === 'web') {
      try {
        const video = videoRef.current;
        const canvas = document.createElement('canvas');
        const maxDim = 960;
        let w = video.videoWidth || 640;
        let h = video.videoHeight || 480;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const photoUrl = canvas.toDataURL('image/jpeg', 0.68);
        const base64Part = photoUrl.replace(/^data:image\/jpeg;base64,/, '');
        processCapturedPhoto(photoUrl, base64Part, new Date());
        return;
      } catch (err) {
        console.error('Error capturing canvas frame:', err);
      }
    }

    // 3. Fallback: launch system camera picker if CameraView was not ready
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (perm.granted) {
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.68,
          base64: true,
        });
        if (!result.canceled && result.assets?.[0]) {
          processCapturedPhoto(result.assets[0].uri, result.assets[0].base64, new Date());
        }
      }
    } catch (pickerErr) {
      console.warn('Fallback camera picker error:', pickerErr);
    }
  };

  // Process captured/selected photo and run AI vision + Azure upload
  const processCapturedPhoto = async (photoUri, base64Data, targetDate = new Date()) => {
    setCapturedPhoto(photoUri);
    setIsScanning(false);
    setIsAnalyzing(true);
    setNoFoodAlert(null);
    setPortionMultiplier(1.0);
    setAiConfidence(null);
    setAzureBlobUrl(null);
    setSelectedLogDate(targetDate);

    try {
      let cleanBase64 = base64Data;
      if (!cleanBase64 && photoUri) {
        cleanBase64 = await getBase64FromUri(photoUri);
      }

      if (!cleanBase64) {
        Alert.alert(
          'Image Processing Error',
          'Could not read photo bytes. Please retake the photo using the camera shutter.',
          [{ text: 'Retake', onPress: handleResetCamera }]
        );
        handleResetCamera();
        return;
      }

      // Send image base64 to backend (which uploads to Azure Blob Storage & calls Gemini Vision)
      const result = await analyzeFoodPhoto(cleanBase64, userProfile);

      if (result.success && result.data) {
        // Check if image actually contains edible food!
        if (result.data.isFood === false || result.data.dishName === 'No Food Detected') {
          handleResetCamera();
          setNoFoodAlert({
            message: result.data.notes || 'No edible food or meal was detected in this photo. Please retake or upload a clear photo of your food plate.',
          });
          return;
        }

        // Edible food detected successfully!
        setCustomTitle(result.data.dishName || result.data.foodName || 'Detected Meal');
        setBaseMacros({
          calories: Number(result.data.calories) || 0,
          protein: Number(result.data.protein) || 0,
          carbs: Number(result.data.carbs) || 0,
          fat: Number(result.data.fat) || 0,
          fiber: Number(result.data.fiber) || 0,
        });
        setServingSizeNote(result.data.servingSize || result.data.portionSize || '1 standard serving');
        setAiNotes(result.data.notes || result.data.clinicalAdvice || 'Balanced meal analyzed with Clinical AI');
        setAiConfidence(result.data.confidence || 'high');
        if (result.data.imageUrl) {
          setAzureBlobUrl(result.data.imageUrl);
        }
        setShowVerification(true);
      } else {
        // Fallback: let user enter manually or retake
        Alert.alert(
          'Analysis Notice',
          result.error || 'AI could not fully identify this meal. Would you like to retake or enter details manually?',
          [
            { text: 'Retake Photo', onPress: handleResetCamera },
            { text: 'Enter Details', onPress: () => setShowVerification(true) },
          ]
        );
        setShowVerification(true);
      }
    } catch (err) {
      console.warn('Food analysis error:', err);
      Alert.alert(
        'Analysis Notice',
        'Could not complete automatic photo analysis. You can confirm or enter details manually.',
        [
          { text: 'Retake Photo', onPress: handleResetCamera },
          { text: 'Enter Details', onPress: () => setShowVerification(true) },
        ]
      );
      setShowVerification(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleResetCamera = () => {
    setCapturedPhoto(null);
    setIsScanning(true);
    setShowVerification(false);
    setAzureBlobUrl(null);
    setCustomTitle('');
    setBaseMacros({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
    setSelectedLogDate(null);
  };

  const handleFileChange = (e) => {
    const file = e?.target?.files?.[0];
    if (file) {
      const detectedDate = extractDateFromAsset(null, file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        const base64Part = dataUrl.replace(/^data:image\/\w+;base64,/, '');

        if (detectedDate && detectedDate.toDateString() !== new Date().toDateString()) {
          const formattedDate = detectedDate.toLocaleDateString([], {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });
          const todayFormatted = new Date().toLocaleDateString([], {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          });

          setDatePrompt({
            photoDate: detectedDate,
            formattedDate,
            todayFormatted,
            onConfirm: (usePhotoDate) => {
              const chosenDate = usePhotoDate ? detectedDate : new Date();
              setSelectedLogDate(chosenDate);
              setDatePrompt(null);
              processCapturedPhoto(dataUrl, base64Part, chosenDate);
            },
          });
          return;
        }

        setSelectedLogDate(new Date());
        processCapturedPhoto(dataUrl, base64Part, new Date());
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectPreset = (preset) => {
    setCustomTitle(preset.title);
    setBaseMacros({
      calories: preset.calories,
      protein: preset.protein,
      carbs: preset.carbs,
      fat: preset.fat,
      fiber: preset.fiber || 0,
    });
  };

  const handleConfirmLog = () => {
    const finalCalories = Math.round(baseMacros.calories * portionMultiplier);
    const finalProtein = Math.round(baseMacros.protein * portionMultiplier);
    const finalCarbs = Math.round(baseMacros.carbs * portionMultiplier);
    const finalFat = Math.round(baseMacros.fat * portionMultiplier);
    const finalFiber = Math.round((baseMacros.fiber || 0) * portionMultiplier);

    const logDate = selectedLogDate || new Date();
    const timeString = logDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateString = getLocalDateString(logDate);

    const safeImageUri =
      azureBlobUrl ||
      (typeof capturedPhoto === 'string' && !capturedPhoto.startsWith('data:') ? capturedPhoto : null);

    const mealPayload = {
      id: 'meal_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      title: customTitle.trim() || 'Indian Meal',
      mealType: selectedMealType,
      time: timeString,
      date: dateString,
      calories: finalCalories,
      protein: finalProtein,
      carbs: finalCarbs,
      fat: finalFat,
      fiber: finalFiber,
      imageUri: safeImageUri,
    };

    // Dismiss review sheet and reset scanner state cleanly before navigating
    setShowVerification(false);
    setCapturedPhoto(null);
    setAzureBlobUrl(null);
    setPortionMultiplier(1.0);
    setCustomTitle('');
    setBaseMacros({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
    setSelectedLogDate(null);
    setIsAnalyzing(false);
    setIsScanning(true);
    setDatePrompt(null);

    if (onFoodLogged) {
      onFoodLogged(mealPayload);
    } else if (onClose) {
      onClose();
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {Platform.OS === 'web' && (
        <input
          type="file"
          ref={fileInputRef}
          accept="image/*"
          capture="environment"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
      )}

      {/* Background / Live Camera Viewport */}
      {capturedPhoto ? (
        <Image source={{ uri: capturedPhoto }} style={styles.cameraBackground} />
      ) : Platform.OS !== 'web' ? (
        permission?.granted ? (
          <CameraView
            ref={cameraRef}
            style={[StyleSheet.absoluteFillObject, { width: '100%', height: '100%' }]}
            facing="back"
            mode="picture"
            enableTorch={false}
          />
        ) : (
          <View style={styles.nativeCameraFallback}>
            <View style={styles.cameraHaloCircle}>
              <MaterialIcons name="photo-camera" size={54} color="#34D399" />
            </View>
            <Text style={styles.fallbackTitle}>Camera Access Required</Text>
            <Text style={styles.fallbackSubtitle}>
              Allow camera access to view and auto-detect meals live inside the scanner frame
            </Text>
            <TouchableOpacity style={styles.openCameraPill} onPress={requestPermission} activeOpacity={0.85}>
              <MaterialIcons name="camera-alt" size={20} color="#FFFFFF" />
              <Text style={styles.openCameraPillText}>Enable In-App Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.openCameraPill, { backgroundColor: '#005C55', marginTop: 10 }]} onPress={handleLaunchDirectCamera} activeOpacity={0.85}>
              <MaterialIcons name="camera" size={20} color="#FFFFFF" />
              <Text style={styles.openCameraPillText}>Open Phone Camera</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.galleryFallbackBtn} onPress={handleLaunchGallery} activeOpacity={0.85}>
              <MaterialIcons name="photo-library" size={18} color="#34D399" />
              <Text style={styles.galleryFallbackText}>Choose from Photo Library</Text>
            </TouchableOpacity>
          </View>
        )
      ) : (
        <video
          ref={videoRef}
          playsInline
          autoPlay
          muted
          style={styles.cameraVideo}
        />
      )}

      {/* Industry-Grade Circular Radar HUD Loading Screen */}
      {isAnalyzing && (
        <View style={styles.circularLoadingOverlay}>
          <View style={styles.radarGlassBackdrop} />

          {/* Circular Scanner HUD */}
          <View style={styles.hudContainer}>
            {/* Expanding Radar Ripple Waves */}
            <Animated.View
              style={[
                styles.radarWave,
                {
                  transform: [
                    {
                      scale: radarAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.7, 2.3],
                      }),
                    },
                  ],
                  opacity: radarAnim.interpolate({
                    inputRange: [0, 0.7, 1],
                    outputRange: [0.75, 0.35, 0],
                  }),
                },
              ]}
            />

            {/* Outer Rotating Glowing Ring */}
            <Animated.View
              style={[
                styles.rotatingRing,
                {
                  transform: [
                    {
                      rotate: rotateAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', '360deg'],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.ringTickTop} />
              <View style={styles.ringTickRight} />
              <View style={styles.ringTickBottom} />
              <View style={styles.ringTickLeft} />
            </Animated.View>

            {/* Middle Concentric Orbit Ring */}
            <View style={styles.orbitRing} />

            {/* Center Pulse Orb */}
            <Animated.View
              style={[
                styles.centerPulseOrb,
                {
                  transform: [{ scale: pulseAnim }],
                },
              ]}
            >
              <MaterialIcons name="restaurant" size={34} color="#34D399" />
            </Animated.View>
          </View>

          {/* Real-time Status Badge & Step Text */}
          <View style={styles.loadingInfoContainer}>
            <View style={styles.speedBadge}>
              <MaterialIcons name="bolt" size={16} color="#FBBF24" />
              <Text style={styles.speedBadgeText}>
                Clinical AI Vision • {scanDuration.toFixed(1)}s
              </Text>
            </View>

            <Text style={styles.loadingStageTitle}>
              {ANALYSIS_STAGES[analysisStage] || 'Analyzing Food Plate...'}
            </Text>

            <Text style={styles.loadingStageSubtitle}>
              Detecting Indian culinary ingredients, portion weights & clinical targets
            </Text>

            {/* Cloud Sync Status */}
            <View style={styles.cloudSyncPill}>
              <MaterialIcons name="cloud-done" size={15} color="#38BDF8" />
              <Text style={styles.cloudSyncText}>Syncing to Azure Blob Storage</Text>
            </View>
          </View>
        </View>
      )}

      <View style={styles.darkVignette} />

      {/* Top Controls Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconCircleBtn} onPress={onClose} activeOpacity={0.8}>
          <MaterialIcons name="close" size={24} color="#ffffff" />
        </TouchableOpacity>
        <View style={styles.lensBadge}>
          <MaterialIcons name="auto-awesome" size={14} color="#34D399" />
          <Text style={styles.lensBadgeText}>Clinical Food Vision</Text>
        </View>
        <View style={styles.topRightBtns}>
          <TouchableOpacity
            style={[styles.iconCircleBtn, { marginRight: 8 }]}
            onPress={() => setShowGuideModal(true)}
            activeOpacity={0.8}
          >
            <MaterialIcons name="menu-book" size={20} color="#ffffff" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconCircleBtn}
            onPress={() => setShowVerification(true)}
            activeOpacity={0.8}
          >
            <MaterialIcons name="edit" size={22} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>

      {/* In-Screen No Food Detected Feedback */}
      {noFoodAlert && !showVerification && (
        <View style={styles.noFoodAlertCard}>
          <View style={styles.noFoodHeader}>
            <View style={styles.noFoodIcon}>
              <MaterialIcons name="no-meals" size={22} color="#EF4444" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.noFoodTitle}>No Food Detected</Text>
              <Text style={styles.noFoodMessage}>{noFoodAlert.message}</Text>
            </View>
            <TouchableOpacity onPress={() => setNoFoodAlert(null)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <MaterialIcons name="close" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </View>
          <View style={styles.noFoodActions}>
            <TouchableOpacity style={styles.noFoodActionBtn} onPress={handleCapture}>
              <MaterialIcons name="camera-alt" size={15} color="#005C55" />
              <Text style={styles.noFoodActionText}>Retake Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.noFoodActionBtn} onPress={handleLaunchGallery}>
              <MaterialIcons name="photo-library" size={15} color="#005C55" />
              <Text style={styles.noFoodActionText}>Choose Gallery</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.noFoodActionBtn} onPress={() => setShowGuideModal(true)}>
              <MaterialIcons name="menu-book" size={15} color="#005C55" />
              <Text style={styles.noFoodActionText}>Scan Guide</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Scanning Target Finder (Shown when active and no photo taken yet) */}
      {!showVerification && isScanning && (
        <View style={styles.viewfinderCenter}>
          <View style={styles.targetFrame}>
            <View style={[styles.corner, styles.topLeft]} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />

            <Animated.View style={[styles.laserScanLine, { transform: [{ translateY }] }]} />

            <View style={styles.floatingDetectionCapsule}>
              <MaterialIcons name="center-focus-strong" size={16} color="#34D399" />
              <Text style={styles.detectionText}>Align meal inside frame & tap capture</Text>
            </View>
          </View>
        </View>
      )}

      {/* Bottom Shutter & Controls (Shown in live camera mode) */}
      {!showVerification && (
        <View style={styles.bottomControls}>
          <TouchableOpacity
            style={styles.secondaryActionBtn}
            onPress={handleLaunchGallery}
            activeOpacity={0.8}
          >
            <View style={styles.actionIconCircle}>
              <MaterialIcons name="photo-library" size={24} color="#ffffff" />
            </View>
            <Text style={styles.actionBtnLabel}>Gallery</Text>
          </TouchableOpacity>

          {/* Primary Viewfinder Shutter Button */}
          <TouchableOpacity
            style={styles.shutterOuterRing}
            onPress={handleCapture}
            activeOpacity={0.85}
          >
            <View style={styles.shutterInnerButton}>
              <MaterialIcons name="photo-camera" size={32} color={colors.primary} />
            </View>
          </TouchableOpacity>

          {/* Dedicated Direct Phone Camera Launcher */}
          <TouchableOpacity
            style={styles.secondaryActionBtn}
            onPress={handleLaunchDirectCamera}
            activeOpacity={0.8}
          >
            <View style={styles.actionIconCircle}>
              <MaterialIcons name="camera" size={24} color="#ffffff" />
            </View>
            <Text style={styles.actionBtnLabel}>Phone Cam</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Full AI Clinical Detection & Verification Card (Shown after scanning or manual tap) */}
      {showVerification && (
        <View
          style={[
            styles.verificationSheet,
            keyboardHeight > 0
              ? {
                  bottom: Platform.OS === 'android' ? keyboardHeight : 0,
                  paddingBottom: Platform.OS === 'ios' ? keyboardHeight : 16,
                  maxHeight: Math.max(280, height - keyboardHeight - 60),
                }
              : null,
          ]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetScroll}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.sheetHeader}>
              <View style={{ flex: 1 }}>
                <View style={styles.aiBadgeRow}>
                  <View style={styles.aiDetectedBadge}>
                    <MaterialIcons name="auto-awesome" size={13} color="#059669" />
                    <Text style={styles.aiDetectedBadgeText}>
                      AI Detection {aiConfidence ? `(${aiConfidence})` : ''}
                    </Text>
                  </View>
                  {azureBlobUrl ? (
                    <View style={styles.azureCloudBadge}>
                      <MaterialIcons name="cloud-done" size={13} color="#0284C7" />
                      <Text style={styles.azureCloudBadgeText}>Azure Cloud Saved</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.sheetTitle}>Detected Nutrition Profile</Text>
                <Text style={styles.sheetSubtitle}>Review AI calculation or adjust portions below</Text>
              </View>
              <TouchableOpacity onPress={() => setShowVerification(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <MaterialIcons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Dish Title Field */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Identified Dish Name</Text>
              <View style={styles.titleInputContainer}>
                <TextInput
                  style={styles.titleInput}
                  value={customTitle}
                  onChangeText={setCustomTitle}
                  placeholder="e.g. 2 Rotis with Dal & Sabzi"
                  placeholderTextColor={colors.textMuted}
                />
                <MaterialIcons name="edit" size={18} color={colors.textMuted} style={styles.titleInputIcon} />
              </View>
              {servingSizeNote ? (
                <Text style={styles.servingHint}>Estimated Serving: {servingSizeNote}</Text>
              ) : null}
            </View>

            {/* Live Recalculated Hero Calorie & Macro Card */}
            <View style={styles.heroNutritionCard}>
              <View style={styles.heroCalorieBlock}>
                <Text style={styles.heroCalorieNumber}>
                  {Math.round(baseMacros.calories * portionMultiplier)}
                </Text>
                <Text style={styles.heroCalorieLabel}>KCAL ESTIMATE</Text>
              </View>

              <View style={styles.macroPillsDivider} />

              <View style={styles.macroPillsGrid}>
                <View style={styles.macroMiniPill}>
                  <Text style={[styles.macroMiniValue, { color: '#059669' }]}>
                    {Math.round(baseMacros.protein * portionMultiplier)}g
                  </Text>
                  <Text style={styles.macroMiniLabel}>PROTEIN</Text>
                </View>
                <View style={styles.macroMiniPill}>
                  <Text style={[styles.macroMiniValue, { color: '#0284C7' }]}>
                    {Math.round(baseMacros.carbs * portionMultiplier)}g
                  </Text>
                  <Text style={styles.macroMiniLabel}>CARBS</Text>
                </View>
                <View style={styles.macroMiniPill}>
                  <Text style={[styles.macroMiniValue, { color: '#D97706' }]}>
                    {Math.round(baseMacros.fat * portionMultiplier)}g
                  </Text>
                  <Text style={styles.macroMiniLabel}>FAT</Text>
                </View>
                <View style={styles.macroMiniPill}>
                  <Text style={[styles.macroMiniValue, { color: '#7C3AED' }]}>
                    {Math.round(baseMacros.fiber * portionMultiplier)}g
                  </Text>
                  <Text style={styles.macroMiniLabel}>FIBER</Text>
                </View>
              </View>
            </View>

            {/* Clinical Highlights Note */}
            {aiNotes ? (
              <View style={styles.clinicalNotesBox}>
                <MaterialIcons name="insights" size={18} color="#059669" />
                <Text style={styles.clinicalNotesText}>{aiNotes}</Text>
              </View>
            ) : null}

            {/* Portion Adjuster */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Portion Size Multiplier</Text>
              <View style={styles.portionRow}>
                {[
                  { label: '0.5x Light', val: 0.5 },
                  { label: '1.0x Regular', val: 1.0 },
                  { label: '1.5x Hearty', val: 1.5 },
                  { label: '2.0x Double', val: 2.0 },
                ].map((p) => (
                  <TouchableOpacity
                    key={p.val}
                    style={[
                      styles.portionBtn,
                      portionMultiplier === p.val && styles.portionBtnActive,
                    ]}
                    onPress={() => setPortionMultiplier(p.val)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.portionBtnText,
                        portionMultiplier === p.val && styles.portionBtnTextActive,
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Meal Time Picker */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Meal Category</Text>
              <View style={styles.mealTypeRow}>
                {['Breakfast', 'Lunch', 'Dinner', 'Snack'].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.mealTypeChip,
                      selectedMealType === type && styles.mealTypeChipActive,
                    ]}
                    onPress={() => setSelectedMealType(type)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.mealTypeChipText,
                        selectedMealType === type && styles.mealTypeChipTextActive,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Quick Common Indian Dishes (Quick correction options) */}
            <Text style={styles.fieldLabel}>Quick Common Dishes</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetScroll}>
              {PRESET_MEALS.map((preset, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.presetChip,
                    customTitle === preset.title && styles.presetChipActive,
                  ]}
                  onPress={() => handleSelectPreset(preset)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      customTitle === preset.title && styles.presetChipTextActive,
                    ]}
                  >
                    {preset.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Confirm & Log Button */}
            <TouchableOpacity
              style={styles.confirmLogBtn}
              onPress={handleConfirmLog}
              activeOpacity={0.85}
            >
              <MaterialIcons name="check-circle" size={22} color="#FFFFFF" />
              <Text style={styles.confirmLogText}>Confirm & Log to Food Diary</Text>
            </TouchableOpacity>

            {/* Retake Button */}
            <TouchableOpacity
              style={styles.retakeBtn}
              onPress={handleResetCamera}
              activeOpacity={0.8}
            >
              <MaterialIcons name="refresh" size={20} color={colors.textMuted} />
              <Text style={styles.retakeBtnText}>Scan Another Dish / Retake</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}

      {/* Date Prompt Modal (Healthify-style) */}
      {datePrompt && (
        <Modal visible transparent animationType="fade">
          <View style={styles.promptOverlay}>
            <View style={styles.promptCard}>
              <View style={styles.promptIconCircle}>
                <MaterialIcons name="event" size={26} color={colors.primary} />
              </View>
              <Text style={styles.promptTitle}>Past Meal Photo Detected</Text>
              <Text style={styles.promptMessage}>
                This meal photo was taken on{' '}
                <Text style={{ fontWeight: '700', color: colors.textMain }}>
                  {datePrompt.formattedDate}
                </Text>
                . Would you like to log this meal for that date or for today?
              </Text>

              <TouchableOpacity
                style={styles.promptPrimaryBtn}
                onPress={() => datePrompt.onConfirm(true)}
                activeOpacity={0.85}
              >
                <MaterialIcons name="history" size={18} color="#FFFFFF" />
                <Text style={styles.promptPrimaryBtnText}>Log for {datePrompt.formattedDate}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.promptSecondaryBtn}
                onPress={() => datePrompt.onConfirm(false)}
                activeOpacity={0.85}
              >
                <MaterialIcons name="today" size={18} color={colors.primary} />
                <Text style={styles.promptSecondaryBtnText}>
                  Log for Today ({datePrompt.todayFormatted})
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Full-Screen Camera Guidance Cards for First-Time Users */}
      {showGuideModal && (
        <Modal visible transparent={false} animationType="slide">
          <View style={styles.fullScreenGuideContainer}>
            <StatusBar barStyle="light-content" backgroundColor="#005C55" />
            <View style={styles.guideTopBar}>
              <View style={styles.guideBadge}>
                <MaterialIcons name="verified" size={15} color="#34D399" />
                <Text style={styles.guideBadgeText}>FIRST-TIME SCAN GUIDE</Text>
              </View>
              <TouchableOpacity onPress={handleDismissGuide} style={styles.guideCloseCircle}>
                <MaterialIcons name="close" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.guideScroll} contentContainerStyle={styles.guideScrollContent} showsVerticalScrollIndicator={false}>
              <Text style={styles.fullGuideTitle}>How to Snap Your Meal for 99% AI Accuracy</Text>
              <Text style={styles.fullGuideSubtitle}>
                Follow these 3 clinical guidelines to accurately calculate calories, protein, and macros from Indian dishes.
              </Text>

              {/* Step Card 1 */}
              <View style={styles.fullGuideCard}>
                <View style={[styles.cardIconBox, { backgroundColor: '#E0F2FE' }]}>
                  <MaterialIcons name="crop-free" size={28} color="#0284C7" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardStepTag}>GUIDELINE 1</Text>
                  <Text style={styles.cardHeader}>Top-Down 45° Angle</Text>
                  <Text style={styles.cardDescription}>
                    Hold your phone steady at a 45° tilt. This captures the food's height, depth, and volume for precise weight estimation.
                  </Text>
                </View>
              </View>

              {/* Step Card 2 */}
              <View style={styles.fullGuideCard}>
                <View style={[styles.cardIconBox, { backgroundColor: '#FEF3C7' }]}>
                  <MaterialIcons name="light-mode" size={28} color="#D97706" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardStepTag}>GUIDELINE 2</Text>
                  <Text style={styles.cardHeader}>Good Natural Lighting</Text>
                  <Text style={styles.cardDescription}>
                    Ensure daylight or overhead light is illuminating the food. Avoid heavy shadows or glare on stainless steel thalis.
                  </Text>
                </View>
              </View>

              {/* Step Card 3 */}
              <View style={styles.fullGuideCard}>
                <View style={[styles.cardIconBox, { backgroundColor: '#DCFCE7' }]}>
                  <MaterialIcons name="restaurant" size={28} color="#10B981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cardStepTag}>GUIDELINE 3</Text>
                  <Text style={styles.cardHeader}>Single Plate Framing</Text>
                  <Text style={styles.cardDescription}>
                    Frame the entire plate or thali in the center box. Make sure bowls, dals, and rotis are not covered by napkins or foil.
                  </Text>
                </View>
              </View>
            </ScrollView>

            <View style={styles.guideBottomBar}>
              <TouchableOpacity
                style={styles.guidePrimaryActionBtn}
                onPress={handleDismissGuide}
                activeOpacity={0.85}
              >
                <MaterialIcons name="photo-camera" size={20} color="#FFFFFF" />
                <Text style={styles.guidePrimaryActionText}>Got It, Start Camera</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
    position: 'relative',
  },
  cameraVideo: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    zIndex: 1,
  },
  cameraBackground: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    zIndex: 1,
  },
  nativeCameraFallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0F172A',
    zIndex: 1,
    paddingHorizontal: 28,
    gap: 12,
  },
  fallbackTitle: {
    ...typography.headlineSm,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 22,
    textAlign: 'center',
  },
  fallbackSubtitle: {
    ...typography.bodySm,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 290,
  },
  cameraHaloCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(52, 211, 153, 0.15)',
    borderWidth: 2,
    borderColor: '#34D399',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  openCameraPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#059669',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 24,
    marginTop: 10,
    elevation: 4,
  },
  openCameraPillText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  galleryFallbackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    padding: 8,
  },
  galleryFallbackText: {
    color: '#34D399',
    fontSize: 14,
    fontWeight: '600',
  },
  circularLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 25,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  radarGlassBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 15, 30, 0.88)',
  },
  hudContainer: {
    width: 220,
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: 28,
  },
  radarWave: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(52, 211, 153, 0.22)',
    borderWidth: 1.5,
    borderColor: 'rgba(52, 211, 153, 0.6)',
  },
  rotatingRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 2,
    borderColor: 'rgba(52, 211, 153, 0.4)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringTickTop: {
    position: 'absolute',
    top: -4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34D399',
    shadowColor: '#34D399',
    shadowRadius: 6,
    shadowOpacity: 0.9,
  },
  ringTickRight: {
    position: 'absolute',
    right: -4,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#059669',
  },
  ringTickBottom: {
    position: 'absolute',
    bottom: -4,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#059669',
  },
  ringTickLeft: {
    position: 'absolute',
    left: -4,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#059669',
  },
  orbitRing: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  centerPulseOrb: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderWidth: 2.5,
    borderColor: '#34D399',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#34D399',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 14,
  },
  loadingInfoContainer: {
    alignItems: 'center',
    maxWidth: 320,
    gap: 8,
  },
  speedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  speedBadgeText: {
    color: '#FBBF24',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  loadingStageTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 6,
    minHeight: 48,
    lineHeight: 24,
  },
  loadingStageSubtitle: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  cloudSyncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    marginTop: 6,
  },
  cloudSyncText: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '600',
  },
  darkVignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    zIndex: 2,
    pointerEvents: 'none',
  },
  topBar: {
    position: 'absolute',
    top: (StatusBar.currentHeight || 24) + 12,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  iconCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lensBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  lensBadgeText: {
    ...typography.labelCaps,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  viewfinderCenter: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
    pointerEvents: 'none',
  },
  targetFrame: {
    width: width * 0.78,
    height: width * 0.78,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: '#34D399',
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 16,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 16,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 16,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 16,
  },
  laserScanLine: {
    position: 'absolute',
    left: 8,
    right: 8,
    height: 3,
    backgroundColor: '#34D399',
    borderRadius: 2,
    shadowColor: '#34D399',
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 8,
  },
  floatingDetectionCapsule: {
    position: 'absolute',
    bottom: -46,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 8,
  },
  detectionText: {
    ...typography.labelCaps,
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bottomControls: {
    position: 'absolute',
    bottom: Platform.OS === 'android' ? 36 : 28,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 24,
    zIndex: 10,
  },
  secondaryActionBtn: {
    alignItems: 'center',
    gap: 4,
    minWidth: 60,
  },
  actionBtnLabel: {
    ...typography.labelCaps,
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  shutterOuterRing: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 4,
    borderColor: '#34D399',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(52, 211, 153, 0.25)',
  },
  shutterInnerButton: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verificationSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: Platform.OS === 'android' ? 36 : 24,
    maxHeight: height * 0.85,
    zIndex: 25,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  sheetScroll: {
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  aiBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  aiDetectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  aiDetectedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  azureCloudBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  azureCloudBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
  sheetTitle: {
    ...typography.headlineSm,
    fontSize: 20,
    fontWeight: '800',
    color: colors.textMain,
  },
  sheetSubtitle: {
    ...typography.bodySm,
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    ...typography.labelCaps,
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 6,
  },
  titleInputContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  titleInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingRight: 40,
    height: 48,
    fontSize: 15,
    color: colors.textMain,
    fontWeight: '700',
  },
  titleInputIcon: {
    position: 'absolute',
    right: 14,
  },
  servingHint: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
    fontStyle: 'italic',
  },
  heroNutritionCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroCalorieBlock: {
    alignItems: 'center',
    paddingRight: 16,
    minWidth: 90,
  },
  heroCalorieNumber: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.primary,
  },
  heroCalorieLabel: {
    ...typography.labelCaps,
    fontSize: 9,
    color: colors.textMuted,
    fontWeight: '800',
    marginTop: 2,
  },
  macroPillsDivider: {
    width: 1,
    height: 50,
    backgroundColor: '#E2E8F0',
    marginRight: 14,
  },
  macroPillsGrid: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  macroMiniPill: {
    alignItems: 'center',
  },
  macroMiniValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  macroMiniLabel: {
    ...typography.labelCaps,
    fontSize: 9,
    color: colors.textMuted,
    marginTop: 2,
  },
  clinicalNotesBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCFCE7',
    marginBottom: 14,
  },
  clinicalNotesText: {
    flex: 1,
    fontSize: 12,
    color: '#166534',
    lineHeight: 18,
    fontWeight: '500',
  },
  portionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  portionBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  portionBtnActive: {
    backgroundColor: colors.primary,
  },
  portionBtnText: {
    fontSize: 11,
    color: colors.textMain,
    fontWeight: '700',
  },
  portionBtnTextActive: {
    color: '#FFFFFF',
  },
  mealTypeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  mealTypeChip: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  mealTypeChipActive: {
    backgroundColor: colors.mintLight,
  },
  mealTypeChipText: {
    fontSize: 12,
    color: colors.textMain,
    fontWeight: '600',
  },
  mealTypeChipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  presetScroll: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  presetChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginRight: 8,
  },
  presetChipActive: {
    backgroundColor: colors.primary,
  },
  presetChipText: {
    fontSize: 12,
    color: colors.textMain,
    fontWeight: '600',
  },
  presetChipTextActive: {
    color: '#FFFFFF',
  },
  confirmLogBtn: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    elevation: 3,
  },
  confirmLogText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  retakeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 6,
  },
  retakeBtnText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
  topRightBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  guideIconBtn: {
    backgroundColor: 'rgba(251, 191, 36, 0.2)',
  },
  noFoodAlertCard: {
    position: 'absolute',
    top: 110,
    left: 20,
    right: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    zIndex: 99,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  noFoodHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  noFoodIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  noFoodTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#DC2626',
    fontFamily: typography?.bodySm?.fontFamily || 'System',
  },
  noFoodMessage: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },
  noFoodActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  noFoodActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E0F2F1',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 10,
    gap: 4,
  },
  noFoodActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  promptOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  promptCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  promptIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#E0F2F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  promptTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textMain,
    textAlign: 'center',
    fontFamily: typography?.titleSm?.fontFamily || 'System',
  },
  promptMessage: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 18,
  },
  promptPrimaryBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 10,
  },
  promptPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  promptSecondaryBtn: {
    width: '100%',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  promptSecondaryBtnText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  guideCard: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 22,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 18,
    elevation: 12,
  },
  guideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  guideTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textMain,
    fontFamily: typography?.titleSm?.fontFamily || 'System',
  },
  guideSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  guideCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  guideList: {
    marginBottom: 16,
  },
  guideItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 14,
  },
  guideIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  guideItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
  },
  guideItemDesc: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
    lineHeight: 16,
  },
  guideDoneBtn: {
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
  guideDoneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  fullScreenGuideContainer: {
    flex: 1,
    backgroundColor: '#005C55',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44,
  },
  guideTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  guideBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  guideBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  guideCloseCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  guideScroll: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  guideScrollContent: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 36,
  },
  fullGuideTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textMain,
    marginBottom: 8,
    fontFamily: typography?.titleSm?.fontFamily || 'System',
  },
  fullGuideSubtitle: {
    fontSize: 14,
    color: colors.textMuted,
    lineHeight: 20,
    marginBottom: 24,
  },
  fullGuideCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    gap: 14,
    alignItems: 'flex-start',
  },
  cardIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardStepTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#005C55',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  cardHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 6,
  },
  cardDescription: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 19,
  },
  guideBottomBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  guidePrimaryActionBtn: {
    backgroundColor: '#005C55',
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#005C55',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  guidePrimaryActionText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
