import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../config/db.js';
import { notFound } from '../utils/errors.js';
import { logActivity } from '../models/activity.model.js';
import type { Task } from '../types/entities.js';

const TASK_COLS = `t.id, t.user_id, t.contact_id, t.title, t.description, t.status, t.priority,
  t.due_date, t.completed_at, t.created_at, t.updated_at,
  CONCAT(c.first_name, ' ', COALESCE(c.last_name, '')) AS contact_name`;

function mapRow(row: Record<string, any>): Task {
  return {
    id: row.id,
    userId: row.user_id,
    contactId: row.contact_id,
    title: row.title,
    description: row.description ?? '',
    status: row.status,
    priority: row.priority,
    dueDate: row.due_date,
    completedAt: row.completed_at,
    contactName: row.contact_name?.trim() || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const listTasks = asyncHandler(async (req: Request, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : null;
  const where = ['t.user_id = $1'];
  const params: unknown[] = [req.user!.id];
  if (status && status !== 'all') {
    params.push(status);
    where.push(`t.status = $${params.length}`);
  }
  const rows = await query(
    `SELECT ${TASK_COLS} FROM tasks t
     LEFT JOIN contacts c ON c.id = t.contact_id
     WHERE ${where.join(' AND ')}
     ORDER BY (t.status = 'done') ASC, t.due_date ASC NULLS LAST, t.created_at DESC`,
    params,
  );
  res.json({ tasks: rows.rows.map(mapRow) });
});

export const getTask = asyncHandler(async (req: Request, res: Response) => {
  const rows = await query(
    `SELECT ${TASK_COLS} FROM tasks t LEFT JOIN contacts c ON c.id = t.contact_id
      WHERE t.id = $1 AND t.user_id = $2`,
    [req.params.id, req.user!.id],
  );
  if (!rows.rows[0]) throw notFound('Task not found.');
  res.json({ task: mapRow(rows.rows[0]) });
});

export const createTask = asyncHandler(async (req: Request, res: Response) => {
  const b = req.body as Record<string, any>;
  const rows = await query(
    `INSERT INTO tasks (user_id, contact_id, title, description, status, priority, due_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [req.user!.id, b.contactId ?? null, b.title, b.description, b.status, b.priority, b.dueDate ?? null],
  );
  await logActivity(req.user!.id, 'task.created', { title: b.title });
  const fetched = await query(
    `SELECT ${TASK_COLS} FROM tasks t LEFT JOIN contacts c ON c.id = t.contact_id WHERE t.id = $1`,
    [rows.rows[0].id],
  );
  res.status(201).json({ task: mapRow(fetched.rows[0]) });
});

export const updateTask = asyncHandler(async (req: Request, res: Response) => {
  const existing = await query(`SELECT id FROM tasks WHERE id = $1 AND user_id = $2`, [req.params.id, req.user!.id]);
  if (!existing.rows[0]) throw notFound('Task not found.');

  const b = req.body as Record<string, any>;
  const columnMap: Record<string, string> = {
    title: 'title',
    description: 'description',
    status: 'status',
    priority: 'priority',
    dueDate: 'due_date',
    contactId: 'contact_id',
  };
  const keys = Object.keys(b).filter((k) => k in columnMap && b[k] !== undefined);
  const completedAtExpr = b.status === 'done' ? `completed_at = now()` : b.status && b.status !== 'done' ? `completed_at = NULL` : '';
  const setParts = keys.map((k, i) => `${columnMap[k]} = $${i + 3}`);
  if (completedAtExpr) setParts.push(completedAtExpr);
  if (setParts.length === 0) throw notFound('No changes to apply.');

  const rows = await query(
    `UPDATE tasks SET ${setParts.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING id`,
    [req.params.id, req.user!.id, ...keys.map((k) => b[k])],
  );
  await logActivity(req.user!.id, 'task.updated', { id: req.params.id, status: b.status });
  const fetched = await query(
    `SELECT ${TASK_COLS} FROM tasks t LEFT JOIN contacts c ON c.id = t.contact_id WHERE t.id = $1`,
    [rows.rows[0].id],
  );
  res.json({ task: mapRow(fetched.rows[0]) });
});

export const deleteTask = asyncHandler(async (req: Request, res: Response) => {
  const result = await query(`DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING id`, [
    req.params.id,
    req.user!.id,
  ]);
  if (!result.rows[0]) throw notFound('Task not found.');
  await logActivity(req.user!.id, 'task.deleted', { id: req.params.id });
  res.json({ success: true });
});