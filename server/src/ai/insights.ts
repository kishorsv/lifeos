import { query } from '../config/db.js';

/** Weekly review — aggregates the user's real last-7-days activity into a narrative. */
export async function weeklyReview(userId: string) {
  const [tasks, habits, goals, projects, activity] = await Promise.all([
    query(`SELECT COUNT(*) FILTER (WHERE completed_at >= now() - interval '7 days')::int AS done,
                  COUNT(*) FILTER (WHERE created_at >= now() - interval '7 days')::int AS created
           FROM tasks WHERE user_id=$1`, [userId]),
    query(`SELECT COALESCE(SUM(CASE WHEN done THEN 1 ELSE 0 END),0)::int AS done, COUNT(*)::int AS total
           FROM habit_logs WHERE user_id=$1 AND log_date >= CURRENT_DATE - 6`, [userId]),
    query(`SELECT title, progress, status FROM goals WHERE user_id=$1
             AND status IN ('active','planning') ORDER BY updated_at DESC LIMIT 3`, [userId]),
    query(`SELECT name, progress FROM projects WHERE user_id=$1 AND status='active'
           ORDER BY updated_at DESC LIMIT 3`, [userId]),
    query(`SELECT COUNT(*)::int AS events FROM user_activity
           WHERE user_id=$1 AND created_at >= now() - interval '7 days'`, [userId]),
  ]);
  const t = tasks.rows[0];
  const habitPct = habits.rows[0].total === 0 ? null : Math.round((habits.rows[0].done / habits.rows[0].total) * 100);
  const parts: string[] = [];
  parts.push(`This week you completed **${t.done}** task${t.done === 1 ? '' : 's'} and created ${t.created}.`);
  if (habitPct !== null) parts.push(`Habit consistency: **${habitPct}%** of logged check-ins over the last 7 days.`);
  else parts.push('No habits logged yet — a small daily habit is a great place to start.');
  if (goals.rows.length > 0) {
    parts.push(`Goal momentum: ${goals.rows.map((g: any) => `“${g.title}” at ${g.progress}%`).join(', ')}.`);
  }
  if (projects.rows.length > 0) {
    parts.push(`Active projects: ${projects.rows.map((p: any) => `“${p.name}” ${p.progress}%`).join(', ')}.`);
  }
  parts.push(`${activity.rows[0].events} recorded actions in LifeOS this week.`);
  return {
    stats: { tasksDone: t.done, tasksCreated: t.created, habitPercent: habitPct, activityEvents: activity.rows[0].events },
    goals: goals.rows,
    projects: projects.rows,
    narrative: parts.join('\n\n'),
  };
}

const estimate = (title: string): number => {
  const words = title.split(/\s+/).length;
  return Math.min(120, Math.max(20, words * 6 + 18));
};

export interface Blueprint {
  goal: { title: string; description: string; category: string; priority: string; targetDate: string | null; why: string };
  milestones: { title: string; dueDate: string | null }[];
  project: { name: string; description: string };
  tasks: { title: string; estimateMinutes: number; priority: string }[];
  habits: { name: string; frequency: 'daily' | 'weekly'; targetPerWeek: number }[];
}

/** Goal Engine: "I want to build my portfolio in 30 days" → structured, editable plan. */
export function goalBlueprint(title: string, days: number, category = 'personal'): Blueprint {
  const span = Math.max(7, Math.min(365, days || 30));
  const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const quarter = Math.floor(span / 4);
  const clean = title.trim().replace(/^i want to\s+/i, '').replace(/\.$/, '');
  const cap = clean.charAt(0).toUpperCase() + clean.slice(1);
  const mk = (t: string, p: string) => ({ title: t, estimateMinutes: estimate(t), priority: p });
  return {
    goal: {
      title: cap,
      description: `Achieve: ${cap}. Auto-generated plan — edit anything before applying.`,
      category, priority: 'high',
      targetDate: day(span), why: 'Defined when creating this goal.',
    },
    milestones: [
      { title: `Phase 1 — Foundation & research`, dueDate: day(quarter) },
      { title: `Phase 2 — Core build-out`, dueDate: day(quarter * 2) },
      { title: `Phase 3 — Refinement & feedback`, dueDate: day(quarter * 3) },
      { title: `Finish: ${cap} done`, dueDate: day(span) },
    ],
    project: { name: cap, description: `Main project created for the goal “${cap}”.` },
    tasks: [
      mk(`Define success criteria for ${cap}`, 'high'),
      mk(`Research & gather resources`, 'high'),
      mk(`Draft first version / first deliverable`, 'high'),
      mk(`Review progress & adjust plan`, 'medium'),
      mk(`Final push & wrap-up`, 'high'),
    ],
    habits: [{ name: `Work on ${cap} (30 min)`, frequency: 'daily', targetPerWeek: 5 }],
  };
}

