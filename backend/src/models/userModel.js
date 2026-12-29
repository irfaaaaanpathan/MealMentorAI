import { query } from '../config/database.js';
import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;

/**
 * Create a new user.
 */
export async function createUser({ fullName, email, phone, password }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const result = await query(
    `INSERT INTO users (full_name, email, phone, password_hash)
     VALUES ($1, $2, $3, $4)
     RETURNING id, full_name, email, phone, created_at`,
    [fullName, email, phone || null, passwordHash]
  );
  return result.rows[0];
}

/**
 * Find a user by email.
 */
export async function findByEmail(email) {
  const result = await query(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );
  return result.rows[0] || null;
}

/**
 * Find a user by ID.
 */
export async function findById(id) {
  const result = await query(
    `SELECT id, full_name, email, phone, age, gender, height_cm, weight_kg,
            target_weight_kg, bmi, bmi_category, health_goal, activity_level,
            regional_diet, diet_type, medical_conditions, allergies,
            daily_calorie_target, protein_target_g, carbs_target_g, fat_target_g,
            onboarding_completed, created_at, updated_at
     FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

/**
 * Verify a user's password.
 */
export async function verifyPassword(plainPassword, hashedPassword) {
  return bcrypt.compare(plainPassword, hashedPassword);
}

/**
 * Update user profile data (onboarding + profile edits).
 */
export async function updateProfile(userId, data) {
  const fields = [];
  const values = [];
  let idx = 1;

  const fieldMap = {
    fullName: 'full_name',
    phone: 'phone',
    age: 'age',
    gender: 'gender',
    heightCm: 'height_cm',
    weightKg: 'weight_kg',
    targetWeightKg: 'target_weight_kg',
    bmi: 'bmi',
    bmiCategory: 'bmi_category',
    healthGoal: 'health_goal',
    activityLevel: 'activity_level',
    regionalDiet: 'regional_diet',
    dietType: 'diet_type',
    medicalConditions: 'medical_conditions',
    allergies: 'allergies',
    dailyCalorieTarget: 'daily_calorie_target',
    proteinTargetG: 'protein_target_g',
    carbsTargetG: 'carbs_target_g',
    fatTargetG: 'fat_target_g',
    onboardingCompleted: 'onboarding_completed',
  };

  for (const [key, column] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      fields.push(`${column} = $${idx}`);
      values.push(data[key]);
      idx++;
    }
  }

  if (fields.length === 0) return findById(userId);

  fields.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(userId);

  const result = await query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}
     RETURNING id, full_name, email, phone, age, gender, height_cm, weight_kg,
               target_weight_kg, bmi, bmi_category, health_goal, activity_level,
               regional_diet, diet_type, medical_conditions, allergies,
               daily_calorie_target, protein_target_g, carbs_target_g, fat_target_g,
               onboarding_completed, created_at, updated_at`,
    values
  );
  return result.rows[0];
}
