import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../config/db.js';
import { notFound } from '../utils/errors.js';
import { logActivity } from '../models/activity.model.js';
import type { Contact } from '../types/entities.js';

const CONTACT_COLS = `id, user_id, first_name, last_name, email, company, role, phone,
  status, deal_value, tags, notes, created_at, updated_at`;

function mapRow(row: Record<string, any>): Contact {
  return {
    id: row.id,
    userId: row.user_id,
    firstName: row.first_name,
    lastName: row.last_name ?? '',
    email: row.email ?? '',
    company: row.company ?? '',
    role: row.role ?? '',
    phone: row.phone ?? '',
    status: row.status,
    dealValue: Number(row.deal_value),
    tags: row.tags ?? [],
    notes: row.notes ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const listContacts = asyncHandler(async (req: Request, res: Response) => {
  const { limit, offset } = req.query as { limit?: string; offset?: string };
  const status = typeof req.query.status === 'string' ? req.query.status : null;
  const search = typeof req.query.search === 'string' && req.query.search.trim() ? req.query.search.trim() : null;
  const numLimit = Math.min(parseInt(limit ?? '100', 10) || 100, 200);
  const numOffset = parseInt(offset ?? '0', 10) || 0;

  const where = [`user_id = $1`];
  const params: unknown[] = [req.user!.id];
  if (status) {
    params.push(status);
    where.push(`status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    where.push(`(first_name ILIKE $${params.length} OR last_name ILIKE $${params.length} OR email ILIKE $${params.length} OR company ILIKE $${params.length})`);
  }
  params.push(numLimit, numOffset);
  const rows = await query(
    `SELECT ${CONTACT_COLS} FROM contacts WHERE ${where.join(' AND ')}
     ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  res.json({ contacts: rows.rows.map(mapRow), count: rows.rows.length });
});

export const getContact = asyncHandler(async (req: Request, res: Response) => {
  const rows = await query(`SELECT ${CONTACT_COLS} FROM contacts WHERE id = $1 AND user_id = $2`, [
    req.params.id,
    req.user!.id,
  ]);
  if (!rows.rows[0]) throw notFound('Contact not found.');
  res.json({ contact: mapRow(rows.rows[0]) });
});

export const createContact = asyncHandler(async (req: Request, res: Response) => {
  const b = req.body as Record<string, any>;
  const rows = await query(
    `INSERT INTO contacts (user_id, first_name, last_name, email, company, role, phone, status, deal_value, tags, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING ${CONTACT_COLS}`,
    [req.user!.id, b.firstName, b.lastName, b.email || null, b.company, b.role, b.phone, b.status, b.dealValue, b.tags, b.notes],
  );
  await logActivity(req.user!.id, 'contact.created', { email: b.email });
  res.status(201).json({ contact: mapRow(rows.rows[0]) });
});

export const updateContact = asyncHandler(async (req: Request, res: Response) => {
  const existing = await query(`SELECT id FROM contacts WHERE id = $1 AND user_id = $2`, [req.params.id, req.user!.id]);
  if (!existing.rows[0]) throw notFound('Contact not found.');

  const b = req.body as Record<string, any>;
  const columnMap: Record<string, string> = {
    firstName: 'first_name',
    lastName: 'last_name',
    email: 'email',
    company: 'company',
    role: 'role',
    phone: 'phone',
    status: 'status',
    dealValue: 'deal_value',
    tags: 'tags',
    notes: 'notes',
  };
  const keys = Object.keys(b).filter((k) => k in columnMap && b[k] !== undefined);
  if (keys.length === 0) throw notFound('No changes to apply.');

  const setClause = keys.map((k, i) => `${columnMap[k]} = $${i + 3}`).join(', ');
  const rows = await query(
    `UPDATE contacts SET ${setClause} WHERE id = $1 AND user_id = $2 RETURNING ${CONTACT_COLS}`,
    [req.params.id, req.user!.id, ...keys.map((k) => b[k])],
  );
  await logActivity(req.user!.id, 'contact.updated', { id: req.params.id });
  res.json({ contact: mapRow(rows.rows[0]) });
});

export const deleteContact = asyncHandler(async (req: Request, res: Response) => {
  const result = await query(`DELETE FROM contacts WHERE id = $1 AND user_id = $2 RETURNING id`, [
    req.params.id,
    req.user!.id,
  ]);
  if (!result.rows[0]) throw notFound('Contact not found.');
  await logActivity(req.user!.id, 'contact.deleted', { id: req.params.id });
  res.json({ success: true });
});

export const pipelineSummary = asyncHandler(async (_req: Request, res: Response) => {
  const rows = await query(
    `SELECT status,
            COUNT(*)::int AS count,
            COALESCE(SUM(deal_value), 0)::float AS value
       FROM contacts
      WHERE user_id = $1
      GROUP BY status`,
    [_req.user!.id],
  );
  const summary = { lead: 0, qualified: 0, proposal: 0, won: 0, lost: 0, value: 0 };
  for (const r of rows.rows) {
    summary[r.status as keyof typeof summary] = r.count;
    if (r.status !== 'lost') summary.value += r.value;
  }
  res.json({ summary });
});