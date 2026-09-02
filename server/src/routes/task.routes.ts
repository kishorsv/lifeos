import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/task.controller.js';
import { taskCreateSchema, taskParamsSchema, taskUpdateSchema } from '../schemas/index.js';

const router = Router();
router.use(authenticate);

router.get('/', c.listTasks);
router.post('/', validate(taskCreateSchema), c.createTask);
router.get('/:id', validate(taskParamsSchema, 'params'), c.getTask);
router.patch('/:id', validate(taskParamsSchema, 'params'), validate(taskUpdateSchema), c.updateTask);
router.delete('/:id', validate(taskParamsSchema, 'params'), c.deleteTask);

export default router;