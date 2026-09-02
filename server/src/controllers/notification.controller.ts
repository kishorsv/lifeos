import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../config/db.js';
import { notFound } from '../utils/errors.js';

const NOTIF_COLS = `id, user_id, title, body, type, read, created_at`;

function mapRow(r: Record<string, any>) {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    body: r.body,
    type: r.type,
    read: r.read,
    createdAt: r.created_at,
  };
}

export const listNotifications = asyncHandler(async (req: Request, res: Response) => {
  const unread = await query(
    `SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND read = FALSE`,
    [req.user!.id],
  );
  const rows = await query(
    `SELECT ${NOTIF_COLS} FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
    [req.user!.id],
  );
  res.json({ notifications: rows.rows.map(mapRow), unreadCount: unread.rows[0].count });
});

export const markRead = asyncHandler(async (req: Request, res: Response) => {
  const rows = await query(
    `UPDATE notifications SET read = TRUE WHERE id = $1 AND user_id = $2 RETURNING ${NOTIF_COLS}`,
    [req.params.id, req.user!.id],
  );
  if (!rows.rows[0]) throw notFound('Notification not found.');
  res.json({ notification: mapRow(rows.rows[0]) });
});

export const markAllRead = asyncHandler(async (req: Request, res: Response) => {
  await query(`UPDATE notifications SET read = TRUE WHERE user_id = $1 AND read = FALSE`, [req.user!.id]);
  res.json({ success: true });
});

export const deleteNotification = asyncHandler(async (req: Request, res: Response) => {
  const rows = await query(`DELETE FROM notifications WHERE id = $1 AND user_id = $2 RETURNING id`, [
    req.params.id,
    req.user!.id,
  ]);
  if (!rows.rows[0]) throw notFound('Notification not found.');
  res.json({ success: true });
});