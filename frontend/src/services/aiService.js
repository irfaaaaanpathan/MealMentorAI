import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Azure Cloud Production Backend Instance
export const AZURE_BACKEND_URL = 'https://mealmentor-api-21.azurewebsites.net';

// Resolve backend URL: uses Azure Cloud production backend by default so APK builds never hit localhost errors
const getApiBase = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname === 'localhost') {
    return 'http://localhost:5001';
  }
  return AZURE_BACKEND_URL;
};

const API_BASE = getApiBase();
const GEMINI_DIRECT_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || '';
const DEFAULT_TIMEOUT = 30000; // 30 seconds

/**
 * Make a fetch request with timeout
 */
async function fetchWithTimeout(url, options, timeout = DEFAULT_TIMEOUT) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection and try again.');
    }
    throw error;
  }
}

/**
 * Direct Gemini Cloud Fallback for Chat (ensures 100% uptime even outside local Wi-Fi)
 */
async function directGeminiChatFallback(message, userContext, formattedMeals) {
  if (!GEMINI_DIRECT_KEY) return null;
  try {
    const prompt = `You are Dr. Aisha, an expert clinical dietitian specializing in Indian nutrition and metabolic health.
${userContext ? `Patient: ${userContext.name || 'User'}, ${userContext.age || ''}y, ${userContext.gender || ''}, Goal: ${userContext.goalTitle || 'Wellness'}, Conditions: ${JSON.stringify(userContext.medicalConditions || [])}` : ''}
${formattedMeals.length > 0 ? `Today's logged meals: ${JSON.stringify(formattedMeals)}` : ''}

User message: ${message}

Provide actionable, warm, clinical Indian nutrition advice without emojis. Keep it under 250 words.`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_DIRECT_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const json = await res.json();
    if (json.candidates?.[0]?.content?.parts?.[0]?.text) {
      return { success: true, text: json.candidates[0].content.parts[0].text };
    }
  } catch (e) {
    console.warn('Direct Gemini chat fallback error:', e);
  }
  return null;
}

/**
 * Direct Gemini Cloud Fallback for Food Vision (ensures food scanning works on cellular data)
 */
async function directGeminiVisionFallback(base64Image, userContext) {
  if (!GEMINI_DIRECT_KEY) return null;
  try {
    const cleanBase64 = base64Image.replace(/^data:image\/[a-z]+;base64,/, '');
    const prompt = `You are an expert AI clinical nutritionist. Analyze this Indian or international meal photo.
Return ONLY a valid JSON object (no markdown fences, no formatting) with this exact schema:
{
  "isFood": true,
  "dishName": "Name of dish",
  "servingSize": "Estimated portion (e.g. 1 cup, 2 rotis)",
  "confidence": "high|medium|low",
  "calories": 320,
  "protein": 14,
  "carbs": 45,
  "fat": 10,
  "fiber": 6,
  "glycemicImpact": "Low|Medium|High",
  "notes": "Specific health advice for this dish",
  "ingredients": ["ingredient 1", "ingredient 2"]
}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_DIRECT_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: 'image/jpeg',
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
        }),
      }
    );

    const json = await res.json();
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (rawText) {
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
      const isFood = parsed.isFood !== false && parsed.dishName !== 'No Food Detected';
      return {
        success: true,
        data: {
          ...parsed,
          isFood,
          dishName: parsed.dishName || parsed.foodName || (isFood ? 'Detected Meal' : 'No Food Detected'),
          servingSize: parsed.servingSize || parsed.portionSize || '1 standard serving',
          notes: parsed.notes || parsed.clinicalAdvice || '',
          confidence: parsed.confidence || 'medium',
        },
      };
    }
  } catch (e) {
    console.warn('Direct Gemini vision fallback error:', e);
  }
  return null;
}

/**
 * Send a message to the AI Dietitian
 */
