import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/notification.controller.js';
import { idParamsSchema } from '../schemas/index.js';

const router = Router();
router.use(authenticate);

router.get('/', c.listNotifications);
router.patch('/read-all', c.markAllRead);
router.patch('/:id/read', validate(idParamsSchema, 'params'), c.markRead);
router.delete('/:id', validate(idParamsSchema, 'params'), c.deleteNotification);

export default router;