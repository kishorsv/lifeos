import { query } from '../config/db.js';

/** Record an activity event for a user. Best-effort; never throws. */
export async function logActivity(
  userId: string,
  type: string,
  metadata: Record<string, unknown> = {},
): Promise<void> {
  try {
    await query(
      `INSERT INTO user_activity (user_id, type, metadata) VALUES ($1, $2, $3)`,
      [userId, type, JSON.stringify(metadata)],
    );
  } catch (err) {
    console.error('[activity] logActivity failed:', err);
  }
}

export async function getRecentActivity(userId: string, limit = 30) {
  const res = await query(
    `SELECT id, type, metadata, created_at
       FROM user_activity
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2`,
    [userId, limit],
  );
  return res.rows;
}