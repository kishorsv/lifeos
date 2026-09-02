import http, { cachedGet, invalidateApi } from './api';
import type { Contact, ContactStatus } from '@/types';

export interface ContactInput {
  firstName: string;
  lastName?: string;
  email?: string;
  company?: string;
  role?: string;
  phone?: string;
  status?: ContactStatus;
  dealValue?: number;
  tags?: string[];
  notes?: string;
}

export const contactsApi = {
  list: (params?: { status?: ContactStatus | 'all'; search?: string; limit?: number }) =>
    cachedGet<{ contacts: Contact[]; count: number }>(
      `/contacts?${new URLSearchParams(params as Record<string, string>).toString()}`,
    ),
  get: (id: string) => http.get<{ contact: Contact }>(`/contacts/${id}`),
  create: (body: ContactInput) =>
    http.post<{ contact: Contact }>('/contacts', body).then((r) => {
      invalidateApi('/contacts', '/analytics');
      return r;
    }),
  update: (id: string, body: Partial<ContactInput>) =>
    http.patch<{ contact: Contact }>(`/contacts/${id}`, body).then((r) => {
      invalidateApi('/contacts', '/analytics');
      return r;
    }),
  remove: (id: string) =>
    http.del<{ success: boolean }>(`/contacts/${id}`).then((r) => {
      invalidateApi('/contacts', '/analytics');
      return r;
    }),
  pipelineSummary: () =>
    cachedGet<{ summary: Record<ContactStatus, number> & { value: number } }>('/contacts/pipeline/summary'),
};