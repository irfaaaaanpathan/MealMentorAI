import { query } from '../config/database.js';

/**
 * Get or create water log for a user on a specific date.
 */
export async function getWaterLog(userId, date) {
  const result = await query(
    `SELECT * FROM water_logs WHERE user_id = $1 AND date = $2`,
    [userId, date]
  );
  
  if (result.rows[0]) return result.rows[0];
  
  // Create default entry for today
  const insertResult = await query(
    `INSERT INTO water_logs (user_id, date, glasses, target_glasses)
     VALUES ($1, $2, 0, 8)
     ON CONFLICT (user_id, date) DO NOTHING
     RETURNING *`,
    [userId, date]
  );
  
  return insertResult.rows[0] || { user_id: userId, date, glasses: 0, target_glasses: 8 };
}

/**
 * Update water log for a user on a specific date.
 */
export async function updateWaterLog(userId, date, glasses) {
  const result = await query(
    `INSERT INTO water_logs (user_id, date, glasses, updated_at)
     VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
     ON CONFLICT (user_id, date)
     DO UPDATE SET glasses = $3, updated_at = CURRENT_TIMESTAMP
     RETURNING *`,
    [userId, date, glasses]
  );
  return result.rows[0];
}
