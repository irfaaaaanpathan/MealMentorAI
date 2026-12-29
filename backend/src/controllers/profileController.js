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
    // Calculate BMI if height and weight are provided
    const data = { ...req.body };

    // Auto-calculate BMI if both height and weight are present
    const heightCm = data.heightCm;
    const weightKg = data.weightKg;

    if (heightCm && weightKg) {
      const heightM = heightCm / 100;
      data.bmi = parseFloat((weightKg / (heightM * heightM)).toFixed(1));

      if (data.bmi < 18.5) data.bmiCategory = 'underweight';
      else if (data.bmi < 25) data.bmiCategory = 'normal';
      else if (data.bmi < 30) data.bmiCategory = 'overweight';
      else data.bmiCategory = 'obese';
    }

    // Auto-calculate macro targets using Mifflin-St Jeor if we have enough data
    if (data.weightKg && data.heightCm && data.age && data.gender && data.activityLevel) {
      const targets = calculateNutritionTargets(data);
      data.dailyCalorieTarget = targets.calories;
      data.proteinTargetG = targets.protein;
      data.carbsTargetG = targets.carbs;
      data.fatTargetG = targets.fat;
    }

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

/**
 * Calculate daily nutrition targets using Mifflin-St Jeor equation.
 */
function calculateNutritionTargets({ weightKg, heightCm, age, gender, activityLevel, healthGoal }) {
  // Mifflin-St Jeor BMR
  let bmr;
  if (gender === 'male') {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + 5;
  } else {
    bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
  }

  // Activity multiplier
  const multipliers = {
    sedentary: 1.2,
    lightly_active: 1.375,
    moderately_active: 1.55,
    very_active: 1.725,
  };
  const tdee = Math.round(bmr * (multipliers[activityLevel] || 1.2));

  // Adjust for goal
  let calories = tdee;
  if (healthGoal === 'weight_loss') calories = Math.round(tdee * 0.8);  // 20% deficit
  else if (healthGoal === 'muscle_gain') calories = Math.round(tdee * 1.1); // 10% surplus

  // Macro split: 30% protein, 45% carbs, 25% fat
  const protein = Math.round((calories * 0.30) / 4);
  const carbs = Math.round((calories * 0.45) / 4);
  const fat = Math.round((calories * 0.25) / 9);

  return { calories, protein, carbs, fat, bmr: Math.round(bmr), tdee };
}

/**
 * Format user row to profile API response.
 */
function formatProfile(user) {
  return {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    age: user.age,
    gender: user.gender,
    heightCm: user.height_cm ? Number(user.height_cm) : null,
    weightKg: user.weight_kg ? Number(user.weight_kg) : null,
    targetWeightKg: user.target_weight_kg ? Number(user.target_weight_kg) : null,
    bmi: user.bmi ? Number(user.bmi) : null,
    bmiCategory: user.bmi_category,
    healthGoal: user.health_goal,
    activityLevel: user.activity_level,
    regionalDiet: user.regional_diet,
    dietType: user.diet_type,
    medicalConditions: user.medical_conditions || [],
    allergies: user.allergies || [],
    dailyCalorieTarget: user.daily_calorie_target,
    proteinTargetG: user.protein_target_g ? Number(user.protein_target_g) : null,
    carbsTargetG: user.carbs_target_g ? Number(user.carbs_target_g) : null,
    fatTargetG: user.fat_target_g ? Number(user.fat_target_g) : null,
    onboardingCompleted: user.onboarding_completed,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}
