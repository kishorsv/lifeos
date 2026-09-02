import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as c from '../controllers/activity.controller.js';

const router = Router();
router.use(authenticate);
router.get('/', c.getActivity);

export default router;