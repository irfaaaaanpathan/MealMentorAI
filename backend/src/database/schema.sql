-- MealMentor AI: Database Schema
-- Run this against your Azure PostgreSQL database

-- Enable required extensions
-- gen_random_uuid() is built into PostgreSQL 13+ natively without extensions
-- CREATE EXTENSION IF NOT EXISTS vector;  -- Uncomment if using pgvector

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    
    -- Onboarding profile data
    age INT,
    gender VARCHAR(10),             -- 'male', 'female'
    height_cm NUMERIC(5,2),
    weight_kg NUMERIC(5,2),
    target_weight_kg NUMERIC(5,2),
    bmi NUMERIC(5,2),
    bmi_category VARCHAR(30),       -- 'underweight', 'normal', 'overweight', 'obese'
    
    -- Goals & preferences
    health_goal VARCHAR(50),        -- 'weight_loss', 'muscle_gain', 'diabetes_control', 'pcos', 'heart_health', 'general_wellness'
    activity_level VARCHAR(30),     -- 'sedentary', 'lightly_active', 'moderately_active', 'very_active'
    regional_diet VARCHAR(50),      -- 'north_indian', 'south_indian', 'gujarati', 'bengali', 'jain', 'continental'
    diet_type VARCHAR(30),          -- 'vegetarian', 'non_vegetarian', 'vegan', 'eggetarian'
    
    -- Medical
    medical_conditions VARCHAR(100)[] DEFAULT '{}',   -- ['diabetes', 'hypertension', 'pcos']
    allergies VARCHAR(100)[] DEFAULT '{}',
    
    -- Calculated targets
    daily_calorie_target INT DEFAULT 2000,
    protein_target_g NUMERIC(6,2) DEFAULT 60,
    carbs_target_g NUMERIC(6,2) DEFAULT 250,
    fat_target_g NUMERIC(6,2) DEFAULT 65,
    
    -- Profile embedding for similarity search (optional)
    -- profile_embedding vector(1536),
    
    onboarding_completed BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Meals Table
CREATE TABLE IF NOT EXISTS meals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    meal_type VARCHAR(20) NOT NULL,   -- 'breakfast', 'lunch', 'dinner', 'snack'
    name VARCHAR(255) NOT NULL,
    image_url TEXT,
    serving_size VARCHAR(50) DEFAULT '1 serving',
    confidence VARCHAR(10) DEFAULT 'medium', -- 'high', 'medium', 'low'
    notes TEXT,
    logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Nutrition Entries (per food item in a meal)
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

-- 4. Daily Summaries (pre-aggregated for fast analytics)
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

-- 5. Water Tracking
CREATE TABLE IF NOT EXISTS water_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    glasses INT NOT NULL DEFAULT 0,     -- out of 8 daily target
    target_glasses INT DEFAULT 8,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, date)
);

-- 6. Health Reports
CREATE TABLE IF NOT EXISTS health_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    report_name VARCHAR(255),
    file_url TEXT NOT NULL,
    file_size_bytes BIGINT,
    status VARCHAR(20) DEFAULT 'processing',  -- 'processing', 'analyzed', 'failed'
    parsed_data JSONB DEFAULT '{}',            -- extracted biomarkers
    summary TEXT,
    dietary_recommendations TEXT[],
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Chat Messages (persistent history)
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,    -- 'user', 'assistant'
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_meals_user_id ON meals(user_id);
CREATE INDEX IF NOT EXISTS idx_meals_logged_at ON meals(logged_at);
CREATE INDEX IF NOT EXISTS idx_nutrition_entries_meal_id ON nutrition_entries(meal_id);
CREATE INDEX IF NOT EXISTS idx_daily_summaries_user_date ON daily_summaries(user_id, date);
CREATE INDEX IF NOT EXISTS idx_water_logs_user_date ON water_logs(user_id, date);
CREATE INDEX IF NOT EXISTS idx_health_reports_user_id ON health_reports(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
