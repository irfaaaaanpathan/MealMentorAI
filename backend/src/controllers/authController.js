import * as UserModel from '../models/userModel.js';
import { generateToken } from '../middleware/auth.js';

/**
 * POST /api/auth/register
 */
export async function register(req, res) {
  try {
    const { fullName, email, phone, password } = req.body;

    // Check if email already exists
    const existing = await UserModel.findByEmail(email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const user = await UserModel.createUser({ fullName, email, phone, password });

    const token = generateToken({ id: user.id, email: user.email });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    if (error.code === '23505') {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    res.status(500).json({ error: 'Failed to create account. Please try again.' });
  }
}

/**
 * POST /api/auth/login
 */
export async function login(req, res) {
  try {
    const { email, password } = req.body;

    const user = await UserModel.findByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const validPassword = await UserModel.verifyPassword(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken({ id: user.id, email: user.email });

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
        onboardingCompleted: user.onboarding_completed,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
}

/**
 * GET /api/auth/me  — Verify token and return current user
 */
export async function getMe(req, res) {
  try {
    const user = await UserModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      success: true,
      user: formatUserResponse(user),
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Failed to fetch user data' });
  }
}

/**
 * Format user database row to API response.
 */
function formatUserResponse(user) {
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
