import http, { cachedGet, invalidateApi } from './api';
import type { AnalyticsResponse } from '@/types';
import type { AppNotification, ActivityEntry } from '@/types';

export const analyticsApi = {
  get: (days = 30) => cachedGet<AnalyticsResponse>(`/analytics?days=${days}`),
};

export const notificationsApi = {
  list: () => cachedGet<{ notifications: AppNotification[]; unreadCount: number }>('/notifications'),
  markRead: (id: string) =>
    http.patch<{ notification: AppNotification }>(`/notifications/${id}/read`).then((r) => {
      invalidateApi('/notifications');
      return r;
    }),
  markAllRead: () =>
    http.patch<{ success: boolean }>('/notifications/read-all').then((r) => {
      invalidateApi('/notifications');
      return r;
    }),
  remove: (id: string) =>
    http.del<{ success: boolean }>(`/notifications/${id}`).then((r) => {
      invalidateApi('/notifications');
      return r;
    }),
};

export const activityApi = {
  list: (limit = 30) => cachedGet<{ activity: ActivityEntry[] }>(`/activity?limit=${limit}`),
};

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  avatarUrl: string | null;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

export const adminApi = {
  stats: () =>
    http.get<{ users: number; contacts: number; tasks: number; activeSessions: number; activity24h: number }>(
      '/admin/stats',
    ),
  users: (search?: string) =>
    http.get<{ users: AdminUser[] }>(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  activity: () => http.get<{ activity: (ActivityEntry & { email: string })[] }>('/admin/activity'),
  setRole: (id: string, role: string) => http.patch<{ user: { id: string; role: string } }>(`/admin/users/${id}/role`, { role }),
  removeUser: (id: string) => http.del<{ success: boolean }>(`/admin/users/${id}`),
};