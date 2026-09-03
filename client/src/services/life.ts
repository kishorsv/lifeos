import { http, cachedGet, invalidateApi } from './api';
import type {
  Goal, Milestone, Project, Habit, HabitLog, CalendarEvent,
  Note, Idea, Person, Interaction,
} from '@/types/v3';

type ListParams = Record<string, string | number | undefined | null>;

function qs(base: string, params?: ListParams): string {
  if (!params) return base;
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') search.set(k, String(v));
  }
  const q = search.toString();
  return q ? `${base}?${q}` : base;
}

/** Typed CRUD client for a /life/* resource. Mutations bust the GET cache. */
function crud<T extends { id: string }>(base: string) {
  return {
    list: (params?: ListParams): Promise<T[]> =>
      cachedGet<{ items: T[] }>(qs(base, params)).then((r) => r.items ?? []),
    get: (id: string): Promise<T> =>
      http.get<{ item: T }>(`${base}/${id}`).then((r) => r.item),
    create: (body: Record<string, unknown>): Promise<T> =>
      http.post<{ item: T }>(base, body).then((r) => {
        invalidateApi(base);
        return r.item;
      }),
    update: (id: string, body: Record<string, unknown>): Promise<T> =>
      http.patch<{ item: T }>(`${base}/${id}`, body).then((r) => {
        invalidateApi(base);
        return r.item;
      }),
    remove: (id: string): Promise<void> =>
      http.del<{ success: boolean }>(`${base}/${id}`).then(() => {
        invalidateApi(base);
      }),
  };
}

export const lifeApi = {
  goals: crud<Goal>('/life/goals'),
  milestones: {
    ...crud<Milestone>('/life/milestones'),
    /** Milestones for one goal (server supports ?goalId= filter). */
    forGoal: (goalId: string): Promise<Milestone[]> =>
      cachedGet<{ items: Milestone[] }>(`/life/milestones?goalId=${goalId}`).then((r) => r.items ?? []),
  },

  projects: crud<Project>('/life/projects'),

  habits: {
    ...crud<Habit>('/life/habits'),
    logs: (habitId: string): Promise<HabitLog[]> =>
      http.get<{ logs: HabitLog[] }>(`/life/habits/${habitId}/logs`).then((r) => r.logs ?? []),
    checkin: (habitId: string, body: { logDate: string; done: boolean; note?: string }): Promise<void> =>
      http.post<{ success: boolean }>(`/life/habits/${habitId}/checkin`, body).then(() => {
        invalidateApi('/life/habits');
      }),
  },

  events: crud<CalendarEvent>('/life/calendar'),
  notes: crud<Note>('/life/notes'),
  ideas: crud<Idea>('/life/ideas'),
  people: crud<Person>('/life/people'),

  interactions: {
    list: (personId?: string): Promise<Interaction[]> =>
      cachedGet<{ items: Interaction[] }>(
        personId ? `/life/interactions?personId=${personId}` : '/life/interactions',
      ).then((r) => r.items ?? []),
    create: (body: { personId: string; type: string; notes?: string; occurredAt?: string }): Promise<Interaction> =>
      http
        .post<{ item: Interaction }>('/life/interactions', body)
        .then((r) => {
          invalidateApi('/life/interactions');
          return r.item;
        }),
  },
};
