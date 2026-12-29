import { query } from '../config/database.js';

/**
 * Get tracker data & preferences for a user on a given date.
 * Falls back to the user's most recent tracker_prefs if today has none yet.
 */
export async function getDailyTrackers(userId, date) {
  const rowRes = await query(
    `SELECT tracker_data, tracker_prefs, to_char(date, 'YYYY-MM-DD') AS date
     FROM daily_trackers
     WHERE user_id = $1 AND date = $2`,
    [userId, date]
  );

  let trackerData = rowRes.rows[0]?.tracker_data || null;
  let trackerPrefs = rowRes.rows[0]?.tracker_prefs || null;

  if (!trackerPrefs || Object.keys(trackerPrefs).length === 0) {
    const prefsRes = await query(
      `SELECT tracker_prefs
       FROM daily_trackers
       WHERE user_id = $1 AND tracker_prefs IS NOT NULL AND tracker_prefs <> '{}'::jsonb
       ORDER BY date DESC
       LIMIT 1`,
      [userId]
    );
    if (prefsRes.rows[0]?.tracker_prefs) {
      trackerPrefs = prefsRes.rows[0].tracker_prefs;
    }
  }

  return {
    date,
    trackerData: trackerData || {},
    trackerPrefs: trackerPrefs || {},
  };
}

/**
 * Upsert tracker data and/or preferences for a user on a given date.
 */
export async function upsertDailyTrackers(userId, date, { trackerData, trackerPrefs }) {
  const existing = await getDailyTrackers(userId, date);
  const nextData = trackerData !== undefined ? trackerData : existing.trackerData;
  const nextPrefs = trackerPrefs !== undefined ? trackerPrefs : existing.trackerPrefs;

  const result = await query(
    `INSERT INTO daily_trackers (user_id, date, tracker_data, tracker_prefs, updated_at)
     VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
     ON CONFLICT (user_id, date)
     DO UPDATE SET
       tracker_data = $3,
       tracker_prefs = $4,
       updated_at = CURRENT_TIMESTAMP
     RETURNING tracker_data, tracker_prefs, to_char(date, 'YYYY-MM-DD') AS date`,
    [userId, date, JSON.stringify(nextData || {}), JSON.stringify(nextPrefs || {})]
  );

  return {
    date: result.rows[0].date,
    trackerData: result.rows[0].tracker_data || {},
    trackerPrefs: result.rows[0].tracker_prefs || {},
  };
}
