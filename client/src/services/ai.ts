import { http, cachedGet } from './api';
import type {
  CopilotReply, CopilotAction, LifeScore, ScoredTask, WeeklyReview,
  ReplanSuggestion, DayPlan, Blueprint, WhatIfResult, ActionOutcome,
} from '@/types/v3';

/** Normalize copilot reply text across possible server field names. */
export function replyText(r: CopilotReply): string {
  return r.reply ?? r.message ?? '';
}

export const aiApi = {
  /** Conversational copilot (FR-01). */
  chat: (message: string): Promise<CopilotReply> =>
    http.post<CopilotReply>('/ai/chat', { message }),

  /** Execute a user-confirmed copilot action (Suggest → Confirm → Apply). */
  executeAction: (action: CopilotAction): Promise<ActionOutcome> =>
    http.post<ActionOutcome>('/ai/actions', { type: action.type, params: action.params ?? {} }),

  /** Transparent activity score (FR-26). Short TTL — changes slowly. */
  lifeScore: (): Promise<LifeScore> => cachedGet<LifeScore>('/ai/life-score', 30_000),

  /** Next Best Action engine (FR-05). */
  nextBest: (): Promise<ScoredTask[]> =>
    cachedGet<{ actions: ScoredTask[] }>('/ai/next-best').then((r) => r.actions ?? []),

  /** Weekly review (FR-23). Cached 60s. */
  weeklyReview: (): Promise<WeeklyReview> =>
    cachedGet<WeeklyReview>('/ai/weekly-review', 60_000),

  /** Automatic re-planner suggestions (FR-06). Not cached — always fresh. */
  replan: (): Promise<{ suggestions: ReplanSuggestion[]; summary: string }> =>
    http.get<{ suggestions: ReplanSuggestion[]; summary: string }>('/ai/replan'),

  /** Day planner (FR-04 / daily reset, FR-22). */
  planDay: (date?: string): Promise<DayPlan> =>
    http.post<DayPlan>('/ai/plan-day', { date }),

  /** Goal blueprint generator (FR-04). Pure function server-side. */
  goalBlueprint: (title: string, days: number, category?: string): Promise<Blueprint> =>
    http.post<Blueprint>('/ai/blueprint', { title, days, category }),

  /** What-If simulator (FR-02). */
  whatIf: (scenario: string): Promise<WhatIfResult> =>
    http.post<WhatIfResult>('/ai/what-if', { scenario }),
};
