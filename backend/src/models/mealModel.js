import { query, getClient } from '../config/database.js';

/**
 * Log a meal with its nutrition entries and update daily summary.
 */
export async function createMeal(userId, mealData) {
  const client = await getClient();
  
  try {
    await client.query('BEGIN');

    // 1. Insert the meal
    const mealResult = await client.query(
      `INSERT INTO meals (user_id, meal_type, name, image_url, serving_size, confidence, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [userId, mealData.mealType, mealData.name, mealData.imageUrl || null,
       mealData.servingSize || '1 serving', mealData.confidence || 'medium', mealData.notes || null]
    );
    const meal = mealResult.rows[0];

    // 2. Insert nutrition entries
    const entries = [];
    for (const item of mealData.items) {
      const entryResult = await client.query(
        `INSERT INTO nutrition_entries (meal_id, food_name, calories, protein, carbs, fat, fiber, vitamins, minerals)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [meal.id, item.foodName, item.calories, item.protein, item.carbs,
         item.fat, item.fiber || 0, JSON.stringify(item.vitamins || {}), JSON.stringify(item.minerals || {})]
      );
      entries.push(entryResult.rows[0]);
    }

    // 3. Update daily summary (upsert)
    const totalCalories = mealData.items.reduce((sum, i) => sum + (i.calories || 0), 0);
    const totalProtein = mealData.items.reduce((sum, i) => sum + (i.protein || 0), 0);
    const totalCarbs = mealData.items.reduce((sum, i) => sum + (i.carbs || 0), 0);
    const totalFat = mealData.items.reduce((sum, i) => sum + (i.fat || 0), 0);
    const totalFiber = mealData.items.reduce((sum, i) => sum + (i.fiber || 0), 0);

    await client.query(
      `INSERT INTO daily_summaries (user_id, date, total_calories, total_protein, total_carbs, total_fat, total_fiber, meals_count)
       VALUES ($1, CURRENT_DATE, $2, $3, $4, $5, $6, 1)
       ON CONFLICT (user_id, date)
       DO UPDATE SET
         total_calories = daily_summaries.total_calories + $2,
         total_protein = daily_summaries.total_protein + $3,
         total_carbs = daily_summaries.total_carbs + $4,
         total_fat = daily_summaries.total_fat + $5,
         total_fiber = daily_summaries.total_fiber + $6,
         meals_count = daily_summaries.meals_count + 1`,
      [userId, totalCalories, totalProtein, totalCarbs, totalFat, totalFiber]
    );

    await client.query('COMMIT');

    return { ...meal, items: entries };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Get meals for a user on a specific date.
 */
export async function getMealsByDate(userId, date) {
  const mealsResult = await query(
    `SELECT m.*, 
            COALESCE(json_agg(
              json_build_object(
                'id', ne.id,
                'foodName', ne.food_name,
                'calories', ne.calories,
                'protein', ne.protein,
                'carbs', ne.carbs,
                'fat', ne.fat,
                'fiber', ne.fiber
              )
            ) FILTER (WHERE ne.id IS NOT NULL), '[]') AS items
     FROM meals m
     LEFT JOIN nutrition_entries ne ON ne.meal_id = m.id
     WHERE m.user_id = $1 AND DATE(m.logged_at) = $2
     GROUP BY m.id
     ORDER BY m.logged_at ASC`,
    [userId, date]
  );
  return mealsResult.rows;
}

/**
 * Get meal history for a user (paginated).
 */
export async function getMealHistory(userId, limit = 30, offset = 0) {
  const result = await query(
    `SELECT m.*,
            COALESCE(json_agg(
              json_build_object(
                'id', ne.id,
                'foodName', ne.food_name,
                'calories', ne.calories,
                'protein', ne.protein,
                'carbs', ne.carbs,
                'fat', ne.fat,
                'fiber', ne.fiber
              )
            ) FILTER (WHERE ne.id IS NOT NULL), '[]') AS items
     FROM meals m
     LEFT JOIN nutrition_entries ne ON ne.meal_id = m.id
     WHERE m.user_id = $1
     GROUP BY m.id
     ORDER BY m.logged_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return result.rows;
}

/**
 * Delete a meal and its entries (cascade handles entries).
 */
export async function deleteMeal(userId, mealId) {
  // First get the meal's nutrition to subtract from daily summary
  const mealResult = await query(
    `SELECT m.logged_at, 
            COALESCE(SUM(ne.calories), 0) as total_cal,
            COALESCE(SUM(ne.protein), 0) as total_pro,
            COALESCE(SUM(ne.carbs), 0) as total_carb,
            COALESCE(SUM(ne.fat), 0) as total_fat,
            COALESCE(SUM(ne.fiber), 0) as total_fib
     FROM meals m
     LEFT JOIN nutrition_entries ne ON ne.meal_id = m.id
     WHERE m.id = $1 AND m.user_id = $2
     GROUP BY m.logged_at`,
    [mealId, userId]
  );

  if (mealResult.rows.length === 0) return null;

  const meal = mealResult.rows[0];
  const mealDate = new Date(meal.logged_at).toISOString().split('T')[0];

  // Update daily summary
  await query(
    `UPDATE daily_summaries
     SET total_calories = GREATEST(0, total_calories - $3),
         total_protein = GREATEST(0, total_protein - $4),
         total_carbs = GREATEST(0, total_carbs - $5),
         total_fat = GREATEST(0, total_fat - $6),
         total_fiber = GREATEST(0, total_fiber - $7),
         meals_count = GREATEST(0, meals_count - 1)
     WHERE user_id = $1 AND date = $2`,
    [userId, mealDate, meal.total_cal, meal.total_pro, meal.total_carb, meal.total_fat, meal.total_fib]
  );

  // Delete the meal (cascade deletes entries)
  const deleteResult = await query(
    `DELETE FROM meals WHERE id = $1 AND user_id = $2 RETURNING id`,
    [mealId, userId]
  );
  return deleteResult.rows[0];
}

/**
 * Get daily summary for a user on a specific date.
 */
export async function getDailySummary(userId, date) {
  const result = await query(
    `SELECT * FROM daily_summaries WHERE user_id = $1 AND date = $2`,
    [userId, date]
  );
  return result.rows[0] || null;
}

/**
 * Get daily summaries for analytics (date range).
 */
export async function getDailySummaries(userId, startDate, endDate) {
  const result = await query(
    `SELECT * FROM daily_summaries
     WHERE user_id = $1 AND date BETWEEN $2 AND $3
     ORDER BY date ASC`,
    [userId, startDate, endDate]
  );
  return result.rows;
}
