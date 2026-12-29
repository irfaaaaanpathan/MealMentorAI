import { query } from '../config/database.js';

let schemaReady = false;

/**
 * Idempotently ensure all required tables and columns exist in Azure PostgreSQL.
 */
export async function ensureSchema() {
  if (schemaReady) return true;
  try {
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        phone VARCHAR(20),
        password_hash VARCHAR(255) NOT NULL,
        firebase_uid VARCHAR(128) UNIQUE,
        profile_json JSONB DEFAULT '{}',
        age INT,
        gender VARCHAR(10),
        height_cm NUMERIC(5,2),
        weight_kg NUMERIC(5,2),
        target_weight_kg NUMERIC(5,2),
        bmi NUMERIC(5,2),
        bmi_category VARCHAR(30),
        health_goal VARCHAR(50),
        activity_level VARCHAR(30),
        regional_diet VARCHAR(50),
        diet_type VARCHAR(30),
        medical_conditions VARCHAR(100)[] DEFAULT '{}',
        allergies VARCHAR(100)[] DEFAULT '{}',
        daily_calorie_target INT DEFAULT 2000,
        protein_target_g NUMERIC(6,2) DEFAULT 60,
        carbs_target_g NUMERIC(6,2) DEFAULT 250,
        fat_target_g NUMERIC(6,2) DEFAULT 65,
        onboarding_completed BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS firebase_uid VARCHAR(128) UNIQUE;`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_json JSONB DEFAULT '{}';`);

    await query(`
      CREATE TABLE IF NOT EXISTS meals (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        external_id VARCHAR(128),
        meal_type VARCHAR(20) NOT NULL,
        name VARCHAR(255) NOT NULL,
        image_url TEXT,
        serving_size VARCHAR(50) DEFAULT '1 serving',
        confidence VARCHAR(10) DEFAULT 'medium',
        notes TEXT,
        logged_date DATE DEFAULT CURRENT_DATE,
        logged_time VARCHAR(30),
        logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`ALTER TABLE meals ADD COLUMN IF NOT EXISTS external_id VARCHAR(128);`);
    await query(`ALTER TABLE meals ADD COLUMN IF NOT EXISTS logged_date DATE DEFAULT CURRENT_DATE;`);
    await query(`ALTER TABLE meals ADD COLUMN IF NOT EXISTS logged_time VARCHAR(30);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_meals_user_external ON meals(user_id, external_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_meals_user_date ON meals(user_id, logged_date);`);

    await query(`
      CREATE TABLE IF NOT EXISTS nutrition_entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        meal_id UUID REFERENCES meals(id) ON DELETE CASCADE,
        food_name VARCHAR(255) NOT NULL,
        calories INT NOT NULL DEFAULT 0,
        protein NUMERIC(6,2) NOT NULL DEFAULT 0,
        carbs NUMERIC(6,2) NOT NULL DEFAULT 0,
        fat NUMERIC(6,2) NOT NULL DEFAULT 0,
        fiber NUMERIC(6,2) DEFAULT 0,
        vitamins JSONB DEFAULT '{}',
        minerals JSONB DEFAULT '{}',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS daily_summaries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        total_calories INT NOT NULL DEFAULT 0,
        total_protein NUMERIC(6,2) NOT NULL DEFAULT 0,
        total_carbs NUMERIC(6,2) NOT NULL DEFAULT 0,
        total_fat NUMERIC(6,2) NOT NULL DEFAULT 0,
        total_fiber NUMERIC(6,2) NOT NULL DEFAULT 0,
        meals_count INT DEFAULT 0,
        UNIQUE(user_id, date)
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS water_logs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        glasses INT NOT NULL DEFAULT 0,
        target_glasses INT DEFAULT 8,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, date)
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS daily_trackers (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        date DATE NOT NULL,
        tracker_data JSONB DEFAULT '{}',
        tracker_prefs JSONB DEFAULT '{}',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, date)
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS health_reports (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        report_name VARCHAR(255),
        file_url TEXT NOT NULL,
        file_size_bytes BIGINT,
        status VARCHAR(20) DEFAULT 'processing',
        parsed_data JSONB DEFAULT '{}',
        summary TEXT,
        dietary_recommendations TEXT[],
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        target_user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        title VARCHAR(160) NOT NULL,
        body TEXT NOT NULL,
        category VARCHAR(40) DEFAULT 'announcement',
        created_by VARCHAR(100) DEFAULT 'MealMentor Admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS notification_reads (
        notification_id UUID REFERENCES notifications(id) ON DELETE CASCADE,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        read_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (notification_id, user_id)
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS push_tokens (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL,
        platform VARCHAR(30) DEFAULT 'android',
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, token)
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS email_otps (
        email VARCHAR(255) PRIMARY KEY,
        code VARCHAR(10) NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        verified BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    schemaReady = true;
    console.log('✅ Azure PostgreSQL schema verified');
    return true;
  } catch (err) {
    console.warn('⚠️ Schema verification notice:', err.message);
    return false;
  }
}
