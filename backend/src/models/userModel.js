import { query } from '../config/database.js';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const SALT_ROUNDS = 10;

const USER_SELECT_COLS = `
  id, full_name, email, phone, firebase_uid, profile_json,
  age, gender, height_cm, weight_kg, target_weight_kg, bmi, bmi_category,
  health_goal, activity_level, regional_diet, diet_type, medical_conditions, allergies,
  daily_calorie_target, protein_target_g, carbs_target_g, fat_target_g,
  onboarding_completed, created_at, updated_at
`;

/**
 * Create a new user.
 */
export async function createUser({ fullName, email, phone, password, firebaseUid = null }) {
  const passwordHash = await bcrypt.hash(password || crypto.randomUUID(), SALT_ROUNDS);
  const result = await query(
    `INSERT INTO users (full_name, email, phone, password_hash, firebase_uid)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${USER_SELECT_COLS}`,
    [fullName, email, phone || null, passwordHash, firebaseUid]
  );
  return result.rows[0];
}

/**
 * Find a user by email.
 */
export async function findByEmail(email) {
  const result = await query(
    `SELECT * FROM users WHERE LOWER(email) = LOWER($1)`,
    [email]
  );
  return result.rows[0] || null;
}

/**
 * Find a user by Firebase UID.
 */
export async function findByFirebaseUid(firebaseUid) {
  const result = await query(
    `SELECT * FROM users WHERE firebase_uid = $1`,
    [firebaseUid]
  );
  return result.rows[0] || null;
}

/**
 * Upsert a Firebase-authenticated user (Email or Google) into Azure PostgreSQL.
 */
export async function upsertFirebaseUser({ firebaseUid, email, fullName, photoURL }) {
  let user = firebaseUid ? await findByFirebaseUid(firebaseUid) : null;
  if (!user && email) {
    user = await findByEmail(email);
  }

  if (user) {
    const existingProfile = user.profile_json || {};
    const mergedProfile = {
      ...existingProfile,
      ...(photoURL && !existingProfile.photoURL ? { photoURL } : {}),
      ...(fullName && !existingProfile.fullName ? { fullName } : {}),
    };
    const updated = await query(
      `UPDATE users
       SET firebase_uid = COALESCE(firebase_uid, $1),
           full_name = COALESCE(NULLIF($2, ''), full_name),
           profile_json = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING ${USER_SELECT_COLS}`,
      [firebaseUid || null, fullName || '', JSON.stringify(mergedProfile), user.id]
    );
    return updated.rows[0];
  }

  const safeEmail = email || `${firebaseUid}@mealmentor.local`;
  const safeName = fullName || safeEmail.split('@')[0] || 'Health Member';
  const passwordHash = await bcrypt.hash(crypto.randomUUID(), SALT_ROUNDS);
  const initialProfile = {
    fullName: safeName,
    ...(photoURL ? { photoURL } : {}),
  };

  const inserted = await query(
    `INSERT INTO users (full_name, email, password_hash, firebase_uid, profile_json)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${USER_SELECT_COLS}`,
    [safeName, safeEmail, passwordHash, firebaseUid || null, JSON.stringify(initialProfile)]
  );
  return inserted.rows[0];
}

/**
 * Find a user by ID.
 */
export async function findById(id) {
  const result = await query(
    `SELECT ${USER_SELECT_COLS} FROM users WHERE id = $1`,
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
  const existing = await findById(userId);
  const existingJson = existing?.profile_json || {};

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

  if (data.profileJson && typeof data.profileJson === 'object') {
    const merged = { ...existingJson, ...data.profileJson };
    fields.push(`profile_json = $${idx}`);
    values.push(JSON.stringify(merged));
    idx++;
  }

  if (fields.length === 0) return existing;

  fields.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(userId);

  const result = await query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}
     RETURNING ${USER_SELECT_COLS}`,
    values
  );
  return result.rows[0];
}
