import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../config/db.js';
import { badRequest, notFound } from '../utils/errors.js';
import { logActivity } from '../models/activity.model.js';

export const systemStats = asyncHandler(async (_req: Request, res: Response) => {
  const [users, contacts, tasks, sessions, activity] = await Promise.all([
    query(`SELECT COUNT(*)::int AS count FROM users`),
    query(`SELECT COUNT(*)::int AS count FROM contacts`),
    query(`SELECT COUNT(*)::int AS count FROM tasks`),
    query(`SELECT COUNT(*)::int AS count FROM sessions WHERE revoked_at IS NULL AND expires_at > now()`),
    query(`SELECT COUNT(*)::int AS count FROM user_activity WHERE created_at >= now() - interval '24 hours'`),
  ]);
  res.json({
    users: users.rows[0].count,
    contacts: contacts.rows[0].count,
    tasks: tasks.rows[0].count,
    activeSessions: sessions.rows[0].count,
    activity24h: activity.rows[0].count,
  });
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' && req.query.search.trim() ? req.query.search.trim() : null;
  const q = search
    ? `WHERE email ILIKE $1 OR name ILIKE $1`
    : '';
  const params: unknown[] = search ? [`%${search}%`] : [];
  const rows = await query(
    `SELECT id, email, name, role, avatar_url, email_verified_at, last_login_at, created_at
       FROM users ${q} ORDER BY created_at DESC LIMIT 100`,
    params,
  );
  res.json({ users: rows.rows });
});

export const updateUserRole = asyncHandler(async (req: Request, res: Response) => {
  const role = req.body.role;
  if (!['user', 'admin'].includes(role)) throw badRequest('Invalid role.');
  if (req.params.id === req.user!.id) throw badRequest('You cannot change your own role.');
  const rows = await query(`UPDATE users SET role = $1 WHERE id = $2 RETURNING id, email, name, role`, [role, req.params.id]);
  if (!rows.rows[0]) throw notFound('User not found.');
  await logActivity(req.user!.id, 'admin.user_role_changed', { target: req.params.id, role });
  res.json({ user: rows.rows[0] });
});

export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  if (req.params.id === req.user!.id) throw badRequest('You cannot delete your own account.');
  const rows = await query(`DELETE FROM users WHERE id = $1 RETURNING id`, [req.params.id]);
  if (!rows.rows[0]) throw notFound('User not found.');
  await logActivity(req.user!.id, 'admin.user_deleted', { target: req.params.id });
  res.json({ success: true });
});

export const globalActivity = asyncHandler(async (_req: Request, res: Response) => {
  const rows = await query(
    `SELECT a.id, a.type, a.metadata, a.created_at, u.email
       FROM user_activity a JOIN users u ON u.id = a.user_id
      ORDER BY a.created_at DESC LIMIT 100`,
  );
  res.json({ activity: rows.rows });
});