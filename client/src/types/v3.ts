/**
 * LifeOS 3.0 entity types.
 * Mirrors the server's field maps exactly (camelCase keys are produced by the
 * generic CRUD mapper, so these are stable contracts, not guesses).
 * Status/stage/priority/frequency are kept as `string` on purpose — the server
 * owns the enums; the client never needs to discriminate on them.
 */

export interface BaseEntity {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string | null;
}

export interface Goal extends BaseEntity {
  title: string;
  description: string | null;
  category: string | null;
  status: string | null;
  priority: string | null;
  progress: number | null;
  targetDate: string | null;
  why: string | null;
}

export interface Milestone extends BaseEntity {
  goalId: string | null;
  title: string;
  dueDate: string | null;
  done: boolean | null;
  position: number | null;
}

export interface Project extends BaseEntity {
  goalId: string | null;
  name: string;
  description: string | null;
  status: string | null;
  progress: number | null;
  dueDate: string | null;
}

export interface Habit extends BaseEntity {
  name: string;
  description: string | null;
  frequency: string | null;
  targetPerWeek: number | null;
  color: string | null;
  archived: boolean | null;
}

export interface HabitLog {
  log_date: string;
  done: boolean;
  note: string;
}

export interface CalendarEvent extends BaseEntity {
  title: string;
  startsAt: string | null;
  endsAt: string | null;
  allDay: boolean | null;
  kind: string | null;
  location: string | null;
  notes: string | null;
}

export interface Note extends BaseEntity {
  title: string;
  content: string | null;
  tags: string[] | null;
  projectId: string | null;
  pinned: boolean | null;
}

export interface Idea extends BaseEntity {
  title: string;
  content: string | null;
  stage: string | null;
  tags: string[] | null;
}

export interface Person extends BaseEntity {
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  role: string | null;
  tags: string[] | null;
  birthday: string | null;
  notes: string | null;
  nextFollowUp: string | null;
}

export interface Interaction {
  id: string;
  userId: string;
  personId: string;
  type: string;
  notes: string | null;
  occurredAt: string;
  personName?: string;
}

/* ============================================================
   AI payloads (defensive: optional fields normalized in service)
   ============================================================ */

export interface CopilotAction {
  type: string;
  params?: Record<string, unknown>;
  label?: string;
  description?: string;
}

export interface CopilotReply {
  reply?: string;
  message?: string;
  actions?: CopilotAction[];
  intent?: string;
}

export interface LifeScore {
  score?: number;
  grade?: string;
  summary?: string;
  breakdown?: Record<string, number>;
  trend?: number;
}

export interface ScoredTask {
  id?: string;
  title?: string;
  why?: string;
  score?: number;
  effortMinutes?: number;
  dueDate?: string | null;
  priority?: string;
  [key: string]: unknown;
}

export interface WeeklyReview {
  summary?: string;
  completed?: number;
  created?: number;
  highlights?: string[];
  [key: string]: unknown;
}

export interface ReplanSuggestion {
  taskId?: string;
  title?: string;
  reason?: string;
  suggestion?: string;
  [key: string]: unknown;
}

export interface PlanBlock {
  start?: string;
  end?: string;
  title?: string;
  taskId?: string;
  [key: string]: unknown;
}

export interface DayPlan {
  date?: string;
  blocks?: PlanBlock[];
  focus?: string;
  notes?: string[];
  [key: string]: unknown;
}

export interface Blueprint {
  goal?: { title?: string; description?: string; category?: string };
  milestones?: { title?: string; dueDate?: string | null }[];
  tasks?: { title?: string; priority?: string }[];
  summary?: string;
  [key: string]: unknown;
}

export interface WhatIfResult {
  error?: string;
  scenario?: string;
  current?: Record<string, unknown>;
  projected?: Record<string, unknown>;
  summary?: string;
  [key: string]: unknown;
}

export interface ActionOutcome {
  result: string;
  refId?: string;
}