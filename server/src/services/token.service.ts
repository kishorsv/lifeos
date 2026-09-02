import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

interface AccessPayload extends jwt.JwtPayload {
  type: 'access';
  role: string;
}
export interface RefreshPayload extends jwt.JwtPayload {
  type: 'refresh';
  session: string;
}

export function signAccessToken(userId: string, role: string): string {
  return jwt.sign({ type: 'access', role }, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.ACCESS_TOKEN_TTL / 1000,
  });
}

export function signRefreshToken(userId: string, sessionId: string): string {
  return jwt.sign({ type: 'refresh', session: sessionId }, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.REFRESH_TOKEN_TTL / 1000,
  });
}

export function verifyAccessToken(token: string): AccessPayload {
  return jwt.verify(token, env.JWT_SECRET) as AccessPayload;
}

export function verifyRefreshToken(token: string): RefreshPayload {
  return jwt.verify(token, env.JWT_SECRET) as RefreshPayload;
}

/** Hash tokens before storing them in the DB. */
export const hashToken = (token: string): string =>
  crypto.createHash('sha256').update(token).digest('hex');

/** Cryptographically random URL-safe token. */
export const generateToken = (bytes = 32): string =>
  crypto.randomBytes(bytes).toString('base64url');