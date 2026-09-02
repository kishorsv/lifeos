import { query } from '../config/db.js';

/**
 * LifeOS Brain — deterministic intelligence computed from the user's own data.
 * Every number here comes from real database rows; nothing is mocked.
 */

export interface LifeScore {
  overall: number;
  dimensions: { goals: number; tasks: number; habits: number; projects: number; focus: number; organization: number };
  weeklyTrend: { day: string; completed: number }[];
  disclaimer: string;
}

const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(n)));

export async function computeLifeScore(userId: string): Promise<LifeScore> {
  const [goals, tasks, habits, projects, focus, org, trend] = await Promise.all([
    query(`SELECT COALESCE(AVG(progress),0)::int AS avg_progress, COUNT(*)::int AS active
           FROM goals WHERE user_id=$1 AND status IN ('planning','active')`, [userId]),
    query(`SELECT
             COUNT(*) FILTER (WHERE completed_at >= now() - interval '7 days')::int AS done_7d,
             COUNT(*) FILTER (WHERE status='todo' AND due_date < now())::int AS overdue
           FROM tasks WHERE user_id=$1`, [userId]),
    query(`SELECT
             COALESCE(SUM(CASE WHEN done THEN 1 ELSE 0 END),0)::int AS done,
             COUNT(*)::int AS total
           FROM habit_logs
           WHERE user_id=$1 AND log_date >= CURRENT_DATE - 6`, [userId]),
    query(`SELECT COALESCE(AVG(progress),0)::int AS avg_progress FROM projects
           WHERE user_id=$1 AND status IN ('planning','active')`, [userId]),
    query(`SELECT COUNT(*)::int AS sessions FROM calendar_events
           WHERE user_id=$1 AND kind='focus' AND starts_at >= now() - interval '7 days'`, [userId]),
    query(`SELECT (SELECT COUNT(*) FROM notes WHERE user_id=$1)::int AS notes,
                  (SELECT COUNT(*) FROM ideas WHERE user_id=$1)::int AS ideas,
                  (SELECT COUNT(*) FROM decisions WHERE user_id=$1)::int AS decisions`, [userId]),
    query(`SELECT to_char(d::date,'Dy') AS day,
             (SELECT COUNT(*) FROM tasks t WHERE t.user_id=$1 AND t.completed_at::date = d::date)::int AS completed
           FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, interval '1 day') d`, [userId]),
  ]);

  const goalsScore = clamp(goals.rows[0].active === 0 ? 0 : goals.rows[0].avg_progress);
  const done7 = tasks.rows[0].done_7d as number;
  const overdue = tasks.rows[0].overdue as number;
  const tasksScore = clamp(done7 * 12 + 40 - overdue * 8);
  const habitPct = habits.rows[0].total === 0 ? 0 : (habits.rows[0].done / habits.rows[0].total) * 100;
  const projectsScore = clamp(projects.rows[0].avg_progress);
  const focusScore = clamp((focus.rows[0].sessions as number) * 12);
  const orgCount = org.rows[0].notes + org.rows[0].ideas + org.rows[0].decisions;
  const orgScore = clamp(orgCount * 8);

  const dimensions = {
    goals: goalsScore,
    tasks: tasksScore,
    habits: clamp(habitPct),
    projects: projectsScore,
    focus: focusScore,
    organization: orgScore,
  };
  const overall = clamp(
    dimensions.goals * 0.25 + dimensions.tasks * 0.25 + dimensions.habits * 0.2 +
    dimensions.projects * 0.15 + dimensions.focus * 0.075 + dimensions.organization * 0.075,
  );

  return {
    overall,
    dimensions,
    weeklyTrend: trend.rows.map((r) => ({ day: r.day.trim(), completed: r.completed })),
    disclaimer: 'A reflection of your measurable LifeOS activity — not a measure of your worth.',
  };
}

export interface ScoredTask {
  id: string;
  title: string;
  priority: string;
  dueDate: string | null;
  estimateMinutes: number | null;
  goalId: string | null;
  projectId: string | null;
  score: number;
  reason: string;
}

/** Next Best Action: rank open tasks by urgency × importance × momentum. */
export async function nextBestActions(userId: string, limit = 5): Promise<ScoredTask[]> {
  const rows = await query(
    `SELECT t.id, t.title, t.priority, t.due_date, t.estimate_minutes, t.goal_id, t.project_id,
            g.priority AS goal_priority
     FROM tasks t
     LEFT JOIN goals g ON g.id = t.goal_id
     WHERE t.user_id = $1 AND t.status IN ('todo','in_progress')`,
    [userId],
  );
  const now = Date.now();
  const scored: ScoredTask[] = rows.rows.map((r) => {
    let score = r.priority === 'high' ? 60 : r.priority === 'medium' ? 40 : 25;
    let reason = `${r.priority} priority`;
    if (r.due_date) {
      const due = new Date(r.due_date).getTime();
      const daysOver = Math.floor((now - due) / 86_400_000);
      if (daysOver >= 1) {
        score += Math.min(30, daysOver * 6);
        reason = `overdue by ${daysOver} day${daysOver === 1 ? '' : 's'}`;
      } else if (daysOver >= -2) {
        score += 15;
        reason = 'due within 48 hours';
      }
    }
    if (r.goal_id) {
      score += 10;
      if (r.goal_priority === 'high') score += 5;
      reason += ', advances a goal';
    }
    if (r.project_id) score += 5;
    if (r.estimate_minutes && r.estimate_minutes <= 45) score += 8;
    return {
      id: r.id, title: r.title, priority: r.priority, dueDate: r.due_date,
      estimateMinutes: r.estimate_minutes, goalId: r.goal_id, projectId: r.project_id,
      score, reason,
    };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}
