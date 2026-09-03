import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSign, Users2, CheckCircle2, TrendingUp, ArrowRight, Sparkles, Clock3 } from 'lucide-react';
import { StatCard, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge, statusStyles } from '@/components/ui/badge';
import { analyticsApi, notificationsApi } from '@/services/features';
import { tasksApi } from '@/services/tasks';
import { aiApi } from '@/services/ai';
import { useAuth } from '@/hooks/useAuth';
import { formatCurrency, formatDate } from '@/lib/utils';
import type { AnalyticsResponse, Task, AppNotification } from '@/types';
import type { ScoredTask, WeeklyReview } from '@/types/v3';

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
  const [next, setNext] = useState<ScoredTask | null>(null);
  const [insight, setInsight] = useState<WeeklyReview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [a, t, n, nb, wr] = await Promise.all([
          analyticsApi.get(30),
          tasksApi.list('todo'),
          notificationsApi.list(),
          aiApi.nextBest().catch(() => [] as ScoredTask[]),
          aiApi.weeklyReview().catch(() => null as WeeklyReview | null),
        ]);
        if (!active) return;
        setAnalytics(a);
        setTasks(t.tasks);
        setNotifications(n.notifications);
        setNext(nb[0] ?? null);
        setInsight(wr);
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

  const insightText = insight?.summary ?? insight?.highlights?.[0] ?? null;

  return (
    <>
      {/* ——— Signature hero (§10/§61) ——— */}
      <div className="relative">
        <div className="ambient" aria-hidden>
          <span className="ambient-b" aria-hidden />
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">
              Today ·{' '}
              {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="mt-2 text-3xl font-bold uppercase tracking-tight sm:text-4xl">
              {greeting()}, <span className="ai-gradient-text">{user?.name?.split(' ')[0] ?? 'there'}</span>
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">Here's what matters today.</p>
          </div>
          <Link to="/dashboard/pipeline">
            <Button size="sm" icon={<ArrowRight className="h-4 w-4" />}>
              Open pipeline
            </Button>
          </Link>
        </div>

        {/* ——— Next Best Action hero (§11) ——— */}
        <section className="glow-hero mt-8 rounded-2xl p-6 sm:p-7 animate-page-in" aria-label="Next best action">
          <p className="eyebrow-ai">
            <Sparkles className="h-3.5 w-3.5" /> Next best action
          </p>
          {loading ? (
            <div className="mt-4 space-y-3">
              <div className="skeleton h-7 w-2/3" />
              <div className="skeleton h-4 w-1/3" />
            </div>
          ) : next ? (
            <>
              <h2 className="mt-3 text-xl font-semibold leading-snug text-foreground sm:text-2xl">{next.title}</h2>
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {typeof next.effortMinutes === 'number' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1">
                    <Clock3 className="h-3 w-3" /> {next.effortMinutes} min
                  </span>
                )}
                {next.priority && (
                  <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1 capitalize">
                    {next.priority} priority
                  </span>
                )}
                {next.dueDate && <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-1">Due {formatDate(next.dueDate)}</span>}
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-1 font-medium text-primary">High impact</span>
              </div>
              {next.why && (
                <div className="mt-4 rounded-xl border border-border/70 bg-secondary/40 p-3.5">
                  <p className="eyebrow">Why?</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{next.why}</p>
                </div>
              )}
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to="/dashboard/tasks">
                  <Button size="sm">Start now</Button>
                </Link>
                <Link to="/dashboard/calendar">
                  <Button size="sm" variant="outline">Schedule</Button>
                </Link>
                <Link to="/dashboard/brain">
                  <Button size="sm" variant="ghost" icon={<Sparkles className="h-4 w-4" />}>Ask the Brain</Button>
                </Link>
              </div>
            </>
          ) : (
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Nothing urgent right now. Add tasks with deadlines — the Brain will surface exactly what to do next.
            </p>
          )}
        </section>

        {/* ——— LifeOS Insight (§12) ——— */}
        {insightText && (
          <section className="card-premium mt-4 rounded-2xl border border-border bg-card/70 p-5" aria-label="LifeOS insight">
            <p className="eyebrow-ai">
              <Sparkles className="h-3.5 w-3.5" /> LifeOS insight
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">{insightText}</p>
            <div className="ai-line mt-4" aria-hidden />
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to="/dashboard/brain">
                <Button size="sm" variant="outline">View full review</Button>
              </Link>
              <Link to="/dashboard/tasks">
                <Button size="sm" variant="ghost">Create tasks</Button>
              </Link>
            </div>
          </section>
        )}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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