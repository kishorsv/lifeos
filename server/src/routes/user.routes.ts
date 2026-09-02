import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/user.controller.js';
import { updateProfileSchema, updateSettingsSchema } from '../schemas/index.js';

const router = Router();
router.use(authenticate);

router.get('/profile', c.getProfile);
router.patch('/profile', validate(updateProfileSchema), c.updateProfile);
router.patch('/settings', validate(updateSettingsSchema), c.updateSettings);

export default router;