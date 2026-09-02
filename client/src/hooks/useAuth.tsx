import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '@/services/auth';
import { usersApi } from '@/services/users';
import { refreshAccessToken, setAccessToken, clearApiCache } from '@/services/api';
import type { Profile, Settings, User } from '@/types';

export interface FullUser extends User {
  profile: Profile | null;
  settings: Settings | null;
}

interface AuthContextValue {
  user: FullUser | null;
  initializing: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<Profile>;
  updateSettings: (patch: Partial<Settings>) => Promise<Settings>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function toFull(user: User & { profile?: Profile | null; settings?: Settings | null }): FullUser {
  return { ...user, profile: user.profile ?? null, settings: user.settings ?? null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FullUser | null>(null);
  const [initializing, setInitializing] = useState(true);

  const reload = useCallback(async () => {
    const res = await authApi.me();
    setUser(toFull(res as User & { profile?: Profile | null; settings?: Settings | null }));
  }, []);

  // Restore session on first mount.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await refreshAccessToken(); // refresh cookie may already be valid
        if (!cancelled) await reload();
      } catch {
        setUser(null);
        setAccessToken(null);
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  const login = useCallback(
    async (email: string, password: string, remember?: boolean) => {
      clearApiCache(); // new session → fresh data
      const session = await authApi.login({ email, password, remember });
      setUser(toFull(session.user));
    },
    [],
  );

  const register = useCallback(async (name: string, email: string, password: string) => {
    clearApiCache(); // new session → fresh data
    const session = await authApi.register({ name, email, password });
    setUser(toFull(session.user));
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearApiCache(); // never leak the previous account's cached data
      setUser(null);
      setAccessToken(null);
    }
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<Profile>) => {
      const profile = await usersApi.updateProfile(patch);
      setUser((u) => (u ? { ...u, profile } : u));
      return profile;
    },
    [],
  );

  const updateSettings = useCallback(
    async (patch: Partial<Settings>) => {
      const settings = await usersApi.updateSettings(patch);
      setUser((u) => (u ? { ...u, settings } : u));
      return settings;
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ user, initializing, login, register, logout, reload, updateProfile, updateSettings }),
    [user, initializing, login, register, logout, reload, updateProfile, updateSettings],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}