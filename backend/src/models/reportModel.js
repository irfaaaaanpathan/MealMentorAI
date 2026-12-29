import { query } from '../config/database.js';

/**
 * Create a health report record.
 */
export async function createReport(userId, { reportName, fileUrl, fileSizeBytes }) {
  const result = await query(
    `INSERT INTO health_reports (user_id, report_name, file_url, file_size_bytes, status)
     VALUES ($1, $2, $3, $4, 'processing')
     RETURNING *`,
    [userId, reportName, fileUrl, fileSizeBytes || 0]
  );
  return result.rows[0];
}

/**
 * Update report with parsed analysis data.
 */
export async function updateReportAnalysis(reportId, { parsedData, summary, dietaryRecommendations }) {
  const result = await query(
    `UPDATE health_reports
     SET status = 'analyzed',
         parsed_data = $2,
         summary = $3,
         dietary_recommendations = $4
     WHERE id = $1
     RETURNING *`,
    [reportId, JSON.stringify(parsedData), summary, dietaryRecommendations]
  );
  return result.rows[0];
}

/**
 * Mark report as failed.
 */
export async function markReportFailed(reportId) {
  await query(
    `UPDATE health_reports SET status = 'failed' WHERE id = $1`,
    [reportId]
  );
}

/**
 * Get all reports for a user.
 */
export async function getReportsByUser(userId) {
  const result = await query(
    `SELECT * FROM health_reports WHERE user_id = $1 ORDER BY uploaded_at DESC`,
    [userId]
  );
  return result.rows;
}

/**
 * Get a single report by ID.
 */
export async function getReportById(reportId, userId) {
  const result = await query(
    `SELECT * FROM health_reports WHERE id = $1 AND user_id = $2`,
    [reportId, userId]
  );
  return result.rows[0] || null;
}

/**
 * Delete a report.
 */
export async function deleteReport(reportId, userId) {
  const result = await query(
    `DELETE FROM health_reports WHERE id = $1 AND user_id = $2 RETURNING *`,
    [reportId, userId]
  );
  return result.rows[0] || null;
}

/**
 * Get latest parsed health markers for a user.
 */
export async function getLatestMarkers(userId) {
  const result = await query(
    `SELECT parsed_data FROM health_reports
     WHERE user_id = $1 AND status = 'analyzed' AND parsed_data IS NOT NULL
     ORDER BY uploaded_at DESC LIMIT 1`,
    [userId]
  );
  return result.rows[0]?.parsed_data || null;
}
