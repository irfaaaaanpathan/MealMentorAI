import AsyncStorage from '@react-native-async-storage/async-storage';
import { AZURE_BACKEND_URL } from './aiService';

const AZURE_BASE = AZURE_BACKEND_URL || 'https://mealmentor-api-21.azurewebsites.net';
const REQUEST_TIMEOUT = 15000;

/**
 * Fetch wrapper with timeout
 */
async function azureFetch(endpoint, options = {}, timeout = REQUEST_TIMEOUT) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(`${AZURE_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

/**
 * Save Meal to Azure Cloud (PostgreSQL & Azure Blob Storage)
 * With permanent local fallback in AsyncStorage
 */
export async function logMealToAzure(meal, token = null) {
  const localId = meal.id || `meal_${Date.now()}`;
  const mealPayload = {
    id: localId,
    title: meal.title || 'Indian Meal',
    mealType: meal.mealType || 'Lunch',
    time: meal.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    date: meal.date || new Date().toISOString().split('T')[0],
    calories: Number(meal.calories) || 0,
    protein: Number(meal.protein) || 0,
    carbs: Number(meal.carbs) || 0,
    fat: Number(meal.fat) || 0,
    imageUri: meal.imageUri || null,
    azureSynced: false,
  };

  // 1. Immediately cache locally in AsyncStorage so user never experiences loss or delay
  try {
    const stored = await AsyncStorage.getItem('mealmentor_global_meals');
    const list = stored ? JSON.parse(stored) : [];
    const updated = [mealPayload, ...list.filter((m) => m.id !== localId)].slice(0, 50);
    await AsyncStorage.setItem('mealmentor_global_meals', JSON.stringify(updated));
  } catch (err) {
    console.warn('Local meal cache error:', err);
  }

  // 2. Upload to Azure Cloud Database & Blob Storage
  try {
    const headers = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const azureBody = {
      mealType: mealPayload.mealType,
      name: mealPayload.title,
      imageUrl: mealPayload.imageUri,
      servingSize: '1 serving',
      notes: `Logged on ${mealPayload.date} at ${mealPayload.time}`,
      items: [
        {
          foodName: mealPayload.title,
          calories: mealPayload.calories,
          protein: mealPayload.protein,
          carbs: mealPayload.carbs,
          fat: mealPayload.fat,
          fiber: Number(meal.fiber) || 0,
        },
      ],
    };

    const res = await azureFetch('/api/meals', {
      method: 'POST',
      headers,
      body: JSON.stringify(azureBody),
    });

    if (res.ok) {
      const data = await res.json();
      mealPayload.azureSynced = true;
      mealPayload.azureId = data.meal?.id || null;
      return { success: true, meal: mealPayload, azureSynced: true };
    }
  } catch (error) {
    console.warn('Azure Cloud meal sync notice (safely cached locally):', error.message);
  }

  return { success: true, meal: mealPayload, azureSynced: false };
}

/**
 * Fetch Meals from Azure Cloud for a specific date
 */
export async function getMealsFromAzure(date = null, token = null) {
  const queryDate = date || new Date().toISOString().split('T')[0];

  try {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await azureFetch(`/api/meals?date=${queryDate}`, {
      method: 'GET',
      headers,
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.meals)) {
        return {
          success: true,
          totals: data.totals,
          meals: data.meals.map((m) => ({
            id: String(m.id),
            title: m.name,
            mealType: m.mealType,
            calories: m.totals?.calories || (m.items?.[0]?.calories) || 0,
            protein: m.totals?.protein || (m.items?.[0]?.protein) || 0,
            carbs: m.totals?.carbs || (m.items?.[0]?.carbs) || 0,
            fat: m.totals?.fat || (m.items?.[0]?.fat) || 0,
            imageUri: m.imageUrl,
            date: m.date || queryDate,
            time: m.time || '12:00 PM',
            azureSynced: true,
          })),
        };
      }
    }
  } catch (err) {
    console.warn('Azure fetch meals error (using local cache):', err.message);
  }

  // Fallback to local storage
  try {
    const stored = await AsyncStorage.getItem('mealmentor_global_meals');
    if (stored) {
      const parsed = JSON.parse(stored);
      return { success: true, meals: parsed, fromCache: true };
    }
  } catch (e) {}

  return { success: false, meals: [] };
}

/**
 * Delete a meal from Azure Cloud & local cache
 */
export async function deleteMealFromAzure(mealId, token = null) {
  // 1. Remove from local storage
  try {
    const stored = await AsyncStorage.getItem('mealmentor_global_meals');
    if (stored) {
      const list = JSON.parse(stored);
      const filtered = list.filter((m) => m.id !== mealId && m.azureId !== mealId);
      await AsyncStorage.setItem('mealmentor_global_meals', JSON.stringify(filtered));
    }
  } catch (e) {}

  // 2. Delete from Azure Cloud
  try {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    await azureFetch(`/api/meals/${mealId}`, {
      method: 'DELETE',
      headers,
    });
    return { success: true };
  } catch (err) {
    console.warn('Azure delete meal notice:', err.message);
    return { success: true, localOnly: true };
  }
}

/**
 * Save Water glasses to Azure Cloud & local cache
 */
export async function saveWaterToAzure(glasses, token = null) {
  try {
    await AsyncStorage.setItem('mealmentor_water_glasses', String(glasses));
  } catch (e) {}

  try {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    await azureFetch('/api/water', {
      method: 'POST',
      headers,
      body: JSON.stringify({ glasses }),
    });
    return { success: true };
  } catch (err) {
    console.warn('Azure water save notice:', err.message);
    return { success: true, localOnly: true };
  }
}

/**
 * Save Profile and clinical targets to Azure Cloud
 */
export async function saveProfileToAzure(profileData, token = null) {
  try {
    await AsyncStorage.setItem('mealmentor_user_profile', JSON.stringify(profileData));
  } catch (e) {}

  try {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    await azureFetch('/api/user/profile', {
      method: 'PUT',
      headers,
      body: JSON.stringify(profileData),
    });
    return { success: true };
  } catch (err) {
    console.warn('Azure profile save notice:', err.message);
    return { success: true, localOnly: true };
  }
}

