import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as c from '../controllers/analytics.controller.js';

const router = Router();
router.use(authenticate);
router.get('/', c.getAnalytics);

export default router;