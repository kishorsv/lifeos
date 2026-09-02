import http from './api';
import type { Task, TaskPriority, TaskStatus } from '@/types';

export interface TaskInput {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  contactId?: string | null;
}

export const tasksApi = {
  list: (status?: TaskStatus | 'all') =>
    http.get<{ tasks: Task[] }>(`/tasks${status && status !== 'all' ? `?status=${status}` : ''}`),
  get: (id: string) => http.get<{ task: Task }>(`/tasks/${id}`),
  create: (body: TaskInput) => http.post<{ task: Task }>('/tasks', body),
  update: (id: string, body: Partial<TaskInput>) => http.patch<{ task: Task }>(`/tasks/${id}`, body),
  remove: (id: string) => http.del<{ success: boolean }>(`/tasks/${id}`),
};