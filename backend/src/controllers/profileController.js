import * as UserModel from '../models/userModel.js';

/**
 * GET /api/user/profile
 */
export async function getProfile(req, res) {
  try {
    const user = await UserModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      profile: formatProfile(user),
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
}

/**
 * PUT /api/user/profile
 */
export async function updateProfile(req, res) {
  try {
    const body = { ...req.body };
    const data = {};

    if (body.fullName) data.fullName = body.fullName;
    if (body.phone !== undefined) data.phone = body.phone;
    if (body.age !== undefined) data.age = parseInt(body.age, 10) || undefined;
    if (body.gender) data.gender = body.gender;
    if (body.heightCm !== undefined) data.heightCm = Number(body.heightCm) || undefined;
    if (body.weightKg !== undefined) data.weightKg = Number(body.weightKg) || undefined;
    if (body.targetWeightKg !== undefined) data.targetWeightKg = Number(body.targetWeightKg) || undefined;
    if (Array.isArray(body.medicalConditions)) data.medicalConditions = body.medicalConditions;
    if (Array.isArray(body.allergies)) data.allergies = body.allergies;

    const activityMap = {
      light: 'lightly_active',
      moderate: 'moderately_active',
      sedentary: 'sedentary',
      very_active: 'very_active',
      lightly_active: 'lightly_active',
      moderately_active: 'moderately_active',
    };
    if (body.activityLevel && activityMap[body.activityLevel]) {
      data.activityLevel = activityMap[body.activityLevel];
    }

    if (body.primaryGoal || body.healthGoal) {
      data.healthGoal = body.primaryGoal || body.healthGoal;
    }

    if (body.hasCompletedOnboarding !== undefined || body.onboardingCompleted !== undefined) {
      data.onboardingCompleted = Boolean(body.hasCompletedOnboarding ?? body.onboardingCompleted);
    }

    // Calculate BMI if height and weight are provided
    if (data.heightCm && data.weightKg) {
      const heightM = data.heightCm / 100;
      data.bmi = parseFloat((data.weightKg / (heightM * heightM)).toFixed(1));

      if (data.bmi < 18.5) data.bmiCategory = 'underweight';
      else if (data.bmi < 25) data.bmiCategory = 'normal';
      else if (data.bmi < 30) data.bmiCategory = 'overweight';
      else data.bmiCategory = 'obese';
    }

    if (body.dailyCalorieTarget !== undefined) {
      data.dailyCalorieTarget = Math.round(Number(body.dailyCalorieTarget)) || 2000;
    }
    const pTarget = body.dailyProteinTarget ?? body.macroGrams?.protein ?? body.proteinTargetG;
    const cTarget = body.dailyCarbsTarget ?? body.macroGrams?.carbs ?? body.carbsTargetG;
    const fTarget = body.dailyFatTarget ?? body.macroGrams?.fats ?? body.fatTargetG;
    if (pTarget !== undefined) data.proteinTargetG = Number(pTarget) || 0;
    if (cTarget !== undefined) data.carbsTargetG = Number(cTarget) || 0;
    if (fTarget !== undefined) data.fatTargetG = Number(fTarget) || 0;

    // Auto-calculate targets only when no explicit targets were passed
    if (
      data.dailyCalorieTarget === undefined &&
      data.weightKg &&
      data.heightCm &&
      data.age &&
      data.gender &&
      data.activityLevel
    ) {
      const targets = calculateNutritionTargets(data);
      data.dailyCalorieTarget = targets.calories;
      data.proteinTargetG = targets.protein;
      data.carbsTargetG = targets.carbs;
      data.fatTargetG = targets.fat;
    }

    // Store rich frontend profile fields in profile_json
    data.profileJson = {
      ...body,
      ...(data.bmi ? { bmi: data.bmi } : {}),
      ...(data.onboardingCompleted !== undefined
        ? { hasCompletedOnboarding: data.onboardingCompleted }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    const updatedUser = await UserModel.updateProfile(req.user.id, data);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      profile: formatProfile(updatedUser),
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
}

function calculateNutritionTargets({ weightKg, heightCm, age, gender, activityLevel, healthGoal }) {
  let bmr;
  if (gender === 'male') {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  } else {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  }

  const multipliers = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
  };
  const tdee = Math.round(bmr * (multipliers[activityLevel] || 1.2));

  let calories = tdee;
  if (healthGoal === 'weight_loss') calories = Math.round(tdee * 0.8);
  else if (healthGoal === 'muscle_gain') calories = Math.round(tdee * 1.1);

  const protein = Math.round((calories * 0.30) / 4);
  const carbs = Math.round((calories * 0.45) / 4);
  const fat = Math.round((calories * 0.25) / 9);

  return { calories, protein, carbs, fat, bmr: Math.round(bmr), tdee };
}

/**
 * Format user row to profile API response (merges structured columns + rich profile_json).
 */
export function formatProfile(user) {
  const extra = user.profile_json || {};
  const protein = user.protein_target_g ? Number(user.protein_target_g) : extra.dailyProteinTarget || null;
  const carbs = user.carbs_target_g ? Number(user.carbs_target_g) : extra.dailyCarbsTarget || null;
  const fat = user.fat_target_g ? Number(user.fat_target_g) : extra.dailyFatTarget || null;

  return {
    ...extra,
    id: user.id,
    firebaseUid: user.firebase_uid || null,
    fullName: extra.fullName || user.full_name,
    email: user.email,
    phone: user.phone,
    age: user.age ?? extra.age ?? null,
    gender: user.gender ?? extra.gender ?? null,
    heightCm: user.height_cm ? Number(user.height_cm) : extra.heightCm ?? null,
    weightKg: user.weight_kg ? Number(user.weight_kg) : extra.weightKg ?? null,
    targetWeightKg: user.target_weight_kg ? Number(user.target_weight_kg) : extra.targetWeightKg ?? null,
    bmi: user.bmi ? Number(user.bmi) : extra.bmi ?? null,
    bmiCategory: extra.bmiCategory || user.bmi_category || null,
    healthGoal: user.health_goal || extra.primaryGoal || null,
    primaryGoal: extra.primaryGoal || user.health_goal || null,
    activityLevel: extra.activityLevel || user.activity_level || null,
    regionalDiet: user.regional_diet || null,
    dietType: extra.dietType || user.diet_type || null,
    medicalConditions:
      Array.isArray(user.medical_conditions) && user.medical_conditions.length > 0
        ? user.medical_conditions
        : extra.medicalConditions || [],
    allergies: user.allergies || [],
    dailyCalorieTarget: user.daily_calorie_target || extra.dailyCalorieTarget || 2000,
    dailyProteinTarget: protein,
    dailyCarbsTarget: carbs,
    dailyFatTarget: fat,
    proteinTargetG: protein,
    carbsTargetG: carbs,
    fatTargetG: fat,
    macroGrams: extra.macroGrams || (protein || carbs || fat ? { protein: protein || 0, carbs: carbs || 0, fats: fat || 0 } : undefined),
    onboardingCompleted: Boolean(user.onboarding_completed || extra.hasCompletedOnboarding),
    hasCompletedOnboarding: Boolean(user.onboarding_completed || extra.hasCompletedOnboarding),
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}
