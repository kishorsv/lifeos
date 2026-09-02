import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../config/db.js';
import { notFound } from '../utils/errors.js';
import { logActivity } from '../models/activity.model.js';

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await query(
    `SELECT u.id, u.email, u.name, u.role, u.avatar_url, u.email_verified_at, u.last_login_at, u.created_at,
            p.*, s.*
       FROM users u
       LEFT JOIN profiles p ON p.user_id = u.id
       LEFT JOIN settings s ON s.user_id = u.id
      WHERE u.id = $1`,
    [req.user!.id],
  );
  if (!user.rows[0]) throw notFound('User not found.');
  const row = user.rows[0];
  res.json({
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    avatarUrl: row.avatar_url,
    emailVerified: Boolean(row.email_verified_at),
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
    profile: {
      displayName: row.display_name ?? null,
      title: row.title ?? null,
      company: row.company ?? null,
      location: row.location ?? null,
      phone: row.phone ?? null,
      bio: row.bio ?? null,
      timezone: row.timezone ?? 'UTC',
      avatarColor: row.avatar_color ?? null,
    },
    settings: {
      theme: row.theme ?? 'system',
      emailNotifications: row.email_notifications ?? true,
      pushNotifications: row.push_notifications ?? true,
      weeklyReport: row.weekly_report ?? false,
    },
  });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const fields = req.body as Record<string, string | undefined>;
  const allowed = ['display_name', 'title', 'company', 'location', 'phone', 'bio', 'timezone', 'avatar_color'];
  const keys = allowed.filter((k) => fields[k] !== undefined);
  if (keys.length === 0) {
    res.json(await getProfilePayload(req.user!.id, 'profile'));
    return;
  }
  const setClause = keys.map((k, i) => `${k} = $${i + 2}`).join(', ');
  await query(
    `INSERT INTO profiles (user_id, ${keys.join(', ')})
     VALUES ($1, ${keys.map((_, i) => `$${i + 2}`).join(', ')})
     ON CONFLICT (user_id) DO UPDATE SET ${setClause}, updated_at = now()`,
    [req.user!.id, ...keys.map((k) => fields[k])],
  );
  await logActivity(req.user!.id, 'profile.updated', { fields: keys });
  res.json(await getProfilePayload(req.user!.id, 'profile'));
});

export const updateSettings = asyncHandler(async (req: Request, res: Response) => {
  const fields = req.body as Record<string, unknown>;
  const allowed: Record<string, string> = {
    theme: 'theme',
    emailNotifications: 'email_notifications',
    pushNotifications: 'push_notifications',
    weeklyReport: 'weekly_report',
  };
  const keys = Object.keys(allowed).filter((k) => fields[k] !== undefined);
  if (keys.length === 0) {
    res.json(await getProfilePayload(req.user!.id, 'settings'));
    return;
  }
  const colMap = keys.map((k) => allowed[k]);
  const vals = keys.map((k) => String(fields[k]));
  const setClause = colMap.map((c, i) => `${c} = $${i + 2}`).join(', ');
  await query(
    `INSERT INTO settings (user_id, ${colMap.join(', ')})
     VALUES ($1, ${colMap.map((_, i) => `$${i + 2}`).join(', ')})
     ON CONFLICT (user_id) DO UPDATE SET ${setClause}, updated_at = now()`,
    [req.user!.id, ...vals],
  );
  await logActivity(req.user!.id, 'settings.updated', { fields: keys });
  res.json(await getProfilePayload(req.user!.id, 'settings'));
});

async function getProfilePayload(userId: string, which: 'profile' | 'settings') {
  const res = await query(`SELECT * FROM users u
     LEFT JOIN profiles p ON p.user_id = u.id
     LEFT JOIN settings s ON s.user_id = u.id WHERE u.id = $1`, [userId]);
  const row = res.rows[0];
  if (which === 'profile') {
    return {
      displayName: row.display_name ?? null,
      title: row.title ?? null,
      company: row.company ?? null,
      location: row.location ?? null,
      phone: row.phone ?? null,
      bio: row.bio ?? null,
      timezone: row.timezone ?? 'UTC',
      avatarColor: row.avatar_color ?? null,
    };
  }
  return {
    theme: row.theme ?? 'system',
    emailNotifications: row.email_notifications ?? true,
    pushNotifications: row.push_notifications ?? true,
    weeklyReport: row.weekly_report ?? false,
  };
}