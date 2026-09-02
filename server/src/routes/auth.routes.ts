import { Router } from 'express';
import { authLimiter, apiLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import * as c from '../controllers/auth.controller.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  tokenParamSchema,
} from '../schemas/index.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), c.register);
router.post('/login', authLimiter, validate(loginSchema), c.login);
router.post('/logout', c.logout);
router.post('/refresh', apiLimiter, c.refresh);
router.get('/me', authenticate, c.me);
router.post('/verify-email/:token', authLimiter, validate(tokenParamSchema, 'params'), c.verifyEmail);
router.post('/resend-verification', authLimiter, authenticate, validate(forgotPasswordSchema), c.resendVerification);
router.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), c.forgotPassword);
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), c.resetPassword);
router.post('/change-password', authenticate, validate(changePasswordSchema), c.changePassword);

// Google OAuth
router.get('/google', c.googleRedirect);
router.get('/google/callback', c.googleCallback);

export default router;