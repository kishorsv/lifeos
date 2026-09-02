import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as c from '../controllers/contact.controller.js';
import { contactCreateSchema, contactParamsSchema, contactUpdateSchema } from '../schemas/index.js';

const router = Router();
router.use(authenticate);

router.get('/', c.listContacts);
router.get('/pipeline/summary', c.pipelineSummary);
router.post('/', validate(contactCreateSchema), c.createContact);
router.get('/:id', validate(contactParamsSchema, 'params'), c.getContact);
router.patch('/:id', validate(contactParamsSchema, 'params'), validate(contactUpdateSchema), c.updateContact);
router.delete('/:id', validate(contactParamsSchema, 'params'), c.deleteContact);

export default router;