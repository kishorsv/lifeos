import http, { cachedGet, invalidateApi } from './api';
import type { Profile, Settings } from '@/types';

export const usersApi = {
  getProfile: () =>
    cachedGet<{ id: string; email: string; name: string; role: string; avatarUrl: string | null; emailVerified: boolean; profile: Profile; settings: Settings }>('/users/profile'),
  updateProfile: (body: Partial<Profile>) =>
    http.patch<Profile>('/users/profile', body).then((r) => {
      invalidateApi('/users');
      return r;
    }),
  updateSettings: (body: Partial<Settings>) =>
    http.patch<Settings>('/users/settings', body).then((r) => {
      invalidateApi('/users');
      return r;
    }),
};