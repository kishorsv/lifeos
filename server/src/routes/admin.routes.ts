import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/admin.controller.js';
import { idParamsSchema } from '../schemas/index.js';

const router = Router();
router.use(authenticate, requireAdmin);

router.get('/stats', c.systemStats);
router.get('/users', c.listUsers);
router.get('/activity', c.globalActivity);
router.patch('/users/:id/role', validate(idParamsSchema, 'params'), c.updateUserRole);
router.delete('/users/:id', validate(idParamsSchema, 'params'), c.deleteUser);

export default router;