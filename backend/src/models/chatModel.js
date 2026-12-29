import { query } from '../config/database.js';

/**
 * Save a chat message to the database.
 */
export async function saveChatMessage(userId, role, content) {
  const result = await query(
    `INSERT INTO chat_messages (user_id, role, content)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [userId, role, content]
  );
  return result.rows[0];
}

/**
 * Get chat history for a user (paginated, most recent first).
 */
export async function getChatHistory(userId, limit = 50, offset = 0) {
  const result = await query(
    `SELECT * FROM chat_messages
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [userId, limit, offset]
  );
  // Return in chronological order
  return result.rows.reverse();
}

/**
 * Clear chat history for a user.
 */
export async function clearChatHistory(userId) {
  await query(
    `DELETE FROM chat_messages WHERE user_id = $1`,
    [userId]
  );
}
