import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { query } from '../config/db.js';

export const getAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const days = Math.min(Math.max(parseInt(String(req.query.days ?? '30'), 10) || 30, 7), 90);

  const [pipeline, tasks, activity, signups] = await Promise.all([
    query(
      `SELECT status, COUNT(*)::int AS count, COALESCE(SUM(deal_value),0)::float AS value
         FROM contacts WHERE user_id = $1 GROUP BY status`,
      [userId],
    ),
    query(
      `SELECT status, COUNT(*)::int AS count FROM tasks WHERE user_id = $1 GROUP BY status`,
      [userId],
    ),
    query(
      `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
         FROM user_activity
        WHERE user_id = $1 AND created_at >= now() - ($2 || ' days')::interval
        GROUP BY day ORDER BY day ASC`,
      [userId, days],
    ),
    query(
      `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
         FROM contacts
        WHERE user_id = $1 AND created_at >= now() - ($2 || ' days')::interval
        GROUP BY day ORDER BY day ASC`,
      [userId, days],
    ),
  ]);

  const statusMap = (rows: { status: string; count: number }[]) =>
    rows.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.status]: r.count }), {});

  res.json({
    pipeline: statusMap(pipeline.rows as never),
    pipelineValue: (pipeline.rows as never as { status: string; value: number }[])
      .filter((r) => r.status !== 'lost')
      .reduce((s, r) => s + r.value, 0),
    tasks: statusMap(tasks.rows as never),
    activitySeries: activity.rows,
    signupsSeries: signups.rows,
    totals: {
      contacts: await count(query, 'contacts', userId),
      tasks: await count(query, 'tasks', userId),
      openDeals: (pipeline.rows as never as { status: string; count: number }[])
        .filter((r) => !['won', 'lost'].includes(r.status))
        .reduce((s, r) => s + r.count, 0),
    },
  });
});

async function count(queryFn: typeof query, table: string, userId: string): Promise<number> {
  const res = await queryFn(`SELECT COUNT(*)::int AS c FROM ${table} WHERE user_id = $1`, [userId]);
  return res.rows[0].c;
}
