import { z } from 'zod';

const uuid = z.string().uuid('Invalid id');
const short = (max = 160) => z.string().trim().min(1).max(max);
const optText = (max: number) => z.string().trim().max(max).optional().default('');
const tags = z.array(z.string().trim().min(1).max(30)).max(12).optional().default([]);
const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD').nullable().optional();

export const goalCreateSchema = z.object({
  title: short(),
  description: optText(2000),
  category: z.enum(['personal', 'career', 'health', 'finance', 'learning', 'relationships', 'creative']).optional().default('personal'),
  status: z.enum(['planning', 'active', 'paused', 'achieved', 'abandoned']).optional().default('active'),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  progress: z.coerce.number().int().min(0).max(100).optional().default(0),
  targetDate: dateOnly,
  why: optText(500),
});
export const goalUpdateSchema = goalCreateSchema.partial();

export const projectCreateSchema = z.object({
  name: short(140),
  description: optText(2000),
  goalId: uuid.nullable().optional(),
  status: z.enum(['planning', 'active', 'on_hold', 'completed', 'archived']).optional().default('active'),
  progress: z.coerce.number().int().min(0).max(100).optional().default(0),
  dueDate: dateOnly,
});
export const projectUpdateSchema = projectCreateSchema.partial();

export const milestoneCreateSchema = z.object({
  goalId: uuid,
  title: short(),
  dueDate: dateOnly,
  done: z.boolean().optional().default(false),
  position: z.coerce.number().int().min(0).max(999).optional().default(0),
});
export const milestoneUpdateSchema = milestoneCreateSchema.partial().omit({ goalId: true });

export const taskV3CreateSchema = z.object({
  title: short(),
  description: optText(2000),
  status: z.enum(['todo', 'in_progress', 'done', 'archived']).optional().default('todo'),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
  goalId: uuid.nullable().optional(),
  projectId: uuid.nullable().optional(),
  estimateMinutes: z.coerce.number().int().min(5).max(600).nullable().optional(),
});
export const taskV3UpdateSchema = taskV3CreateSchema.partial();

export const habitCreateSchema = z.object({
  name: short(120),
  description: optText(500),
  frequency: z.enum(['daily', 'weekly']).optional().default('daily'),
  targetPerWeek: z.coerce.number().int().min(1).max(7).optional().default(7),
  color: z.string().trim().max(20).nullable().optional(),
  archived: z.boolean().optional(),
});
export const habitUpdateSchema = habitCreateSchema.partial();

export const habitLogSchema = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
  done: z.boolean().optional().default(true),
  note: optText(300),
});

export const eventCreateSchema = z.object({
  title: short(),
  startsAt: z.string().datetime({ offset: true }),
  endsAt: z.string().datetime({ offset: true }).nullable().optional(),
  allDay: z.boolean().optional().default(false),
  kind: z.enum(['event', 'focus', 'reminder', 'deadline']).optional().default('event'),
  location: optText(200),
  notes: optText(1000),
});
export const eventUpdateSchema = eventCreateSchema.partial();

export const noteCreateSchema = z.object({
  title: short(),
  content: optText(20000),
  tags,
  projectId: uuid.nullable().optional(),
  pinned: z.boolean().optional().default(false),
});
export const noteUpdateSchema = noteCreateSchema.partial();

export const ideaCreateSchema = z.object({
  title: short(),
  content: optText(10000),
  stage: z.enum(['captured', 'researching', 'validating', 'building', 'shipped', 'parked']).optional().default('captured'),
  tags,
});
export const ideaUpdateSchema = ideaCreateSchema.partial();

export const personCreateSchema = z.object({
  name: short(120),
  email: z.string().trim().email().optional().or(z.literal('')).transform((v) => v || undefined),
  phone: optText(40),
  company: optText(120),
  role: optText(80),
  tags,
  birthday: dateOnly,
  notes: optText(2000),
  nextFollowUp: dateOnly,
});
export const personUpdateSchema = personCreateSchema.partial();

export const interactionCreateSchema = z.object({
  personId: uuid,
  type: z.enum(['call', 'meeting', 'email', 'message', 'note', 'event']).optional().default('note'),
  notes: optText(2000),
  occurredAt: z.string().datetime({ offset: true }).optional(),
});

export const memoryCreateSchema = z.object({
  title: short(),
  body: optText(10000),
  kind: z.enum(['moment', 'achievement', 'milestone', 'event', 'other']).optional().default('moment'),
  memoryDate: dateOnly,
  tags,
});
export const memoryUpdateSchema = memoryCreateSchema.partial();

export const decisionCreateSchema = z.object({
  decision: short(200),
  context: optText(2000),
  reasoning: optText(2000),
  expected: optText(1000),
  actual: optText(1000),
  outcome: z.enum(['pending', 'good', 'mixed', 'bad']).optional().default('pending'),
  reviewDate: dateOnly,
});
export const decisionUpdateSchema = decisionCreateSchema.partial();

export const transactionCreateSchema = z.object({
  type: z.enum(['income', 'expense']),
  amountCents: z.coerce.number().int().min(0).max(1e13),
  category: z.string().trim().min(1).max(60).optional().default('other'),
  description: optText(300),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD'),
});
export const transactionUpdateSchema = transactionCreateSchema.partial();

export const budgetCreateSchema = z.object({
  category: z.string().trim().min(1).max(60),
  amountCents: z.coerce.number().int().min(0).max(1e13),
  period: z.enum(['monthly', 'weekly', 'yearly']).optional().default('monthly'),
});
export const budgetUpdateSchema = budgetCreateSchema.partial();

export const reminderCreateSchema = z.object({
  title: short(),
  remindAt: z.string().datetime({ offset: true }),
});
export const reminderUpdateSchema = reminderCreateSchema.partial().extend({
  done: z.boolean().optional(),
});

// AI + system
export const aiChatSchema = z.object({
  message: z.string().trim().min(1, 'Type a message').max(2000),
  conversationId: uuid.nullable().optional(),
});
export const searchSchema = z.object({ q: z.string().trim().min(1).max(200) });
export const planDaySchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional() });
export const blueprintSchema = z.object({
  title: z.string().trim().min(3).max(160),
  days: z.coerce.number().int().min(7).max(365).optional().default(30),
  category: z.string().trim().max(30).optional().default('personal'),
});
export const whatIfSchema = z.object({ scenario: z.string().trim().min(3).max(300) });
export const layoutSchema = z.object({
  layout: z.array(z.object({
    id: z.string().max(40),
    visible: z.boolean(),
    order: z.number().int().min(0).max(50),
  })).max(50),
});
