import http, { cachedGet, invalidateApi } from './api';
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
  // Cached: switching filters / revisiting the page is instant within the TTL.
  list: (status?: TaskStatus | 'all') =>
    cachedGet<{ tasks: Task[] }>(`/tasks${status && status !== 'all' ? `?status=${status}` : ''}`),
  get: (id: string) => cachedGet<{ task: Task }>(`/tasks/${id}`),
  // Mutations bust the tasks cache so the next list() is fresh.
  create: (body: TaskInput) =>
    http.post<{ task: Task }>('/tasks', body).then((r) => {
      invalidateApi('/tasks', '/analytics');
      return r;
    }),
  update: (id: string, body: Partial<TaskInput>) =>
    http.patch<{ task: Task }>(`/tasks/${id}`, body).then((r) => {
      invalidateApi('/tasks', '/analytics');
      return r;
    }),
  remove: (id: string) =>
    http.del<{ success: boolean }>(`/tasks/${id}`).then((r) => {
      invalidateApi('/tasks', '/analytics');
      return r;
    }),
};