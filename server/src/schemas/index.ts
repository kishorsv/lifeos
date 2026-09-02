import { z } from 'zod';

const strongPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[a-zA-Z]/, 'Password must contain a letter')
  .regex(/[0-9]/, 'Password must contain a number');

const email = z.string().trim().toLowerCase().email('Enter a valid email address');

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  email,
  password: strongPassword,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Token is missing or invalid'),
  password: strongPassword,
});

export const verifyEmailSchema = z.object({
  token: z.string().min(10, 'Token is missing or invalid'),
});

export const tokenParamSchema = z.object({
  token: z.string().min(10, 'Token is missing or invalid'),
});

// ---------------------------------------------------------------------------
// Profile / settings
// ---------------------------------------------------------------------------
export const updateProfileSchema = z.object({
  displayName: z.string().trim().max(80).optional(),
  title: z.string().trim().max(80).optional(),
  company: z.string().trim().max(80).optional(),
  location: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(40).optional(),
  bio: z.string().trim().max(500).optional(),
  timezone: z.string().trim().max(60).optional(),
  avatarColor: z.string().trim().max(20).optional(),
});

export const updateSettingsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  emailNotifications: z.boolean().optional(),
  pushNotifications: z.boolean().optional(),
  weeklyReport: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: strongPassword,
});

// ---------------------------------------------------------------------------
// CRM contacts
// ---------------------------------------------------------------------------
export const contactStatus = z.enum(['lead', 'qualified', 'proposal', 'won', 'lost']);

export const contactCreateSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().max(80).optional().default(''),
  email: email.optional().or(z.literal('')).transform((v) => v || undefined),
  company: z.string().trim().max(120).optional().default(''),
  role: z.string().trim().max(80).optional().default(''),
  phone: z.string().trim().max(40).optional().default(''),
  status: contactStatus.optional().default('lead'),
  dealValue: z.coerce.number().min(0, 'Deal value cannot be negative').max(1e12).optional().default(0),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional().default([]),
  notes: z.string().trim().max(2000).optional().default(''),
});

export const contactUpdateSchema = contactCreateSchema.partial();

export const contactParamsSchema = z.object({ id: z.string().uuid('Invalid contact id') });

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------
export const taskCreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(160),
  description: z.string().trim().max(2000).optional().default(''),
  status: z.enum(['todo', 'in_progress', 'done', 'archived']).optional().default('todo'),
  priority: z.enum(['low', 'medium', 'high']).optional().default('medium'),
  dueDate: z.string().datetime({ offset: true }).nullable().optional(),
  contactId: z.string().uuid().nullable().optional(),
});

export const taskUpdateSchema = taskCreateSchema.partial();

export const taskParamsSchema = z.object({ id: z.string().uuid('Invalid task id') });

// ---------------------------------------------------------------------------
// Admin / misc
// ---------------------------------------------------------------------------
export const idParamsSchema = z.object({ id: z.string().uuid('Invalid id') });
export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});