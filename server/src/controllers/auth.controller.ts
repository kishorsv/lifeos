import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearRefreshCookie, REFRESH_COOKIE, setRefreshCookie } from '../utils/cookies.js';
import * as authService from '../services/auth.service.js';
import { env } from '../config/env.js';
import { badRequest, unauthorized } from '../utils/errors.js';
import { query } from '../config/db.js';
import { logActivity } from '../models/activity.model.js';

const meta = (req: Request) => ({ userAgent: req.headers['user-agent'], ip: req.ip });

function sendSession(res: Response, result: authService.SessionResult): void {
  setRefreshCookie(res, result.refreshToken);
  res.json({ accessToken: result.accessToken, user: result.user });
}

export const register = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.register(req.body, meta(req));
  sendSession(res, result);
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const result = await authService.login(req.body, meta(req));
  sendSession(res, result);
});

export const logout = asyncHandler(async (req: Request, res: Response) => {
  await authService.logout(req.cookies[REFRESH_COOKIE]);
  clearRefreshCookie(res);
  res.json({ success: true });
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const token = req.cookies[REFRESH_COOKIE];
  if (!token) throw unauthorized('Missing refresh token.');
  const result = await authService.refreshToken(token, meta(req));
  sendSession(res, result);
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const userRes = await query(
    `SELECT id, email, name, role, avatar_url, email_verified_at, last_login_at, created_at
       FROM users WHERE id = $1`,
    [req.user!.id],
  );
  if (!userRes.rows[0]) throw unauthorized('Account no longer exists.');
  const profileRes = await query(`SELECT * FROM profiles WHERE user_id = $1`, [req.user!.id]);
  const settingsRes = await query(`SELECT * FROM settings WHERE user_id = $1`, [req.user!.id]);
  res.json({
    user: {
      ...authServicePub(userRes.rows[0]),
      profile: profileRes.rows[0] ?? null,
      settings: settingsRes.rows[0] ?? null,
    },
  });
});

function authServicePub(row: Record<string, any>) {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    avatarUrl: row.avatar_url ?? null,
    emailVerified: Boolean(row.email_verified_at),
    lastLoginAt: row.last_login_at ?? null,
    createdAt: row.created_at,
  };
}

export const verifyEmail = asyncHandler(async (req: Request, res: Response) => {
  await authService.verifyEmail(req.params.token);
  res.json({ success: true });
});

export const resendVerification = asyncHandler(async (req: Request, res: Response) => {
  await authService.resendVerification(req.user!.id, (req.body as { email: string }).email);
  res.json({ success: true });
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.forgotPassword(req.body.email);
  res.json({
    success: true,
    message: 'If an account exists for this email, a reset link has been sent.',
  });
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  await authService.resetPassword(req.body.token, req.body.password);
  res.json({ success: true });
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const bcrypt = await import('bcryptjs');
  const rows = await query(`SELECT password_hash FROM users WHERE id = $1`, [req.user!.id]);
  const hash: string | null = rows.rows[0]?.password_hash ?? null;
  if (!hash) {
    // OAuth-only account has no local password to verify against.
    throw badRequest('This account signs in with Google and has no password set.', 'NO_PASSWORD');
  }
  if (!(await bcrypt.compare(currentPassword, hash))) {
    throw badRequest('Current password is incorrect.', 'WRONG_PASSWORD');
  }
  await query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [
    bcrypt.hashSync(newPassword, 12),
    req.user!.id,
  ]);
  await query(`UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`, [req.user!.id]);
  await logActivity(req.user!.id, 'password.changed', {});
  clearRefreshCookie(res);
  res.json({ success: true });
});

// ---------------------------------------------------------------------------
// Google OAuth
// ---------------------------------------------------------------------------
export const googleRedirect = (_req: Request, res: Response) => {
  if (!env.GOOGLE_CLIENT_ID) {
    throw badRequest('Google login is not configured. Set GOOGLE_CLIENT_ID on the server.', 'NOT_CONFIGURED');
  }
  const state = Buffer.from(crypto.randomUUID()).toString('hex');
  res.redirect(authService.googleAuthUrl(state));
};

export const googleCallback = asyncHandler(async (req: Request, res: Response) => {
  const code = req.query.code as string | undefined;
  if (!code) throw unauthorized('Google authentication failed.');
  const result = await authService.googleAuthCallback(code, meta(req));
  setRefreshCookie(res, result.refreshToken);
  res.redirect(`${env.CLIENT_URL}/auth/callback?status=success`);
});