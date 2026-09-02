import { query } from '../config/db.js';
import { nextBestActions, type ScoredTask } from './brain.js';
import { replanSuggestions } from './planner.js';
import { weeklyReview, whatIf } from './insights.js';
import { decorate, type CopilotAction } from './actions.js';

/**
 * LifeOS Copilot — understands natural language, retrieves ONLY the relevant
 * context for each request, and answers with real data + structured actions.
 */

export interface ParsedIntent {
  kind:
    | 'day_plan' | 'review' | 'goal_create' | 'scenario' | 'reschedule_overdue'
    | 'status_report' | 'unfinished' | 'greeting' | 'help' | 'general';
  days?: number;
  scenario?: string;
  topic?: string;
}

export function parseIntent(message: string): ParsedIntent {
  const m = message.trim();
  const daysM = m.match(/(\d+)\s*day/i);
  if (/what if|simulate|scenario/i.test(m)) return { kind: 'scenario', scenario: m };
  if (/reschedul|postpone|move (my|the|those|these).*task|overdue/i.test(m) && /task/i.test(m)) {
    return { kind: 'reschedule_overdue' };
  }
  if (/plan (my )?day|what.*focus.*today|what should i (do|focus)|my day/i.test(m)) return { kind: 'day_plan' };
  if (/review my (week|progress)|weekly review|how (was|did) (my|this) week|reflect/i.test(m)) return { kind: 'review' };
  if (/^i want to|i (would like|plan) to|help me (build|start|achieve)|new goal|goal for/i.test(m)) {
    return { kind: 'goal_create', days: daysM ? parseInt(daysM[1], 10) : 30 };
  }
  if (/unfinished|incomplete|not done|show my (tasks|projects)/i.test(m)) return { kind: 'unfinished' };
  if (/portfolio|falling behind|behind on|status of|project status/i.test(m)) {
    return { kind: 'status_report', topic: (m.match(/(portfolio|[a-z]+ project)/i) ?? ['your project'])[0] };
  }
  if (/^(hi|hello|hey|yo)\b/i.test(m)) return { kind: 'greeting' };
  if (/help|what can you do/i.test(m)) return { kind: 'help' };
  return { kind: 'general' };
}

export interface CopilotReply {
  reply: string;
  actions: CopilotAction[];
  data?: Record<string, any>;
  engine: 'deterministic';
}

const HELP_TEXT = `I'm your LifeOS copilot. Try:
• **"Plan my day"** — today's priorities + calendar
• **"I want to build my portfolio in 30 days"** — generates a full goal plan
• **"What should I focus on today?"**
• **"Reschedule my overdue tasks"** — I propose changes, you confirm
• **"Review my week"**
• **"What if I work 2 hours every day?"**
• **"Show my unfinished tasks"**`;