export async function sendChatMessage(message, userContext = null, conversationHistory = [], meals = []) {
  const formattedMeals = Array.isArray(meals)
    ? meals.slice(0, 15).map((m) => ({
      title: m.title || m.name || 'Meal',
      mealType: m.mealType || 'Meal',
      time: m.time || 'Today',
      calories: Number(m.calories) || 0,
      protein: Number(m.protein) || 0,
      carbs: Number(m.carbs) || 0,
      fat: Number(m.fat) || 0,
    }))
    : [];

  try {
    const response = await fetchWithTimeout(`${API_BASE}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        userContext: userContext
          ? {
            name: userContext.fullName || userContext.name,
            age: userContext.age,
            gender: userContext.gender,
            heightCm: userContext.heightCm,
            weightKg: userContext.weightKg,
            bmi: userContext.bmi,
            bmiCategory: userContext.bmiCategory,
            goalTitle: userContext.goalTitle,
            dietLabel: userContext.dietLabel,
            regionalCuisine: userContext.regionalCuisine,
            medicalConditions: userContext.medicalConditions,
            dailyCalorieTarget: userContext.dailyCalorieTarget,
            macroGrams: userContext.macroGrams,
            labReport: userContext.labReport || userContext.clinicalBiomarkers || userContext.bloodReport || null,
            hba1c: userContext.hba1c || userContext.labReport?.hba1c || null,
            fastingSugar: userContext.fastingSugar || userContext.labReport?.fastingGlucose || null,
            lipidPanel: userContext.lipidPanel || userContext.labReport?.lipidPanel || null,
          }
          : null,
        recentMeals: formattedMeals,
        conversationHistory: conversationHistory
          .filter((m) => m.sender === 'user' || m.sender === 'ai')
          .slice(-10)
          .map((m) => ({ sender: m.sender, text: m.text })),
      }),
    });

    const data = await response.json();
    if (response.ok && data.success) {
      return { success: true, text: data.response };
    }
  } catch (error) {
    console.warn('Backend server unreachable, triggering direct Gemini fallback:', error.message);
  }

  // Seamless Cloud Fallback
  const fallback = await directGeminiChatFallback(message, userContext, formattedMeals);
  if (fallback) {
    return fallback;
  }

  return {
    success: false,
    error: 'Could not connect to AI service. Please verify your internet connection.',
  };
}

/**
 * Analyze a food photo using Gemini Vision
 */
export async function analyzeFoodPhoto(base64Image, userContext = null) {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE}/api/ai/analyze-food`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: base64Image,
          userContext: userContext
            ? {
              dietLabel: userContext.dietLabel,
              regionalCuisine: userContext.regionalCuisine,
            }
            : null,
        }),
      },
      45000
    );

    const data = await response.json();
    if (response.ok && data.success) {
      return { success: true, data: data.data };
    }
  } catch (error) {
    console.warn('Backend vision unreachable, triggering direct Gemini Vision fallback:', error.message);
  }

  // Seamless Direct Gemini Vision Fallback
  const fallback = await directGeminiVisionFallback(base64Image, userContext);
  if (fallback) {
    return fallback;
  }

  return {
    success: false,
    error: 'Could not analyze food image. Please check your internet connection.',
  };
}

/**
 * Analyze a lab report
 */
export async function analyzeLabReportText(reportText, userContext = null) {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE}/api/ai/analyze-lab`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportText, userContext }),
      },
      45000
    );

    const data = await response.json();
    if (response.ok && data.success) {
      return { success: true, data: data.data };
    }
    return {
      success: false,
      error: data.error || `Analysis failed (${response.status})`,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Could not analyze lab report. Please try again.',
    };
  }
}

/**
 * Upload a health report PDF or image to Azure Blob Storage & queue clinical analysis
 */
export async function uploadHealthReportFile(file) {
  try {
    const formData = new FormData();
    const fileName = file.name || 'medical_lab_report.pdf';
    const isPdf = fileName.toLowerCase().endsWith('.pdf');
    const mimeType = file.mimeType || (isPdf ? 'application/pdf' : 'application/octet-stream');

    if (file.file && typeof file.file === 'object' && (typeof file.file.slice === 'function' || file.file instanceof Blob)) {
      formData.append('report', file.file, fileName);
    } else if (typeof window !== 'undefined' && file.uri && (file.uri.startsWith('blob:') || file.uri.startsWith('data:'))) {
      const res = await fetch(file.uri);
      const blob = await res.blob();
      const webFile = new File([blob], fileName, { type: mimeType });
      formData.append('report', webFile, fileName);
    } else {
      formData.append('report', {
        uri: file.uri,
        name: fileName,
        type: mimeType,
      });
    }

    formData.append('reportName', fileName);

    const response = await fetchWithTimeout(
      `${API_BASE}/api/reports/upload`,
      {
        method: 'POST',
        body: formData,
      },
      60000
    );

    const data = await response.json();
    if (response.ok && data.success) {
      return { success: true, report: data.report };
    }

    return {
      success: false,
      error: data.error || `Upload failed (${response.status})`,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Could not upload report to Azure. Please check your connection.',
    };
  }
}
