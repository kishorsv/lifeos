import { useState, useRef, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Search, Plus, User, Settings, LogOut, UserPlus } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/themeToggle';
import { Avatar } from '@/components/ui/avatar';
import { NotificationsBell } from '@/components/dashboard/NotificationsBell';
import { useAuth } from '@/hooks/useAuth';

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLDivElement>(null);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/dashboard/pipeline?search=${encodeURIComponent(q)}` : '/dashboard/pipeline');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <button
        onClick={onOpenMenu}
        aria-label="Open menu"
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground hover:bg-secondary lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <form onSubmit={onSearch} className="relative hidden flex-1 sm:block sm:max-w-sm" role="search">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search pipeline…"
          aria-label="Search"
          className="h-9 w-full rounded-lg border border-input bg-secondary/50 pl-9 pr-3 text-sm transition-colors focus:bg-background focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      </form>

      <div className="ml-auto flex items-center gap-1.5">
        <div className="relative" ref={addRef}>
          <button
            onClick={() => setAddOpen((v) => !v)}
            aria-label="Quick add"
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90"
          >
            <Plus className="h-4 w-4" /> <span className="hidden sm:inline">New</span>
          </button>
          {addOpen && (
            <div
              className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-xl border border-border bg-popover py-1 shadow-xl"
              role="menu"
            >
              {[
                { label: 'New contact', icon: UserPlus, to: '/dashboard/pipeline?open=contact' },
                { label: 'New task', icon: Plus, to: '/dashboard/tasks?open=task' },
              ].map((item) => (
                <button
                  key={item.label}
                  role="menuitem"
                  onClick={() => {
                    setAddOpen(false);
                    navigate(item.to);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
                >
                  <item.icon className="h-4 w-4 text-muted-foreground" />
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <NotificationsBell />
        <ThemeToggle />

        <div className="relative ml-1" ref={userRef}>
          <button
            onClick={() => setUserMenuOpen((v) => !v)}
            aria-label="Account menu"
            aria-expanded={userMenuOpen}
            className="rounded-lg p-0.5 transition-opacity hover:opacity-80"
          >
            <Avatar name={user?.name} src={user?.avatarUrl} size="sm" />
          </button>
          {userMenuOpen && (
            <div
              className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-border bg-popover py-1.5 shadow-xl"
              role="menu"
            >
              <div className="border-b border-border px-4 py-2.5">
                <p className="truncate text-sm font-semibold text-foreground">{user?.name}</p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
              {[
                { icon: User, label: 'Profile', to: '/dashboard/profile' },
                { icon: Settings, label: 'Settings', to: '/dashboard/settings' },
              ].map((item) => (
                <button
                  key={item.label}
                  role="menuitem"
                  onClick={() => {
                    setUserMenuOpen(false);
                    navigate(item.to);
                  }}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-foreground transition-colors hover:bg-secondary"
                >
                  <item.icon className="h-4 w-4 text-muted-foreground" />
                  {item.label}
                </button>
              ))}
              <div className="my-1 border-t border-border" />
              <button
                role="menuitem"
                onClick={async () => {
                  await logout();
                  navigate('/login');
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-destructive transition-colors hover:bg-destructive/10"
              >
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}