export async function handleCopilotMessage(userId: string, message: string): Promise<CopilotReply> {
  const intent = parseIntent(message);
  switch (intent.kind) {
    case 'day_plan': {
      const [top, todayEvents] = await Promise.all([
        nextBestActions(userId, 3),
        query(`SELECT title, starts_at FROM calendar_events
               WHERE user_id=$1 AND starts_at::date = CURRENT_DATE ORDER BY starts_at`, [userId]),
      ]);
      const events = todayEvents.rows.map((e: any) =>
        `• ${new Date(e.starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — ${e.title}`);
      const lines = top.map((t: ScoredTask, i: number) =>
        `${i + 1}. **${t.title}** — ${t.reason}${t.estimateMinutes ? ` (~${t.estimateMinutes} min)` : ''}`);
      const reply = [
        'Here is your focus for today:',
        lines.length ? lines.join('\n') : 'Your task list is clear — enjoy the space or plan your next goal.',
        events.length ? '\nOn your calendar:\n' + events.join('\n') : '',
      ].filter(Boolean).join('\n');
      return { reply, actions: [], engine: 'deterministic', data: { next: top } };
    }
    case 'reschedule_overdue': {
      const { suggestions, summary } = await replanSuggestions(userId);
      if (suggestions.length === 0) return { reply: summary, actions: [], engine: 'deterministic' };
      const taskIds = suggestions.filter((s) => s.action === 'reschedule').map((s) => s.taskId);
      const date = suggestions.find((s) => s.action === 'reschedule')?.recommendedDate;
      return {
        reply: [summary, ...suggestions.map((s) => `• ${s.suggestion}`)].join('\n'),
        actions: taskIds.length ? [decorate({ type: 'RESCHEDULE_TASKS', params: { taskIds, date } })] : [],
        engine: 'deterministic',
        data: { suggestions },
      };
    }
    case 'review': {
      const review = await weeklyReview(userId);
      return { reply: review.narrative, actions: [], engine: 'deterministic', data: { review } };
    }
    case 'scenario': {
      const result = await whatIf(userId, intent.scenario ?? message);
      if ('error' in result) return { reply: result.error, actions: [], engine: 'deterministic' };
      return {
        reply: `**${result.current.label}:** ${result.current.value}\n**${result.alternative.label}:** ${result.alternative.value}\n\n_${result.insight}_`,
        actions: [], engine: 'deterministic', data: { scenario: result },
      };
    }
    case 'unfinished':
      return unfinishedReply(userId);
    case 'status_report':
      return statusReport(userId, intent.topic ?? 'your project');
    case 'goal_create':
      return goalIntentReply(userId, message, intent.days ?? 30);
    case 'greeting':
      return greetingReply(userId);
    case 'help':
      return { reply: HELP_TEXT, actions: [], engine: 'deterministic' };
    default:
      return generalReply(userId, message);
  }
}

/** Friendly opener with a quick pulse of the workspace. */
async function greetingReply(userId: string): Promise<CopilotReply> {
  const [u, open] = await Promise.all([
    query(`SELECT name FROM users WHERE id=$1`, [userId]),
    query(
      `SELECT count(*)::int AS n FROM tasks
       WHERE user_id=$1 AND status IN ('todo','in_progress')`,
      [userId],
    ),
  ]);
  const name = (u.rows[0] as any)?.name?.split(' ')[0] ?? 'there';
  const n = (open.rows[0] as any)?.n ?? 0;
  const reply = n
    ? `Hey ${name}! You have **${n} open task${n === 1 ? '' : 's'}**. Say "what should I do next" or "plan my day" and I'll take it from there.`
    : `Hey ${name}! Your workspace is clear. Ask me to plan your day, create a goal, or run a what-if scenario.`;
  return { reply, actions: [], engine: 'deterministic' };
}

async function unfinishedReply(userId: string): Promise<CopilotReply> {
  const [rows, projects] = await Promise.all([
    query(`SELECT id, title, priority, due_date FROM tasks
           WHERE user_id=$1 AND status IN ('todo','in_progress')
           ORDER BY due_date ASC NULLS LAST LIMIT 10`, [userId]),
    query(`SELECT name, progress FROM projects WHERE user_id=$1 AND status='active'
           ORDER BY updated_at DESC LIMIT 5`, [userId]),
  ]);
  const lines = rows.rows.map((t: any) =>
    `• **${t.title}**${t.due_date ? ` (due ${new Date(t.due_date).toLocaleDateString()})` : ''}`);
  const pLines = projects.rows.map((p: any) => `• ${p.name} — ${p.progress}%`);
  const reply = [
    rows.rows.length ? `Open tasks:\n${lines.join('\n')}` : 'No open tasks — nice work.',
    projects.rows.length ? `\nActive projects:\n${pLines.join('\n')}` : '',
  ].filter(Boolean).join('\n');
  return { reply, actions: [], engine: 'deterministic', data: { tasks: rows.rows, projects: projects.rows } };
}

