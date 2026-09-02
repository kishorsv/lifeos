import http from './api';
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
    http.get<{ contacts: Contact[]; count: number }>(
      `/contacts?${new URLSearchParams(params as Record<string, string>).toString()}`,
    ),
  get: (id: string) => http.get<{ contact: Contact }>(`/contacts/${id}`),
  create: (body: ContactInput) => http.post<{ contact: Contact }>('/contacts', body),
  update: (id: string, body: Partial<ContactInput>) => http.patch<{ contact: Contact }>(`/contacts/${id}`, body),
  remove: (id: string) => http.del<{ success: boolean }>(`/contacts/${id}`),
  pipelineSummary: () =>
    http.get<{ summary: Record<ContactStatus, number> & { value: number } }>('/contacts/pipeline/summary'),
};