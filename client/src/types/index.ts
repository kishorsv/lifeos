export type ContactStatus = 'lead' | 'qualified' | 'proposal' | 'won' | 'lost';
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'archived';
export type TaskPriority = 'low' | 'medium' | 'high';
export type ThemePref = 'light' | 'dark' | 'system';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  avatarUrl: string | null;
  emailVerified: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  profile?: Profile | null;
  settings?: Settings | null;
}

export interface Profile {
  displayName?: string | null;
  title?: string | null;
  company?: string | null;
  location?: string | null;
  phone?: string | null;
  bio?: string | null;
  timezone?: string | null;
  avatarColor?: string | null;
}

export interface Settings {
  theme?: ThemePref | null;
  emailNotifications?: boolean | null;
  pushNotifications?: boolean | null;
  weeklyReport?: boolean | null;
}

export interface SessionResponse {
  accessToken: string;
  user: User;
}

export interface Contact {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  role: string;
  phone: string;
  status: ContactStatus;
  dealValue: number;
  tags: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  userId: string;
  contactId: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  completedAt: string | null;
  contactName: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string | null;
  type: string;
  read: boolean;
  createdAt: string;
}

export interface ActivityEntry {
  id: string;
  type: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AnalyticsResponse {
  pipeline: Record<string, number>;
  pipelineValue: number;
  tasks: Record<string, number>;
  activitySeries: { day: string; count: number }[];
  signupsSeries: { day: string; count: number }[];
  totals: { contacts: number; tasks: number; openDeals: number };
}

export interface ApiErrorBody {
  error?: string;
  code?: string;
  details?: { field: string; message: string }[];
}