import { useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  KanbanSquare,
  CheckSquare,
  Activity,
  User,
  Settings,
  Shield,
  LogOut,
  X,
  Brain,
  Target,
  FolderKanban,
  Repeat,
  CalendarDays,
  NotebookPen,
  Lightbulb,
  Users,
  BrainCircuit,
  ShieldCheck,
  Network,
  FlaskConical,
} from 'lucide-react';
import { Logo } from '@/components/ui/logo';
import { Avatar } from '@/components/ui/avatar';
import { FastLink } from '@/components/ui/FastLink';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import type { RouteKey } from '@/lib/prefetch';

const items: { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean; route: RouteKey }[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true, route: 'overview' },
  { to: '/dashboard/brain', label: 'Brain', icon: Brain, route: 'brain' },
  { to: '/dashboard/goals', label: 'Goals', icon: Target, route: 'goals' },
  { to: '/dashboard/graph', label: 'Life Graph', icon: Network, route: 'graph' },
  { to: '/dashboard/whatif', label: 'What-If', icon: FlaskConical, route: 'whatif' },
  { to: '/dashboard/projects', label: 'Projects', icon: FolderKanban, route: 'projects' },
  { to: '/dashboard/pipeline', label: 'Pipeline', icon: KanbanSquare, route: 'pipeline' },
  { to: '/dashboard/tasks', label: 'Tasks', icon: CheckSquare, route: 'tasks' },
  { to: '/dashboard/habits', label: 'Habits', icon: Repeat, route: 'habits' },
  { to: '/dashboard/calendar', label: 'Calendar', icon: CalendarDays, route: 'calendar' },
  { to: '/dashboard/notes', label: 'Notes', icon: NotebookPen, route: 'notes' },
  { to: '/dashboard/ideas', label: 'Ideas', icon: Lightbulb, route: 'ideas' },
  { to: '/dashboard/memory', label: 'Memory', icon: BrainCircuit, route: 'memory' },
  { to: '/dashboard/people', label: 'People', icon: Users, route: 'people' },
  { to: '/dashboard/activity', label: 'Activity', icon: Activity, route: 'activity' },
  { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart3, route: 'analytics' },
  { to: '/dashboard/profile', label: 'Profile', icon: User, route: 'profile' },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings, route: 'settings' },
  { to: '/dashboard/privacy', label: 'Privacy', icon: ShieldCheck, route: 'privacy' },
];

export function Sidebar({ mobileOpen, onCloseMobile }: { mobileOpen: boolean; onCloseMobile: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const isAdmin = user?.role === 'admin';

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <Logo />
        <button
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="rounded-md p-1 text-muted-foreground hover:bg-secondary lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((item) => (
          <FastLink
            key={item.to}
            to={item.to}
            end={item.end}
            prefetch={item.route}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              )
            }
          >
            <item.icon className="h-[18px] w-[18px]" />
            {item.label}
          </FastLink>
        ))}

        {isAdmin && (
          <FastLink
            to="/dashboard/admin"
            prefetch="admin"
            onClick={onCloseMobile}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              )
            }
          >
            <Shield className="h-[18px] w-[18px]" />
            Admin
          </FastLink>
        )}
      </nav>

      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-lg p-2">
          <Avatar name={user?.name} src={user?.avatarUrl} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{user?.name}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            aria-label="Log out"
            title="Log out"
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-card lg:block">{nav}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCloseMobile} aria-hidden />
          <aside className="absolute left-0 top-0 h-full w-72 border-r border-border bg-card shadow-xl">
            {nav}
          </aside>
        </div>
      )}
    </>
  );
}