/** Idea → Reality: convert an idea into staged, editable steps. */
export function ideaBlueprint(title: string) {
  const clean = title.trim().replace(/^i want to\s+/i, '').replace(/\.$/, '');
  const cap = clean.charAt(0).toUpperCase() + clean.slice(1);
  const mk = (t: string, p: string) => ({ title: t, estimateMinutes: estimate(t), priority: p });
  return {
    stages: [
      { stage: 'researching', title: `Research ${cap} — landscape, competitors, prior art` },
      { stage: 'validating', title: `Validate ${cap} — talk to 3 potential users` },
      { stage: 'building', title: `Build a minimal MVP of ${cap}` },
    ],
    tasks: [
      mk(`Spend 45 min researching ${cap}`, 'high'),
      mk('Write a one-paragraph problem statement', 'medium'),
      mk('Identify the smallest testable version', 'high'),
      mk('Show it to one real person & collect feedback', 'high'),
    ],
  };
}

export interface ScenarioResult {
  scenario: string;
  current: { label: string; value: string };
  alternative: { label: string; value: string };
  insight: string;
}

/** What-If Simulator — transparent arithmetic on the user's real data, always labeled as estimates. */
export async function whatIf(userId: string, scenario: string): Promise<ScenarioResult | { error: string }> {
  const s = scenario.toLowerCase();
  const hours = (() => {
    const m = s.match(/(\d+(?:\.\d+)?)\s*(?:h|hour|hours|hr)/);
    return m ? parseFloat(m[1]) : null;
  })();
  const pct = (() => {
    const m = s.match(/(\d+)\s*%/);
    return m ? parseInt(m[1], 10) : null;
  })();

  const remaining = await query(
    `SELECT COUNT(*)::int AS tasks, COALESCE(SUM(COALESCE(estimate_minutes,45)),0)::int AS minutes
     FROM tasks WHERE user_id=$1 AND status IN ('todo','in_progress')`, [userId],
  );
  const remTasks = remaining.rows[0].tasks as number;
  const remMinutes = remaining.rows[0].minutes as number;

  if (hours !== null) {
    const perDay = Math.round(hours * 60);
    const days = Math.ceil(remMinutes / Math.max(perDay, 15));
    const finish = new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
    return {
      scenario,
      current: { label: 'At your recent pace', value: `${remTasks} open tasks · ~${Math.round(remMinutes / 60)}h of estimated work remaining` },
      alternative: { label: `Working ${hours}h/day`, value: `~${days} days → finish around ${finish}` },
      insight: `ESTIMATE — assumes ${hours}h of focused LifeOS work every day. Real weeks have interruptions; treat this as a planning aid, not a promise.`,
    };
  }
  if (pct !== null) {
    const doneBy = Math.round((remTasks * pct) / 100);
    return {
      scenario,
      current: { label: 'Open tasks', value: `${remTasks}` },
      alternative: { label: `Completing ${pct}%`, value: `${doneBy} of ${remTasks} tasks done → strong weekly momentum` },
      insight: 'ESTIMATE — completion rate × current workload. Your Life Score tasks dimension responds to weekly completions.',
    };
  }
  return { error: 'Try a scenario like "What if I work 2 hours every day?" or "What if I complete 80% of my tasks?"' };
}
