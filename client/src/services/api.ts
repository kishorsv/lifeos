import type { ApiErrorBody } from '@/types';

const BASE = import.meta.env.VITE_API_URL || '/api';

let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}
export function getAccessToken(): string | null {
  return accessToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: ApiErrorBody['details'];

  constructor(message: string, status: number, code?: string, details?: ApiErrorBody['details']) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  _retry?: boolean;
}

/**
 * Shared request helper: sends JSON, attaches the access token automatically,
 * and transparently refreshes the session once when it gets a 401.
 */
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    method: options.method ?? (options.body ? 'POST' : 'GET'),
    credentials: 'include',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 401 && !options._retry) {
    const refreshed = await refreshAccessToken();
    if (refreshed) return request<T>(path, { ...options, _retry: true });
  }

  if (!res.ok) {
    let body: ApiErrorBody = {};
    try {
      body = (await res.json()) as ApiErrorBody;
    } catch {
      /* ignore parse errors */
    }
    throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status, body.code, body.details);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

let refreshPromise: Promise<boolean> | null = null;

export function refreshAccessToken(): Promise<boolean> {
  // Single-flight: concurrent 401s share one refresh call so rotation isn't raced.
  if (refreshPromise) return refreshPromise;
  refreshPromise = doRefresh().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

async function doRefresh(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE}/auth/refresh`, { method: 'POST', credentials: 'include' });
    if (!res.ok) {
      setAccessToken(null);
      return false;
    }
    const data = (await res.json()) as { accessToken: string };
    setAccessToken(data.accessToken);
    return true;
  } catch {
    setAccessToken(null);
    return false;
  }
}

export const http = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export default http;

/* ============================================================
   Tiny GET cache: TTL + in-flight de-duplication.
   Makes back-navigation instant (cached pages render without
   waiting on the network) and collapses duplicate concurrent
   requests (e.g. Topbar bell + Overview both fetching
   /notifications on dashboard mount).
   ============================================================ */

interface CacheEntry {
  at: number;
  data?: unknown;
  promise?: Promise<unknown>;
}

const cache = new Map<string, CacheEntry>();
export const API_CACHE_TTL = 20_000; // 20s freshness window

export function cachedGet<T>(path: string, ttl: number = API_CACHE_TTL): Promise<T> {
  const hit = cache.get(path);
  if (hit) {
    if (hit.data !== undefined && Date.now() - hit.at < ttl) {
      return Promise.resolve(hit.data as T);
    }
    // Fresh enough to share an in-flight request, or a refetch is already running.
    if (hit.promise) return hit.promise as Promise<T>;
  }

  const promise = http
    .get<T>(path)
    .then((data) => {
      cache.set(path, { at: Date.now(), data });
      return data;
    })
    .catch((err: unknown) => {
      cache.delete(path); // don't cache failures
      throw err;
    });

  cache.set(path, { at: hit?.at ?? 0, promise });
  return promise;
}

/** Drop cached GETs whose path starts with any of the given prefixes. */
export function invalidateApi(...prefixes: string[]): void {
  if (prefixes.length === 0) {
    cache.clear();
    return;
  }
  for (const key of [...cache.keys()]) {
    if (prefixes.some((p) => key === p || key.startsWith(p))) cache.delete(key);
  }
}

/** Drop everything (e.g. on logout / account switch). */
export function clearApiCache(): void {
  cache.clear();
}