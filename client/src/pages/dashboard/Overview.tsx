import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, Users2, CheckCircle2, TrendingUp, ArrowRight } from 'lucide-react';
import { PageHeader, StatCard, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge, statusStyles } from '@/components/ui/badge';
import { analyticsApi, notificationsApi } from '@/services/features';
import { tasksApi } from '@/services/tasks';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { AnalyticsResponse, Task, AppNotification } from '@/types';

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

export function Overview() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [a, t, n] = await Promise.all([
          analyticsApi.get(30),
          tasksApi.list('todo'),
          notificationsApi.list(),
        ]);
        if (!active) return;
        setAnalytics(a);
        setTasks(t.tasks);
        setNotifications(n.notifications);
      } catch {
        /* keep going with empty state */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const openDeals = useMemo(
    () =>
      analytics
        ? ['lead', 'qualified', 'proposal'].reduce((sum, s) => sum + (analytics.pipeline[s] ?? 0), 0)
        : 0,
    [analytics],
  );

  const totalPipeline = useMemo(
    () => (analytics ? Object.values(analytics.pipeline).reduce((a, b) => a + b, 0) : 0),
    [analytics],
  );

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user?.name?.split(' ')[0] ?? 'there'}`}
        description="Here's what's happening across your workspace today."
        actions={
          <Link to="/dashboard/pipeline">
            <Button size="sm" icon={<ArrowRight className="h-4 w-4" />}>
              Open pipeline
            </Button>
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Pipeline value"
          value={formatCurrency(analytics?.pipelineValue ?? 0)}
          change={<span className="text-emerald-600 dark:text-emerald-400">across all open deals</span>}
          icon={<DollarSign className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Open deals"
          value={String(openDeals)}
          change={<span className="text-muted-foreground">in your active funnel</span>}
          icon={<Users2 className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Total contacts"
          value={String(analytics?.totals.contacts ?? 0)}
          change={<span className="text-muted-foreground">all-time</span>}
          icon={<TrendingUp className="h-4 w-4" />}
          loading={loading}
        />
        <StatCard
          label="Tasks remaining"
          value={String(tasks.length)}
          change={
            tasks.length > 0 ? (
              <Link to="/dashboard/tasks" className="font-medium text-primary hover:underline">
                View tasks →
              </Link>
            ) : (
              <span className="text-muted-foreground">all done 🎉</span>
            )
          }
          icon={<CheckCircle2 className="h-4 w-4" />}
          loading={loading}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Tasks + pipeline split */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Upcoming tasks</CardTitle>
              <CardDescription>Your open to-dos, nearest due date first.</CardDescription>
            </div>
            <Link to="/dashboard/tasks" className="text-sm font-medium text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="skeleton h-14 w-full" />
                ))}
              </div>
            ) : tasks.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6" />}
                title="You're all caught up"
                description="No open tasks. Create one to keep momentum."
                action={
                  <Link to="/dashboard/tasks">
                    <Button size="sm">Create a task</Button>
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-border">
                {tasks.slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-3">
                    <span className={statusStyles[t.priority]}>
                      <Badge>{t.priority.replace('_', ' ')}</Badge>
                    </span>
                    <span className="text-sm font-medium text-foreground">{t.title}</span>
                    <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                      {t.dueDate ? formatDate(t.dueDate) : 'No due date'}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 border-t border-border pt-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">Pipeline split</span>
                <span className="text-xs text-muted-foreground">{totalPipeline} deals total</span>
              </div>
              <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
                {analytics &&
                  ['lead', 'qualified', 'proposal', 'won', 'lost'].map((s) => {
                    const count = analytics.pipeline[s] ?? 0;
                    if (!count) return null;
                    return (
                      <div
                        key={s}
                        title={s}
                        style={{ width: `${(count / Math.max(totalPipeline, 1)) * 100}%` }}
                        className={statusStyles[s] ?? 'bg-muted'}
                      />
                    );
                  })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Latest updates</CardDescription>
            </div>
            <Link to="/dashboard/activity" className="text-sm font-medium text-primary hover:underline">
              All
            </Link>
          </CardHeader>
          <CardContent>
            {notifications.length === 0 ? (
              <EmptyState
                icon={<TrendingUp className="h-6 w-6" />}
                title="No notifications"
                description="We'll let you know when there's something new."
              />
            ) : (
              <ul className="space-y-3">
                {notifications.slice(0, 4).map((n) => (
                  <li key={n.id} className="rounded-lg border border-border/70 p-3">
                    <p className="text-sm font-medium text-foreground">{n.title}</p>
                    {n.body && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.body}</p>}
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