// Augment Express.Request with the authenticated user.
import 'express';

declare global {
  namespace Express {
    interface Request {
      user?: { id: string; role: string };
    }
  }
}

export type AuthedRequest = Express.Request & { user: { id: string; role: string } };

export {};
