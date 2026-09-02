import { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../services/token.service.js';
import { forbidden, unauthorized } from '../utils/errors.js';

/** Attaches { id, role } to req.user when a valid Bearer token is provided. */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next(unauthorized('Authentication required.'));
    return;
  }
  try {
    const payload = verifyAccessToken(header.slice('Bearer '.length));
    if (!payload.sub) {
      next(unauthorized('Invalid access token.'));
      return;
    }
    req.user = { id: payload.sub, role: payload.role };
    next();
  } catch {
    next(unauthorized('Invalid or expired access token.'));
  }
}

/** Requires an authenticated admin (call after authenticate). */
export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(unauthorized('Authentication required.'));
    return;
  }
  if (req.user.role !== 'admin') {
    next(forbidden('Admin access required.'));
    return;
  }
  next();
}