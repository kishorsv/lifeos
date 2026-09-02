import { useState, useEffect, useCallback } from 'react';
import type { ThemePref } from '@/types';

type Theme = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'lifeos-theme';

function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return theme;
}

function applyTheme(theme: Theme): void {
  const resolved = resolveTheme(theme);
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  document.documentElement.style.colorScheme = resolved;
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return (stored as Theme) || 'system';
  });

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const setTheme = useCallback((t: ThemePref) => {
    setThemeState(t as Theme);
  }, []);

  return {
    theme,
    setTheme,
    isDark: resolveTheme(theme) === 'dark',
    resolved: resolveTheme(theme),
  };
}