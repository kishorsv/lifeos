import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../config/db.js';
import { notFound } from '../utils/errors.js';
import { logActivity } from './activity.model.js';

/**
 * Generic, ownership-scoped CRUD factory.
 * Every handler enforces user_id scoping — resource isolation is not optional.
 * camelCase body keys map to snake_case columns via the provided `fields` map.
 */
export interface EntitySpec {
  table: string;
  fields: Record<string, string>;          // bodyKey -> column
  searchColumns?: string[];                // ILIKE targets for list `q`
  orderBy?: string;                        // default: created_at DESC
  activityType?: string;                   // e.g. 'goal'
}

const toSnake = (fields: Record<string, string>, body: Record<string, unknown>) =>
  Object.keys(body).filter((k) => k in fields && body[k] !== undefined);

export function makeCrud(spec: EntitySpec) {
  const cols = (alias = '') => Object.values(spec.fields).map((c) => `${alias}${c}`).join(', ');
  const camelKeys = Object.keys(spec.fields);

  const mapRow = (row: Record<string, any>) => {
    const out: Record<string, unknown> = { id: row.id, userId: row.user_id, createdAt: row.created_at, updatedAt: row.updated_at };
    for (const [camel, snake] of Object.entries(spec.fields)) {
      out[camel] = row[snake] ?? null;
    }
    return out;
  };

  const list = asyncHandler(async (req: Request, res: Response) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const where = ['user_id = $1'];
    const params: unknown[] = [req.user!.id];
    if (q && spec.searchColumns?.length) {
      params.push(`%${q}%`);
      where.push(`(${spec.searchColumns.map((c) => `${c} ILIKE $${params.length}`).join(' OR ')})`);
    }
    // optional exact-match filters, e.g. ?goalId=... ?status=active
    for (const key of ['goalId', 'projectId', 'personId', 'status', 'stage', 'kind', 'type', 'category']) {
      const v = req.query[key];
      if (typeof v === 'string' && v && v !== 'all') {
        params.push(v);
        where.push(`${spec.fields[key] ?? key.replace(/[A-Z]/g, (m) => '_' + m.toLowerCase())} = $${params.length}`);
      }
    }
    const rows = await query(
      `SELECT id, user_id, ${cols()}, created_at${spec.table === 'habit_logs' || spec.table === 'interactions' || spec.table === 'transactions' || spec.table === 'reminders' || spec.table === 'milestones' || spec.table === 'achievements' ? '' : ', updated_at'}
       FROM ${spec.table} WHERE ${where.join(' AND ')}
       ORDER BY ${spec.orderBy ?? 'created_at DESC'} LIMIT 200`,
      params,
    );
    res.json({ items: rows.rows.map(mapRow) });
  });

  const getOne = asyncHandler(async (req: Request, res: Response) => {
    const rows = await query(
      `SELECT id, user_id, ${cols()}, created_at${spec.table.includes('habit') || spec.table === 'interactions' || spec.table === 'transactions' || spec.table === 'reminders' || spec.table === 'milestones' || spec.table === 'achievements' ? '' : ', updated_at'}
       FROM ${spec.table} WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user!.id],
    );
    if (!rows.rows[0]) throw notFound('Not found.');
    res.json({ item: mapRow(rows.rows[0]) });
  });

  const create = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const keys = toSnake(spec.fields, body);
    if (keys.length === 0) throw notFound('Nothing to create.');
    const snakeCols = keys.map((k) => spec.fields[k]);
    const placeholders = keys.map((_, i) => `$${i + 2}`);
    const rows = await query(
      `INSERT INTO ${spec.table} (user_id, ${snakeCols.join(', ')})
       VALUES ($1, ${placeholders.join(', ')}) RETURNING id`,
      [req.user!.id, ...keys.map((k) => body[k])],
    );
    if (spec.activityType) {
      await logActivity(req.user!.id, `${spec.activityType}.created`, {
        title: String(body.title ?? body.name ?? body.decision ?? ''),
      });
    }
    const fetched = await query(`SELECT * FROM ${spec.table} WHERE id = $1`, [rows.rows[0].id]);
    res.status(201).json({ item: mapRow(fetched.rows[0]) });
  });

  const update = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const keys = toSnake(spec.fields, body);
    if (keys.length === 0) throw notFound('No changes to apply.');
    const existing = await query(`SELECT id FROM ${spec.table} WHERE id = $1 AND user_id = $2`, [req.params.id, req.user!.id]);
    if (!existing.rows[0]) throw notFound('Not found.');
    const setParts = keys.map((k, i) => `${spec.fields[k]} = $${i + 3}`);
    const rows = await query(
      `UPDATE ${spec.table} SET ${setParts.join(', ')} WHERE id = $1 AND user_id = $2 RETURNING id`,
      [req.params.id, req.user!.id, ...keys.map((k) => body[k])],
    );
    if (spec.activityType) await logActivity(req.user!.id, `${spec.activityType}.updated`, { id: rows.rows[0].id });
    const fetched = await query(`SELECT * FROM ${spec.table} WHERE id = $1`, [rows.rows[0].id]);
    res.json({ item: mapRow(fetched.rows[0]) });
  });

  const remove = asyncHandler(async (req: Request, res: Response) => {
    const result = await query(`DELETE FROM ${spec.table} WHERE id = $1 AND user_id = $2 RETURNING id`, [
      req.params.id, req.user!.id,
    ]);
    if (!result.rows[0]) throw notFound('Not found.');
    if (spec.activityType) await logActivity(req.user!.id, `${spec.activityType}.deleted`, { id: req.params.id });
    res.json({ success: true });
  });

  return { list, getOne, create, update, remove, mapRow, camelKeys };
}
