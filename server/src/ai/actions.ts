import { query } from '../config/db.js';
import { logActivity } from '../models/activity.model.js';
import { notFound } from '../utils/errors.js';

/**
 * AI Action Engine — the ONLY way the copilot changes data.
 * Actions are structured, server-validated, ownership-checked, and logged.
 * Destructive / important ones require explicit user confirmation first.
 */

export type ActionType =
  | 'CREATE_TASK' | 'UPDATE_TASK' | 'RESCHEDULE_TASKS'
  | 'CREATE_PROJECT' | 'CREATE_GOAL' | 'CREATE_HABIT'
  | 'CREATE_EVENT' | 'CREATE_NOTE' | 'CREATE_PERSON'
  | 'CREATE_REMINDER' | 'SEARCH_LIFEOS';

/** Actions that change meaningful state → client must show Confirm/Cancel. */
const CONFIRMED: ReadonlySet<string> = new Set([
  'UPDATE_TASK', 'RESCHEDULE_TASKS', 'CREATE_PROJECT', 'CREATE_GOAL',
  'CREATE_HABIT', 'CREATE_EVENT', 'CREATE_PERSON', 'CREATE_REMINDER',
]);

export interface CopilotAction {
  type: ActionType;
  params: Record<string, any>;
  requiresConfirmation?: boolean;
}

export function decorate(action: CopilotAction): CopilotAction {
  return { ...action, requiresConfirmation: CONFIRMED.has(action.type) };
}

/** Structured actions arrive here after user confirmation. */
export async function executeAction(userId: string, action: CopilotAction): Promise<{ result: string; refId?: string }> {
  const p = action.params ?? {};
  switch (action.type) {
    case 'CREATE_TASK': {
      if (!p.title) throw notFound('A task needs a title.');
      const r = await query(
        `INSERT INTO tasks (user_id, title, priority, due_date, estimate_minutes, goal_id, project_id)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [userId, String(p.title).slice(0, 160), p.priority ?? 'medium',
         p.dueDate ?? null, p.estimateMinutes ?? null, p.goalId ?? null, p.projectId ?? null],
      );
      await logActivity(userId, 'ai.task_created', { title: p.title });
      return { result: `Created task “${p.title}”.`, refId: r.rows[0].id };
    }
    case 'UPDATE_TASK': {
      if (!p.taskId) throw notFound('Which task should I update?');
      const own = await query(`SELECT id FROM tasks WHERE id=$1 AND user_id=$2`, [p.taskId, userId]);
      if (!own.rows[0]) throw notFound('Task not found in your workspace.');
      const done = p.status === 'done';
      const r = await query(
        `UPDATE tasks SET status=$3, completed_at=${done ? 'now()' : 'NULL'} WHERE id=$1 AND user_id=$2 RETURNING id`,
        [p.taskId, userId, done ? 'done' : p.status ?? 'todo'],
      );
      await logActivity(userId, 'ai.task_updated', { taskId: p.taskId, status: p.status });
      return { result: `Task ${done ? 'marked done ✓' : 'updated'}.`, refId: r.rows[0].id };
    }
    case 'RESCHEDULE_TASKS': {
      const ids: string[] = Array.isArray(p.taskIds) ? p.taskIds : [];
      if (ids.length === 0) throw notFound('No tasks selected to reschedule.');
      const newDate = p.date ?? new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
      const r = await query(
        `UPDATE tasks SET due_date = ($3::date + CURRENT_TIME)
         WHERE id = ANY($2::uuid[]) AND user_id=$1 RETURNING id`,
        [userId, ids, newDate],
      );
      await logActivity(userId, 'ai.tasks_rescheduled', { count: r.rows.length, date: newDate });
      return { result: `Moved ${r.rows.length} task${r.rows.length === 1 ? '' : 's'} to ${newDate}.` };
    }
    case 'CREATE_PROJECT': {
      if (!p.name) throw notFound('A project needs a name.');
      const r = await query(
        `INSERT INTO projects (user_id, name, description, status, goal_id)
         VALUES ($1,$2,$3,'active',$4) RETURNING id`,
        [userId, String(p.name).slice(0, 140), p.description ?? null, p.goalId ?? null],
      );
      await logActivity(userId, 'ai.project_created', { name: p.name });
      return { result: `Created project “${p.name}”.`, refId: r.rows[0].id };
    }
    case 'CREATE_GOAL': {
      if (!p.title) throw notFound('A goal needs a title.');
      const r = await query(
        `INSERT INTO goals (user_id, title, description, category, priority, target_date, why)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [userId, String(p.title).slice(0, 160), p.description ?? null,
         p.category ?? 'personal', p.priority ?? 'high', p.targetDate ?? null, p.why ?? null],
      );
      await logActivity(userId, 'ai.goal_created', { title: p.title });
      return { result: `Created goal “${p.title}”.`, refId: r.rows[0].id };
    }
    case 'CREATE_HABIT': {
      if (!p.name) throw notFound('A habit needs a name.');
      const r = await query(
        `INSERT INTO habits (user_id, name, frequency, target_per_week)
         VALUES ($1,$2,$3,$4) RETURNING id`,
        [userId, String(p.name).slice(0, 120), p.frequency ?? 'daily', p.targetPerWeek ?? 7],
      );
      await logActivity(userId, 'ai.habit_created', { name: p.name });
      return { result: `Created habit “${p.name}”.`, refId: r.rows[0].id };
    }
    case 'CREATE_EVENT': {
      if (!p.title || !p.startsAt) throw notFound('An event needs a title and a start time.');
      const r = await query(
        `INSERT INTO calendar_events (user_id, title, starts_at, ends_at, kind)
         VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [userId, String(p.title).slice(0, 160), p.startsAt, p.endsAt ?? null, p.kind ?? 'event'],
      );
      await logActivity(userId, 'ai.event_created', { title: p.title });
      return { result: `Added “${p.title}” to your calendar.`, refId: r.rows[0].id };
    }
    case 'CREATE_NOTE': {
      if (!p.title) throw notFound('A note needs a title.');
      const r = await query(
        `INSERT INTO notes (user_id, title, content, tags) VALUES ($1,$2,$3,$4) RETURNING id`,
        [userId, String(p.title).slice(0, 160), p.content ?? '', p.tags ?? []],
      );
      await logActivity(userId, 'ai.note_created', { title: p.title });
      return { result: `Saved note “${p.title}”.`, refId: r.rows[0].id };
    }
    case 'CREATE_PERSON': {
      if (!p.name) throw notFound('A person needs a name.');
      const r = await query(
        `INSERT INTO people (user_id, name, company, role, tags) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
        [userId, String(p.name).slice(0, 120), p.company ?? null, p.role ?? null, p.tags ?? []],
      );
      await logActivity(userId, 'ai.person_created', { name: p.name });
      return { result: `Added ${p.name} to your CRM.`, refId: r.rows[0].id };
    }
    case 'CREATE_REMINDER': {
      if (!p.title || !p.remindAt) throw notFound('A reminder needs a title and time.');
      const r = await query(
        `INSERT INTO reminders (user_id, title, remind_at) VALUES ($1,$2,$3) RETURNING id`,
        [userId, String(p.title).slice(0, 160), p.remindAt],
      );
      await logActivity(userId, 'ai.reminder_created', { title: p.title });
      return { result: `Reminder set for ${new Date(p.remindAt).toLocaleString()}.`, refId: r.rows[0].id };
    }
    case 'SEARCH_LIFEOS':
      return { result: p.hint ?? 'Showing search results.' };
    default:
      throw notFound('Unknown action type.');
  }
}
