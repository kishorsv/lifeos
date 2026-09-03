import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  Search, Brain, Target, KanbanSquare, CheckSquare, CalendarDays, Repeat,
  StickyNote, Lightbulb, Users, LayoutDashboard, BarChart3, Activity,
  Settings, CalendarClock, Sparkles, type LucideIcon,
} from 'lucide-react';
import { aiApi } from '@/services/ai';
import { errText } from './v3shared';
import { cn } from '@/lib/utils';

interface Cmd {
  id: string;
  label: string;
  group: 'AI' | 'Go to';
  icon: LucideIcon;
  run: () => void | Promise<void>;
}

/** Universal command center (FR-15): Ctrl/Cmd+K anywhere in the dashboard. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = useMemo<Cmd[]>(() => {
    const go = (path: string) => () => {
      onClose();
      navigate(path);
    };
    const nav = (id: string, label: string, icon: LucideIcon, path: string): Cmd => ({
      id, label, group: 'Go to', icon, run: go(path),
    });
    return [
      {
        id: 'plan-tomorrow',
        label: 'Plan my tomorrow',
        group: 'AI',
        icon: CalendarClock,
        run: async () => {
          onClose();
          toast.promise(aiApi.planDay(), {
            loading: 'Planning your day…',
            success: () => {
              navigate('/dashboard/brain');
              return 'Day plan ready — open Brain to review.';
            },
            error: (e: unknown) => errText(e),
          });
        },
      },
      { id: 'brain', label: 'What should I do now?', group: 'AI', icon: Sparkles, run: go('/dashboard/brain') },
      nav('overview', 'Overview', LayoutDashboard, '/dashboard'),
      nav('brain2', 'Brain', Brain, '/dashboard/brain'),
      nav('goals', 'Goals', Target, '/dashboard/goals'),
      nav('projects', 'Projects', KanbanSquare, '/dashboard/projects'),
      nav('tasks', 'Tasks', CheckSquare, '/dashboard/tasks'),
      nav('calendar', 'Calendar', CalendarDays, '/dashboard/calendar'),
      nav('habits', 'Habits', Repeat, '/dashboard/habits'),
      nav('notes', 'Notes', StickyNote, '/dashboard/notes'),
      nav('ideas', 'Ideas', Lightbulb, '/dashboard/ideas'),
      nav('people', 'People', Users, '/dashboard/people'),
      nav('memory', 'Memory recall', Search, '/dashboard/memory'),
      nav('analytics', 'Analytics', BarChart3, '/dashboard/analytics'),
      nav('activity', 'Activity', Activity, '/dashboard/activity'),
      nav('settings', 'Settings', Settings, '/dashboard/settings'),
    ];
  }, [navigate, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => `${c.label} ${c.group}`.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 0);
      return () => clearTimeout(t);
    }
  }, [open]);

  useEffect(() => setActive(0), [query]);

  if (!open) return null;

  const runCmd = (i: number) => {
    const cmd = filtered[i];
    if (cmd) void cmd.run();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Command center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden />
      <div className="animate-page-in relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-popover shadow-2xl">
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === 'Enter') { e.preventDefault(); runCmd(active); }
            }}
            placeholder="Type a command or destination…"
            aria-label="Command input"
            className="h-12 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden shrink-0 rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground sm:block">Esc</kbd>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">No matching commands.</p>
          ) : (
            filtered.map((cmd, i) => (
              <button
                key={cmd.id}
                onMouseEnter={() => setActive(i)}
                onClick={() => runCmd(i)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                  i === active ? 'bg-primary/10 text-primary' : 'text-foreground hover:bg-secondary',
                )}
              >
                <cmd.icon className={cn('h-4 w-4 shrink-0', i === active ? 'text-primary' : 'text-muted-foreground')} />
                <span className="flex-1 truncate">{cmd.label}</span>
                <span className="shrink-0 text-[10px] uppercase tracking-wider text-muted-foreground">{cmd.group}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
