import { query } from '../config/db.js';
import { nextBestActions, type ScoredTask } from './brain.js';

export interface ReplanSuggestion {
  taskId: string;
  title: string;
  action: 'reschedule' | 'split' | 'deprioritize';
  suggestion: string;
  recommendedDate?: string;
}

/** Automatic Replanner: what to do with missed work — never silently overdue. */
export async function replanSuggestions(userId: string): Promise<{ suggestions: ReplanSuggestion[]; summary: string }> {
  const overdue = await query(
    `SELECT id, title, priority, due_date, estimate_minutes
     FROM tasks WHERE user_id=$1 AND status IN ('todo','in_progress') AND due_date < now()
     ORDER BY due_date ASC LIMIT 10`,
    [userId],
  );
  const suggestions: ReplanSuggestion[] = [];
  let dayOffset = 0;
  let placedToday = 0;
  for (const t of overdue.rows) {
    if (t.estimate_minutes && t.estimate_minutes > 90) {
      suggestions.push({
        taskId: t.id, title: t.title, action: 'split',
        suggestion: `“${t.title}” is a ${t.estimate_minutes}-minute task — split it into 2–3 smaller tasks so it stops rolling over.`,
      });
      continue;
    }
    // Spread across coming days: max 3 reschedules per day (leave flexibility).
    if (placedToday >= 3) { dayOffset += 1; placedToday = 0; }
    const rec = new Date(Date.now() + (dayOffset + 1) * 86_400_000);
    suggestions.push({
      taskId: t.id, title: t.title, action: 'reschedule',
      suggestion: `Move “${t.title}” to ${rec.toLocaleDateString('en-US', { weekday: 'long' })} — it's overdue.`,
      recommendedDate: rec.toISOString().slice(0, 10),
    });
    placedToday += 1;
  }
  const summary = suggestions.length === 0
    ? 'Nothing is overdue — your schedule is clean.'
    : `You have ${suggestions.length} unfinished task${suggestions.length === 1 ? '' : 's'} past due. Review these recommendations and confirm the changes you want.`;
  return { suggestions, summary };
}

export interface PlanBlock {
  start: string; end: string; kind: 'task' | 'event' | 'habit' | 'break';
  title: string; taskId?: string; estimateMinutes?: number;
}

export interface DayPlan {
  date: string;
  blocks: PlanBlock[];
  loadMinutes: number;
  overload: boolean;
  note: string;
}

/** Smart Day Planner: realistic schedule — never minute-by-minute, always flexible. */
export async function planDay(userId: string, date?: string): Promise<DayPlan> {
  const day = date ?? new Date().toISOString().slice(0, 10);
  const [top, events, habits] = await Promise.all([
    nextBestActions(userId, 6),
    query(`SELECT title, starts_at, ends_at, kind FROM calendar_events
           WHERE user_id=$1 AND starts_at::date = $2::date ORDER BY starts_at`, [userId, day]),
    query(`SELECT h.name FROM habits h WHERE h.user_id=$1 AND NOT h.archived AND NOT EXISTS (
             SELECT 1 FROM habit_logs l WHERE l.habit_id=h.id AND l.log_date=$2::date AND l.done) LIMIT 3`, [userId, day]),
  ]);

  const blocks: PlanBlock[] = [];
  const busy: { s: number; e: number }[] = events.rows.map((e) => {
    const s = new Date(e.starts_at);
    const en = e.ends_at ? new Date(e.ends_at) : new Date(s.getTime() + 3_600_000);
    return { s: s.getHours() * 60 + s.getMinutes(), e: en.getHours() * 60 + en.getMinutes() };
  });
  for (const e of events.rows) {
    const s = new Date(e.starts_at);
    const en = e.ends_at ? new Date(e.ends_at) : new Date(s.getTime() + 3_600_000);
    blocks.push({
      start: `${String(s.getHours()).padStart(2, '0')}:${String(s.getMinutes()).padStart(2, '0')}`,
      end: `${String(en.getHours()).padStart(2, '0')}:${String(en.getMinutes()).padStart(2, '0')}`,
      kind: 'event', title: e.title,
    });
  }

  const fmt = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  let cursor = 9 * 60; // 09:00 start; nothing scheduled past 18:00 → flexibility
  const endOfDay = 18 * 60;

  for (const task of top as ScoredTask[]) {
    if (cursor >= endOfDay) break;
    const dur = Math.min(Math.max(task.estimateMinutes ?? 45, 25), 90);
    for (const b of busy) if (cursor < b.e && cursor + dur > b.s) cursor = b.e;
    if (cursor + dur > endOfDay) break;
    blocks.push({ start: fmt(cursor), end: fmt(cursor + dur), kind: 'task', title: task.title, taskId: task.id, estimateMinutes: dur });
    cursor += dur;
    if (cursor + 10 <= endOfDay) {
      blocks.push({ start: fmt(cursor), end: fmt(cursor + 10), kind: 'break', title: 'Break' });
      cursor += 10;
    }
  }
  for (const h of habits.rows) {
    if (cursor + 15 > endOfDay) break;
    blocks.push({ start: fmt(cursor), end: fmt(cursor + 15), kind: 'habit', title: `Habit: ${h.name}` });
    cursor += 15;
  }
  blocks.sort((a, b) => a.start.localeCompare(b.start));
  const taskMinutes = blocks.filter((b) => b.kind === 'task').reduce((a, b) => a + (b.estimateMinutes ?? 0), 0);
  const eventMinutes = blocks.filter((b) => b.kind === 'event').length * 60;
  const load = taskMinutes + eventMinutes;
  const overload = load > 8 * 60;
  return {
    date: day,
    blocks,
    loadMinutes: load,
    overload,
    note: overload
      ? 'This plan looks heavy — consider moving lower-priority tasks to another day.'
      : 'Left intentionally flexible after 18:00 — space to breathe, not a minute-by-minute prison.',
  };
}
