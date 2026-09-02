import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Shield, Trash2, RefreshCw, Activity as ActivityIcon } from 'lucide-react';
import { PageHeader, StatCard } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { adminApi } from '@/services/features';
import { ApiError } from '@/services/api';
import { timeAgo } from '@/lib/utils';

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  avatarUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
}

interface AdminActivity {
  id: string;
  type: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  email: string;
}

export function Admin() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [activity, setActivity] = useState<AdminActivity[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (term?: string) => {
    setLoading(true);
    try {
      const [s, u, a] = await Promise.all([adminApi.stats(), adminApi.users(term), adminApi.activity()]);
      setStats(s);
      setUsers(u.users as AdminUser[]);
      setActivity(a.activity as AdminActivity[]);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setRole = async (user: AdminUser, role: 'user' | 'admin') => {
    try {
      await adminApi.setRole(user.id, role);
      toast.success(`${user.name} is now ${role}`);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, role } : u)));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update role');
    }
  };

  const removeUser = async (user: AdminUser) => {
    if (!window.confirm(`Delete account for ${user.name} (${user.email})? This cannot be undone.`)) return;
    try {
      await adminApi.removeUser(user.id);
      toast.success('User deleted');
      setUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete user');
    }
  };

  return (
    <>
      <PageHeader
        title="Admin"
        description="Workspace administration and monitoring."
        actions={
          <Button variant="outline" size="sm" icon={<RefreshCw className="h-4 w-4" />} onClick={() => load(search)}>
            Refresh
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Users" value={String(stats?.users ?? 0)} loading={loading} />
        <StatCard label="Contacts" value={String(stats?.contacts ?? 0)} loading={loading} />
        <StatCard label="Tasks" value={String(stats?.tasks ?? 0)} loading={loading} />
        <StatCard label="Active sessions" value={String(stats?.activeSessions ?? 0)} loading={loading} />
        <StatCard label="Activity (24h)" value={String(stats?.activity24h ?? 0)} loading={loading} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Users</CardTitle>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load(search)}
              placeholder="Search users…"
              className="h-9 w-52"
            />
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton h-12 w-full" />
                ))}
              </div>
            ) : users.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">No users found.</p>
            ) : (
              <ul className="divide-y divide-border">
                {users.map((u) => (
                  <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Avatar name={u.name} src={u.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{u.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                    </div>
                    <Badge className={u.role === 'admin' ? 'bg-violet-500/10 text-violet-700 dark:text-violet-300' : 'bg-muted text-muted-foreground'}>
                      {u.role}
                    </Badge>
                    <select
                      aria-label="Change role"
                      value={u.role}
                      onChange={(e) => setRole(u, e.target.value as 'user' | 'admin')}
                      className="rounded-md border border-border bg-background px-1.5 py-1 text-xs font-medium text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                    <button
                      onClick={() => removeUser(u)}
                      aria-label={`Delete ${u.name}`}
                      className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <Shield className="h-4 w-4 text-primary" />
            <CardTitle>Recent global activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activity.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No activity recorded.</p>
            ) : (
              <ul className="space-y-3">
                {activity.slice(0, 12).map((a) => (
                  <li key={a.id} className="flex items-start gap-3 rounded-lg border border-border/70 p-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <ActivityIcon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-foreground">{a.type}</p>
                      <p className="truncate text-xs text-muted-foreground">{a.email}</p>
                      <p className="text-[11px] text-muted-foreground/70">{timeAgo(a.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}