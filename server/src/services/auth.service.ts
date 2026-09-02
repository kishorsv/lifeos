import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { badRequest, conflict, unauthorized } from '../utils/errors.js';
import {
  generateToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from './token.service.js';
import { sendPasswordResetEmail, sendVerificationEmail } from './email.service.js';
import { logActivity } from '../models/activity.model.js';
import type { RefreshPayload } from './token.service.js';

export interface UserPublic {
  id: string;
  email: string;
  name: string;
  role: string;
  avatarUrl: string | null;
  emailVerified: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface SessionResult {
  user: UserPublic;
  accessToken: string;
  refreshToken: string;
}

export interface RequestMeta {
  userAgent?: string;
  ip?: string;
}

function toPublic(row: Record<string, any>): UserPublic {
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

async function createSession(
  userId: string,
  meta: RequestMeta,
): Promise<{ refreshToken: string; expiresAt: Date }> {
  const sessionId = crypto.randomUUID();
  const refreshToken = signRefreshToken(userId, sessionId);
  const expiresAt = new Date(Date.now() + env.REFRESH_TOKEN_TTL);
  await query(
    `INSERT INTO sessions (id, user_id, token_hash, user_agent, ip, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [sessionId, userId, hashToken(refreshToken), meta.userAgent ?? null, meta.ip ?? null, expiresAt.toISOString()],
  );
  return { refreshToken, expiresAt };
}

async function findUserByEmail(email: string) {
  const res = await query(
    `SELECT id, email, name, role, password_hash, avatar_url, email_verified_at, last_login_at, created_at
       FROM users WHERE email = $1`,
    [email.toLowerCase()],
  );
  return res.rows[0] as Record<string, any> | undefined;
}

async function finalizeLogin(user: Record<string, any>, meta: RequestMeta): Promise<SessionResult> {
  const session = await createSession(user.id, meta);
  await query(`UPDATE users SET last_login_at = now() WHERE id = $1`, [user.id]);
  return {
    user: toPublic(user),
    accessToken: signAccessToken(user.id, user.role),
    refreshToken: session.refreshToken,
  };
}

// ---------------------------------------------------------------------------
// Register
// ---------------------------------------------------------------------------
export async function register(
  data: { name: string; email: string; password: string },
  meta: RequestMeta,
): Promise<SessionResult> {
  const existing = await findUserByEmail(data.email);
  if (existing) throw conflict('An account with this email already exists.', 'EMAIL_TAKEN');

  const passwordHash = await bcrypt.hash(data.password, 12);
  const created = await query(
    `INSERT INTO users (email, password_hash, name)
     VALUES ($1, $2, $3)
     RETURNING id, email, name, role, avatar_url, email_verified_at, last_login_at, created_at`,
    [data.email.toLowerCase(), passwordHash, data.name.trim()],
  );
  const user = created.rows[0] as Record<string, any>;

  await query(`INSERT INTO profiles (user_id, display_name) VALUES ($1, $2)`, [user.id, data.name.trim()]);
  await query(`INSERT INTO settings (user_id) VALUES ($1)`, [user.id]);

  const verificationToken = generateToken();
  await query(
    `INSERT INTO email_verifications (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() + interval '24 hours')`,
    [user.id, hashToken(verificationToken)],
  );
  sendVerificationEmail(data.email, verificationToken).catch((e) =>
    console.error('register: failed to send verification email:', e),
  );

  await logActivity(user.id, 'auth.register', { email: data.email });
  return finalizeLogin(user, meta);
}

// ---------------------------------------------------------------------------
// Login / logout / refresh
// ---------------------------------------------------------------------------
export async function login(data: { email: string; password: string }, meta: RequestMeta): Promise<SessionResult> {
  const user = await findUserByEmail(data.email);
  if (!user) throw unauthorized('Invalid email or password.');
  const ok = await bcrypt.compare(data.password, user.password_hash);
  if (!ok) throw unauthorized('Invalid email or password.');
  await logActivity(user.id, 'auth.login', { email: data.email });
  return finalizeLogin(user, meta);
}

export async function logout(refreshToken: string | undefined): Promise<void> {
  if (!refreshToken) return;
  try {
    const payload = verifyRefreshToken(refreshToken);
    await query(`UPDATE sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL`, [payload.session]);
  } catch {
    /* logout is idempotent */
  }
}

export async function refreshToken(rawRefreshToken: string | undefined, meta: RequestMeta): Promise<SessionResult> {
  if (!rawRefreshToken) throw unauthorized('Missing refresh token.');
  let payload: RefreshPayload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw unauthorized('Invalid refresh token.');
  }
  const sessions = await query(`SELECT id, user_id, expires_at, revoked_at FROM sessions WHERE id = $1`, [payload.session]);
  const sessionRow = sessions.rows[0];
  if (!sessionRow || sessionRow.revoked_at || new Date(sessionRow.expires_at) < new Date()) {
    throw unauthorized('Session has expired. Please sign in again.');
  }
  const users = await query(
    `SELECT id, email, name, role, avatar_url, email_verified_at, last_login_at, created_at
       FROM users WHERE id = $1`,
    [sessionRow.user_id],
  );
  const user = users.rows[0] as Record<string, any> | undefined;
  if (!user) throw unauthorized('Account no longer exists.');

  await query(`UPDATE sessions SET revoked_at = now() WHERE id = $1`, [sessionRow.id]); // rotate
  await logActivity(user.id, 'auth.refresh', {});
  return finalizeLogin(user, meta);
}

// ---------------------------------------------------------------------------
// Email verification
// ---------------------------------------------------------------------------
export async function verifyEmail(token: string): Promise<void> {
  const rows = await query(
    `SELECT id, user_id, expires_at, used_at FROM email_verifications WHERE token_hash = $1`,
    [hashToken(token)],
  );
  const row = rows.rows[0];
  if (!row || row.used_at || new Date(row.expires_at) < new Date()) {
    throw badRequest('This verification link is invalid or has expired.', 'INVALID_TOKEN');
  }
  await query(`UPDATE users SET email_verified_at = now() WHERE id = $1`, [row.user_id]);
  await query(`UPDATE email_verifications SET used_at = now() WHERE id = $1`, [row.id]);
  await logActivity(row.user_id, 'auth.email_verified', {});
}

export async function resendVerification(userId: string, email: string): Promise<void> {
  const user = await findUserByEmail(email);
  if (!user || user.id !== userId || user.email_verified_at) return; // silently no-op
  const token = generateToken();
  await query(
    `INSERT INTO email_verifications (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() + interval '24 hours')`,
    [user.id, hashToken(token)],
  );
  await sendVerificationEmail(email, token).catch((e) =>
    console.error('resendVerification: failed to send email:', e),
  );
}

// ---------------------------------------------------------------------------
// Password reset
// ---------------------------------------------------------------------------
export async function forgotPassword(email: string): Promise<void> {
  const user = await findUserByEmail(email);
  if (!user) return; // Do not reveal whether an account exists.
  const token = generateToken();
  await query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at)
     VALUES ($1, $2, now() + interval '1 hour')`,
    [user.id, hashToken(token)],
  );
  await sendPasswordResetEmail(email, token).catch((e) =>
    console.error('forgotPassword: failed to send email:', e),
  );
  await logActivity(user.id, 'auth.forgot_password', {});
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const rows = await query(
    `SELECT user_id, expires_at, used_at FROM password_resets WHERE token_hash = $1`,
    [hashToken(token)],
  );
  const row = rows.rows[0];
  if (!row || row.used_at || new Date(row.expires_at) < new Date()) {
    throw badRequest('This reset link is invalid or has expired.', 'INVALID_TOKEN');
  }
  await query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [bcrypt.hashSync(newPassword, 12), row.user_id]);
  await query(`UPDATE password_resets SET used_at = now() WHERE id = $1`, [row.id]);
  await query(`UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL`, [row.user_id]);
  await logActivity(row.user_id, 'auth.password_reset', {});
}

// ---------------------------------------------------------------------------
// Google OAuth (needs GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET to be enabled)
// ---------------------------------------------------------------------------
export function googleAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.GOOGLE_CALLBACK_URL,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    access_type: 'online',
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export async function googleAuthCallback(code: string, meta: RequestMeta): Promise<SessionResult> {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_CALLBACK_URL) {
    throw unauthorized('Google login is not configured on the server.');
  }
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_CALLBACK_URL,
      grant_type: 'authorization_code',
    }),
  });
  if (!tokenRes.ok) throw unauthorized('Google could not verify the authorization code.');
  const { id_token } = (await tokenRes.json()) as { id_token?: string };
  if (!id_token) throw unauthorized('Google did not return an identity token.');

  const payload = JSON.parse(
    Buffer.from(id_token.split('.')[1] as string, 'base64url').toString('utf-8'),
  ) as { email?: string; name?: string; picture?: string };
  const email = payload.email;
  if (!email) throw unauthorized('Google account has no email address.');

  const existing = await findUserByEmail(email);
  if (existing) {
    if (!existing.avatar_url && payload.picture) {
      await query(`UPDATE users SET avatar_url = $1 WHERE id = $2`, [payload.picture, existing.id]);
      existing.avatar_url = payload.picture;
    }
    await query(`UPDATE users SET email_verified_at = coalesce(email_verified_at, now()) WHERE id = $1`, [existing.id]);
    await logActivity(existing.id, 'auth.google_login', { email });
    return finalizeLogin(existing, meta);
  }

  const passwordHash = await bcrypt.hash(crypto.randomUUID().replace(/-/g, '') + Date.now(), 12);
  const created = await query(
    `INSERT INTO users (email, password_hash, name, avatar_url, email_verified_at)
     VALUES ($1, $2, $3, $4, now())
     RETURNING id, email, name, role, avatar_url, email_verified_at, last_login_at, created_at`,
    [email.toLowerCase(), passwordHash, payload.name ?? email.split('@')[0], payload.picture ?? null],
  );
  const user = created.rows[0] as Record<string, any>;
  await query(`INSERT INTO profiles (user_id, display_name) VALUES ($1, $2)`, [user.id, payload.name ?? email]);
  await query(`INSERT INTO settings (user_id) VALUES ($1)`, [user.id]);
  await logActivity(user.id, 'auth.google_register', { email });
  return finalizeLogin(user, meta);
}