import http, { setAccessToken } from './api';
import type { SessionResponse, User } from '@/types';

export interface Session {
  user: User;
  accessToken: string;
}

function applySession(s: SessionResponse): Session {
  setAccessToken(s.accessToken);
  return { user: s.user, accessToken: s.accessToken };
}

export const authApi = {
  register: (body: { name: string; email: string; password: string }) =>
    http.post<SessionResponse>('/auth/register', body).then(applySession),
  login: (body: { email: string; password: string; remember?: boolean }) =>
    http.post<SessionResponse>('/auth/login', body).then(applySession),
  logout: () => http.post<{ success: boolean }>('/auth/logout').then((r) => {
    setAccessToken(null);
    return r;
  }),
  me: () => http.get<User & { profile?: unknown; settings?: unknown }>('/auth/me'),
  forgotPassword: (email: string) =>
    http.post<{ success: boolean; message: string }>('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) =>
    http.post<{ success: boolean }>('/auth/reset-password', { token, password }),
  verifyEmail: (token: string) => http.post<{ success: boolean }>(`/auth/verify-email/${token}`),
  resendVerification: (email: string) =>
    http.post<{ success: boolean }>('/auth/resend-verification', { email }),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    http.post<{ success: boolean }>('/auth/change-password', body),
};