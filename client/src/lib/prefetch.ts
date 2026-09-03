/**
 * Hover/focus prefetching for route chunks.
 * Reuses the exact same dynamic-import specifiers as App.tsx so the browser
 * dedupes them against the lazy() imports — hovering a nav link downloads the
 * page chunk before it's clicked, making navigation feel instant.
 */
export const routePrefetch = {
  landing: () => import('@/pages/Landing'),
  login: () => import('@/pages/Login'),
  register: () => import('@/pages/Register'),
  overview: () => import('@/pages/dashboard/Overview'),
  brain: () => import('@/pages/dashboard/Brain'),
  goals: () => import('@/pages/dashboard/Goals'),
  graph: () => import('@/pages/dashboard/LifeGraph'),
  whatif: () => import('@/pages/dashboard/WhatIf'),
  projects: () => import('@/pages/dashboard/Projects'),
  habits: () => import('@/pages/dashboard/Habits'),
  calendar: () => import('@/pages/dashboard/Calendar'),
  notes: () => import('@/pages/dashboard/Notes'),
  ideas: () => import('@/pages/dashboard/Ideas'),
  memory: () => import('@/pages/dashboard/Memory'),
  people: () => import('@/pages/dashboard/People'),
  privacy: () => import('@/pages/dashboard/Privacy'),
  analytics: () => import('@/pages/dashboard/Analytics'),
  pipeline: () => import('@/pages/dashboard/Pipeline'),
  tasks: () => import('@/pages/dashboard/Tasks'),
  activity: () => import('@/pages/dashboard/Activity'),
  profile: () => import('@/pages/dashboard/Profile'),
  settings: () => import('@/pages/dashboard/Settings'),
  admin: () => import('@/pages/dashboard/Admin'),
} as const;

export type RouteKey = keyof typeof routePrefetch;

export function prefetchRoute(key: RouteKey): void {
  routePrefetch[key]().catch(() => {
    /* prefetch failure is non-fatal */
  });
}
