import { query, getClient } from '../config/database.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(val) {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

/**
 * Recompute daily_summaries for a user on a given YYYY-MM-DD date from authoritative meals rows.
 */
async function recomputeDailySummary(clientOrQuery, userId, dateStr) {
  const exec = typeof clientOrQuery === 'function' ? clientOrQuery : (sql, params) => clientOrQuery.query(sql, params);
  const agg = await exec(
    `SELECT
       COUNT(DISTINCT m.id)::int AS meals_count,
       COALESCE(SUM(ne.calories), 0)::int AS total_calories,
       COALESCE(SUM(ne.protein), 0) AS total_protein,
       COALESCE(SUM(ne.carbs), 0) AS total_carbs,
       COALESCE(SUM(ne.fat), 0) AS total_fat,
       COALESCE(SUM(ne.fiber), 0) AS total_fiber
     FROM meals m
     LEFT JOIN nutrition_entries ne ON ne.meal_id = m.id
     WHERE m.user_id = $1 AND COALESCE(m.logged_date, DATE(m.logged_at)) = $2::date`,
    [userId, dateStr]
  );

  const row = agg.rows[0];
  await exec(
    `INSERT INTO daily_summaries (user_id, date, total_calories, total_protein, total_carbs, total_fat, total_fiber, meals_count)
     VALUES ($1, $2::date, $3, $4, $5, $6, $7, $8)
     ON CONFLICT (user_id, date)
     DO UPDATE SET
       total_calories = $3,
       total_protein = $4,
       total_carbs = $5,
       total_fat = $6,
       total_fiber = $7,
       meals_count = $8`,
    [
      userId,
      dateStr,
      row.total_calories,
      row.total_protein,
      row.total_carbs,
      row.total_fat,
      row.total_fiber,
      row.meals_count,
    ]
  );
}

/**
 * Log a meal with its nutrition entries and update daily summary.
 */
