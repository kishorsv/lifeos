import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { makeCrud } from '../models/crud.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../config/db.js';
import { notFound } from '../utils/errors.js';
import { logActivity } from '../models/activity.model.js';
import {
  goalCreateSchema, goalUpdateSchema, projectCreateSchema, projectUpdateSchema,
  milestoneCreateSchema, milestoneUpdateSchema, habitCreateSchema, habitUpdateSchema, habitLogSchema,
  eventCreateSchema, eventUpdateSchema, noteCreateSchema, noteUpdateSchema,
  ideaCreateSchema, ideaUpdateSchema, personCreateSchema, personUpdateSchema, interactionCreateSchema,
} from '../schemas/v3.js';

const router = Router();
router.use(authenticate);

function crudRoutes(
  table: string, fields: Record<string, string>, createSchema: any, updateSchema: any,
  opts?: { searchColumns?: string[]; orderBy?: string; activityType?: string },
) {
  const r = Router();
  const c = makeCrud({ table, fields, ...opts });
  r.get('/', c.list);
  r.get('/:id', c.getOne);
  r.post('/', validate(createSchema), c.create);
  r.patch('/:id', validate(updateSchema), c.update);
  r.delete('/:id', c.remove);
  return r;
}

// Goals / milestones / projects ------------------------------------------------
router.use('/goals', crudRoutes('goals', {
  title: 'title', description: 'description', category: 'category', status: 'status',
  priority: 'priority', progress: 'progress', targetDate: 'target_date', why: 'why',
}, goalCreateSchema, goalUpdateSchema, { searchColumns: ['title', 'description'], activityType: 'goal' }));

router.use('/milestones', crudRoutes('milestones', {
  goalId: 'goal_id', title: 'title', dueDate: 'due_date', done: 'done', position: 'position',
}, milestoneCreateSchema, milestoneUpdateSchema, { orderBy: 'position ASC, created_at ASC' }));

router.use('/projects', crudRoutes('projects', {
  goalId: 'goal_id', name: 'name', description: 'description', status: 'status',
  progress: 'progress', dueDate: 'due_date',
}, projectCreateSchema, projectUpdateSchema, { searchColumns: ['name', 'description'], activityType: 'project' }));

// Habits + check-ins -----------------------------------------------------------
router.use('/habits', crudRoutes('habits', {
  name: 'name', description: 'description', frequency: 'frequency',
  targetPerWeek: 'target_per_week', color: 'color', archived: 'archived',
}, habitCreateSchema, habitUpdateSchema, { searchColumns: ['name'], activityType: 'habit' }));

const habitExtra = Router();
habitExtra.post('/:id/checkin', validate(habitLogSchema), asyncHandler(async (req, res) => {
  const owned = await query(`SELECT id FROM habits WHERE id=$1 AND user_id=$2`, [req.params.id, req.user!.id]);
  if (!owned.rows[0]) throw notFound('Habit not found.');
  const b = req.body as { logDate: string; done: boolean; note: string };
  await query(
    `INSERT INTO habit_logs (user_id, habit_id, log_date, done, note)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (habit_id, log_date) DO UPDATE SET done = EXCLUDED.done, note = EXCLUDED.note`,
    [req.user!.id, req.params.id, b.logDate, b.done, b.note ?? ''],
  );
  await logActivity(req.user!.id, 'habit.checkin', { date: b.logDate, done: b.done });
  res.json({ success: true });
}));
habitExtra.get('/:id/logs', asyncHandler(async (req, res) => {
  const owned = await query(`SELECT id FROM habits WHERE id=$1 AND user_id=$2`, [req.params.id, req.user!.id]);
  if (!owned.rows[0]) throw notFound('Habit not found.');
  const rows = await query(
    `SELECT log_date, done, note FROM habit_logs WHERE habit_id=$1 AND user_id=$2
     ORDER BY log_date DESC LIMIT 120`, [req.params.id, req.user!.id],
  );
  res.json({ logs: rows.rows });
}));
router.use('/habits', habitExtra);

// Calendar / notes / ideas / people --------------------------------------------
router.use('/calendar', crudRoutes('calendar_events', {
  title: 'title', startsAt: 'starts_at', endsAt: 'ends_at', allDay: 'all_day',
  kind: 'kind', location: 'location', notes: 'notes',
}, eventCreateSchema, eventUpdateSchema, { orderBy: 'starts_at ASC' }));

router.use('/notes', crudRoutes('notes', {
  title: 'title', content: 'content', tags: 'tags', projectId: 'project_id', pinned: 'pinned',
}, noteCreateSchema, noteUpdateSchema, { searchColumns: ['title', 'content'], activityType: 'note' }));

router.use('/ideas', crudRoutes('ideas', {
  title: 'title', content: 'content', stage: 'stage', tags: 'tags',
}, ideaCreateSchema, ideaUpdateSchema, { searchColumns: ['title', 'content'], activityType: 'idea' }));

router.use('/people', crudRoutes('people', {
  name: 'name', email: 'email', phone: 'phone', company: 'company', role: 'role',
  tags: 'tags', birthday: 'birthday', notes: 'notes', nextFollowUp: 'next_follow_up',
}, personCreateSchema, personUpdateSchema, { searchColumns: ['name', 'company', 'notes'], activityType: 'person' }));

const interactionRoutes = Router();
interactionRoutes.get('/', asyncHandler(async (req, res) => {
  const personId = typeof req.query.personId === 'string' ? req.query.personId : null;
  const params: unknown[] = [req.user!.id];
  let where = 'i.user_id = $1';
  if (personId) { params.push(personId); where += ' AND i.person_id = $2'; }
  const rows = await query(
    `SELECT i.id, i.user_id, i.person_id AS "personId", i.type, i.notes, i.occurred_at AS "occurredAt",
            p.name AS "personName"
     FROM interactions i JOIN people p ON p.id = i.person_id
     WHERE ${where} ORDER BY i.occurred_at DESC LIMIT 100`, params,
  );
  res.json({ items: rows.rows });
}));
interactionRoutes.post('/', validate(interactionCreateSchema), asyncHandler(async (req, res) => {
  const b = req.body as { personId: string; type: string; notes: string; occurredAt?: string };
  const owned = await query(`SELECT id FROM people WHERE id=$1 AND user_id=$2`, [b.personId, req.user!.id]);
  if (!owned.rows[0]) throw notFound('Person not found.');
  const rows = await query(
    `INSERT INTO interactions (user_id, person_id, type, notes, occurred_at)
     VALUES ($1,$2,$3,$4, COALESCE($5::timestamptz, now())) RETURNING id`,
    [req.user!.id, b.personId, b.type, b.notes, b.occurredAt ?? null],
  );
  await logActivity(req.user!.id, 'person.interaction', { type: b.type });
  res.status(201).json({ item: { id: rows.rows[0].id } });
}));
router.use('/interactions', interactionRoutes);

export default router;
