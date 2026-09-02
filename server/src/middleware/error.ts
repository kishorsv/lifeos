import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors.js';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Resource not found', code: 'NOT_FOUND' });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    const details = (err as AppError & { details?: unknown }).details;
    res.status(err.status).json({
      error: err.message,
      code: err.code,
      ...(details ? { details } : {}),
    });
    return;
  }
  console.error('[errorHandler]', err);
  res.status(500).json({ error: 'Internal server error', code: 'INTERNAL' });
}