export async function createMeal(userId, mealData) {
  const client = await getClient();
  const mealType = String(mealData.mealType || 'lunch').toLowerCase();
  const logDate = mealData.date || new Date().toISOString().split('T')[0];

  try {
    await client.query('BEGIN');

    // Deduplicate if externalId already exists for this user
    if (mealData.externalId) {
      const existing = await client.query(
        `SELECT id FROM meals WHERE user_id = $1 AND external_id = $2 LIMIT 1`,
        [userId, mealData.externalId]
      );
      if (existing.rows.length > 0) {
        await client.query('ROLLBACK');
        return updateMeal(userId, existing.rows[0].id, mealData);
      }
    }

    const mealResult = await client.query(
      `INSERT INTO meals (user_id, external_id, meal_type, name, image_url, serving_size, confidence, notes, logged_date, logged_time)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::date, $10)
       RETURNING *, to_char(COALESCE(logged_date, DATE(logged_at)), 'YYYY-MM-DD') AS date_str`,
      [
        userId,
        mealData.externalId || null,
        mealType,
        mealData.name,
        mealData.imageUrl || null,
        mealData.servingSize || '1 serving',
        mealData.confidence || 'medium',
        mealData.notes || null,
        logDate,
        mealData.time || null,
      ]
    );
    const meal = mealResult.rows[0];

    const entries = [];
    for (const item of mealData.items) {
      const entryResult = await client.query(
        `INSERT INTO nutrition_entries (meal_id, food_name, calories, protein, carbs, fat, fiber, vitamins, minerals)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id, food_name AS "foodName", calories, protein, carbs, fat, fiber`,
        [
          meal.id,
          item.foodName,
          Math.round(Number(item.calories) || 0),
          Number(item.protein) || 0,
          Number(item.carbs) || 0,
          Number(item.fat) || 0,
          Number(item.fiber) || 0,
          JSON.stringify(item.vitamins || {}),
          JSON.stringify(item.minerals || {}),
        ]
      );
      entries.push(entryResult.rows[0]);
    }

    await recomputeDailySummary(client, userId, logDate);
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
 * Update a logged meal (matched by UUID id OR external_id).
 */
export async function updateMeal(userId, mealIdOrExternalId, updates) {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const findRes = isUuid(mealIdOrExternalId)
      ? await client.query(
          `SELECT *, to_char(COALESCE(logged_date, DATE(logged_at)), 'YYYY-MM-DD') AS old_date
           FROM meals WHERE user_id = $1 AND (id = $2::uuid OR external_id = $3) LIMIT 1`,
          [userId, mealIdOrExternalId, mealIdOrExternalId]
        )
      : await client.query(
          `SELECT *, to_char(COALESCE(logged_date, DATE(logged_at)), 'YYYY-MM-DD') AS old_date
           FROM meals WHERE user_id = $1 AND external_id = $2 LIMIT 1`,
          [userId, mealIdOrExternalId]
        );

    if (findRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const existing = findRes.rows[0];
    const nextDate = updates.date || existing.old_date;
    const nextType = updates.mealType ? String(updates.mealType).toLowerCase() : existing.meal_type;
    const nextName = updates.name || updates.title || existing.name;

    const mealRes = await client.query(
      `UPDATE meals
       SET meal_type = $1,
           name = $2,
           logged_date = $3::date,
           notes = COALESCE($4, notes)
       WHERE id = $5 AND user_id = $6
       RETURNING *, to_char(COALESCE(logged_date, DATE(logged_at)), 'YYYY-MM-DD') AS date_str`,
      [nextType, nextName, nextDate, updates.notes ?? null, existing.id, userId]
    );

    if (Array.isArray(updates.items) && updates.items.length > 0) {
      await client.query(`DELETE FROM nutrition_entries WHERE meal_id = $1`, [existing.id]);
      for (const item of updates.items) {
        await client.query(
          `INSERT INTO nutrition_entries (meal_id, food_name, calories, protein, carbs, fat, fiber)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            existing.id,
            item.foodName || nextName,
            Math.round(Number(item.calories) || 0),
            Number(item.protein) || 0,
            Number(item.carbs) || 0,
            Number(item.fat) || 0,
            Number(item.fiber) || 0,
          ]
        );
      }
    } else if (
      updates.calories !== undefined ||
      updates.protein !== undefined ||
      updates.carbs !== undefined ||
      updates.fat !== undefined
    ) {
      const existingEntries = await client.query(
        `SELECT id FROM nutrition_entries WHERE meal_id = $1 ORDER BY created_at ASC LIMIT 1`,
        [existing.id]
      );
      if (existingEntries.rows.length > 0) {
        await client.query(
          `UPDATE nutrition_entries
           SET food_name = $1,
               calories = COALESCE($2, calories),
               protein = COALESCE($3, protein),
               carbs = COALESCE($4, carbs),
               fat = COALESCE($5, fat)
           WHERE id = $6`,
          [
            nextName,
            updates.calories !== undefined ? Math.round(Number(updates.calories)) : null,
            updates.protein !== undefined ? Number(updates.protein) : null,
            updates.carbs !== undefined ? Number(updates.carbs) : null,
            updates.fat !== undefined ? Number(updates.fat) : null,
            existingEntries.rows[0].id,
          ]
        );
      }
    }

    const entriesRes = await client.query(
      `SELECT id, food_name AS "foodName", calories, protein, carbs, fat, fiber
       FROM nutrition_entries WHERE meal_id = $1`,
      [existing.id]
    );

    await recomputeDailySummary(client, userId, existing.old_date);
    if (nextDate !== existing.old_date) {
      await recomputeDailySummary(client, userId, nextDate);
    }

    await client.query('COMMIT');
    return { ...mealRes.rows[0], items: entriesRes.rows };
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
            to_char(COALESCE(m.logged_date, DATE(m.logged_at)), 'YYYY-MM-DD') AS date_str,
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
     WHERE m.user_id = $1 AND COALESCE(m.logged_date, DATE(m.logged_at)) = $2::date
     GROUP BY m.id
     ORDER BY m.logged_at DESC`,
    [userId, date]
  );
  return mealsResult.rows;
}

/**
 * Get meal history for a user (paginated).
 */
export async function getMealHistory(userId, limit = 100, offset = 0) {
  const result = await query(
    `SELECT m.*,
            to_char(COALESCE(m.logged_date, DATE(m.logged_at)), 'YYYY-MM-DD') AS date_str,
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
     ORDER BY COALESCE(m.logged_date, DATE(m.logged_at)) DESC, m.logged_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  return result.rows;
}

/**
 * Delete a meal and its entries (matched by UUID id OR external_id).
 */
export async function deleteMeal(userId, mealIdOrExternalId) {
  const mealResult = isUuid(mealIdOrExternalId)
    ? await query(
        `SELECT id, to_char(COALESCE(logged_date, DATE(logged_at)), 'YYYY-MM-DD') AS date_str
         FROM meals WHERE user_id = $1 AND (id = $2::uuid OR external_id = $3) LIMIT 1`,
        [userId, mealIdOrExternalId, mealIdOrExternalId]
      )
    : await query(
        `SELECT id, to_char(COALESCE(logged_date, DATE(logged_at)), 'YYYY-MM-DD') AS date_str
         FROM meals WHERE user_id = $1 AND external_id = $2 LIMIT 1`,
        [userId, mealIdOrExternalId]
      );

  if (mealResult.rows.length === 0) return null;

  const target = mealResult.rows[0];
  const deleteResult = await query(
    `DELETE FROM meals WHERE id = $1 AND user_id = $2 RETURNING id`,
    [target.id, userId]
  );

  await recomputeDailySummary(query, userId, target.date_str);
  return deleteResult.rows[0];
}

export async function getDailySummary(userId, date) {
  const result = await query(
    `SELECT * FROM daily_summaries WHERE user_id = $1 AND date = $2`,
    [userId, date]
  );
  return result.rows[0] || null;
}

export async function getDailySummaries(userId, startDate, endDate) {
  const result = await query(
    `SELECT * FROM daily_summaries
     WHERE user_id = $1 AND date BETWEEN $2 AND $3
     ORDER BY date ASC`,
    [userId, startDate, endDate]
  );
  return result.rows;
}