/** "I am falling behind on my portfolio project" → real project analysis. */
async function statusReport(userId: string, topic: string): Promise<CopilotReply> {
  const proj = await query(
    `SELECT id, name, progress, status, due_date FROM projects
     WHERE user_id=$1 AND (name ILIKE $2 OR $2 = 'your project')
     ORDER BY (status='active') DESC, updated_at DESC LIMIT 1`,
    [userId, `%${topic}%`],
  );
  if (!proj.rows[0]) {
    const all = await query(`SELECT name, progress, status FROM projects WHERE user_id=$1 ORDER BY updated_at DESC LIMIT 5`, [userId]);
    return {
      reply: all.rows.length
        ? `I couldn't find a project matching “${topic}”. Your active work:\n${all.rows.map((p: any) => `• ${p.name} (${p.status}, ${p.progress}%)`).join('\n')}`
        : `You don't have any projects yet. Tell me “I want to build my portfolio in 30 days” and I'll create one with a full plan.`,
      actions: [], engine: 'deterministic',
    };
  }
  const p = proj.rows[0];
  const [tasks, daysLeft] = await Promise.all([
    query(`SELECT title, status, priority, due_date FROM tasks WHERE project_id=$1 AND user_id=$2
           ORDER BY (status='done'), due_date ASC NULLS LAST LIMIT 8`, [p.id, userId]),
    query(`SELECT EXTRACT(DAY FROM ($1::timestamptz - now()))::int AS d`, [p.due_date ?? new Date(Date.now() + 14 * 86_400_000)]),
  ]);
  const open = tasks.rows.filter((t: any) => t.status !== 'done');
  const blocked = open.filter((t: any) => t.priority === 'high');
  const reply = [
    `**${p.name}** is ${p.progress}% complete (${p.status}).`,
    `Open items: ${open.length}${blocked.length ? `, ${blocked.length} high priority` : ''}. Days remaining: ~${daysLeft.rows[0].d}.`,
    open.length ? `Recommendation: start with **${open[0].title}**${open[0].due_date ? ` — due ${new Date(open[0].due_date).toLocaleDateString()}` : ''}.` : 'Nothing open — close it out or set the next milestone.',
  ].join('\n\n');
  return { reply, actions: [], engine: 'deterministic', data: { project: p, tasks: tasks.rows } };
}

/** "I want to build my portfolio in 30 days" → Goal Engine preview + CREATE_GOAL action. */
async function goalIntentReply(userId: string, message: string, days: number): Promise<CopilotReply> {
  const title = message
    .replace(/^.*?(i want to|i would like to|help me( to)?|goal(:| for)?)/i, '')
    .replace(/\bin \d+ days?\b/i, '')
    .replace(/[.!?]+$/, '')
    .trim() || message.trim();
  const clean = title.charAt(0).toUpperCase() + title.slice(1);
  return {
    reply: [
      `I can turn **“${clean}”** into a full plan over ${days} days:`,
      `• 1 goal with a target date\n• 4 milestones (foundation → build → refine → done)\n• 1 project with 5 starter tasks\n• A supporting daily habit`,
      `Review and edit everything on the Goals page — nothing is created until you confirm.`,
    ].join('\n'),
    actions: [decorate({ type: 'CREATE_GOAL', params: { title: clean, targetDate: new Date(Date.now() + days * 86_400_000).toISOString(), category: 'personal', priority: 'high' } })],
    engine: 'deterministic',
    data: { blueprint: { title: clean, days } },
  };
}

async function generalReply(userId: string, message: string): Promise<CopilotReply> {
  const [top, counts] = await Promise.all([
    nextBestActions(userId, 2),
    query(`SELECT
             (SELECT COUNT(*)::int FROM tasks WHERE user_id=$1 AND status IN ('todo','in_progress')) AS open_tasks,
             (SELECT COUNT(*)::int FROM goals WHERE user_id=$1 AND status IN ('active','planning')) AS active_goals,
             (SELECT COUNT(*)::int FROM projects WHERE user_id=$1 AND status='active') AS active_projects`, [userId]),
  ]);
  const c = counts.rows[0];
  const lines = top.map((t: ScoredTask) => `• **${t.title}** — ${t.reason}`);
  const reply = [
    `Here's where things stand: ${c.open_tasks} open tasks, ${c.active_goals} active goals, ${c.active_projects} active projects.`,
    lines.length ? `\nSuggested focus:\n${lines.join('\n')}` : '',
    `\nI can *plan your day*, *review your week*, create goals/projects/tasks, or run a *what-if* scenario. Type "help" for everything I understand.`,
  ].filter(Boolean).join('\n');
  return { reply, actions: [], engine: 'deterministic', data: { counts: c } };
}
