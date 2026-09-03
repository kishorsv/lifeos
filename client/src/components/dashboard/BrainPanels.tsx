import { useEffect, useState } from 'react';
import { Gauge, ListChecks, CalendarCheck, TrendingUp, Timer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/dashboard/common';
import { aiApi } from '@/services/ai';
import { formatDate } from '@/lib/utils';
import type { LifeScore, ScoredTask, WeeklyReview } from '@/types/v3';

const BREAKDOWN_LABELS: Record<string, string> = {
  goals: 'Goals',
  tasks: 'Tasks',
  projects: 'Projects',
  habits: 'Habits',
  focus: 'Focus',
};

/** Life Score + Next Best Actions + Weekly Review (FR-05/25/26/23). */
export function BrainPanels() {
  const [score, setScore] = useState<LifeScore | null>(null);
  const [next, setNext] = useState<ScoredTask[] | null>(null);
  const [review, setReview] = useState<WeeklyReview | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([aiApi.lifeScore(), aiApi.nextBest(), aiApi.weeklyReview()])
      .then(([s, n, r]) => {
        if (active) {
          setScore(s);
          setNext(n);
          setReview(r);
        }
      })
      .catch(() => {
        if (active) {
          setScore({});
          setNext([]);
          setReview({});
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const s = score?.score ?? null;

  return (
    <div className="grid gap-6">
      {/* Life Score */}
      <Card>
        <CardHeader className="flex-row items-center gap-2 space-y-0">
          <Gauge className="h-4 w-4 text-primary" />
          <div>
            <CardTitle>Life Score</CardTitle>
            <CardDescription>Transparent, activity-based — never a measure of your worth</CardDescription>
          </div>
          <span className="ml-auto text-3xl font-bold text-foreground">
            {s === null ? <Skeleton className="h-8 w-14" /> : s}
          </span>
        </CardHeader>
        <CardContent className="space-y-3">
          {s === null ? (
            <Skeleton className="h-2.5 w-full" />
          ) : (
            <div className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-[width] duration-700"
                style={{ width: `${Math.max(0, Math.min(100, s))}%` }}
              />
            </div>
          )}
          {score?.summary && <p className="text-sm text-muted-foreground">{score.summary}</p>}
          {score?.breakdown && Object.keys(score.breakdown).length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {Object.entries(score.breakdown).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2 text-xs">
                  <span className="w-20 shrink-0 text-muted-foreground">{BREAKDOWN_LABELS[k] ?? k}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary/70" style={{ width: `${Math.max(0, Math.min(100, v))}%` }} />
                  </div>
                  <span className="w-8 text-right font-medium text-foreground">{v}</span>
                </div>
              ))}
            </div>
          )}
          {typeof score?.trend === 'number' && score.trend !== 0 && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TrendingUp className={`h-3.5 w-3.5 ${score.trend > 0 ? 'text-emerald-500' : 'rotate-180 text-amber-500'}`} />
              {score.trend > 0 ? '+' : ''}
              {score.trend} vs last week
            </p>
          )}
        </CardContent>
      </Card>
      {/* Next Best Actions */}
      <Card>
        <CardHeader className="flex-row items-center gap-2 space-y-0">
          <ListChecks className="h-4 w-4 text-primary" />
          <div>
            <CardTitle>Next Best Actions</CardTitle>
            <CardDescription>Every recommendation explains itself</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {next === null ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : next.length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="h-6 w-6" />}
              title="Nothing urgent right now"
              description="Add tasks with deadlines and the Brain will rank them here."
            />
          ) : (
            <ul className="space-y-2.5">
              {next.slice(0, 5).map((t, i) => (
                <li key={t.id ?? i} className="rounded-xl border border-border/70 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-foreground">{t.title ?? 'Task'}</p>
                    {typeof t.effortMinutes === 'number' && (
                      <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                        <Timer className="h-3 w-3" /> {t.effortMinutes}m
                      </span>
                    )}
                  </div>
                  {t.dueDate && <p className="mt-0.5 text-xs text-muted-foreground">Due {formatDate(t.dueDate)}</p>}
                  {t.why && (
                    <p className="mt-1.5 rounded-md bg-secondary px-2 py-1.5 text-xs leading-relaxed text-muted-foreground">
                      <span className="font-semibold text-foreground">Why? </span>
                      {t.why}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Weekly Review */}
      {review && (review.summary || (review.highlights && review.highlights.length > 0)) && (
        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <CalendarCheck className="h-4 w-4 text-primary" />
            <div>
              <CardTitle>Weekly review</CardTitle>
              <CardDescription>
                {typeof review.completed === 'number' ? `${review.completed} tasks completed` : 'Your week at a glance'}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {review.summary && <p className="text-sm leading-relaxed text-foreground">{review.summary}</p>}
            {review.highlights && review.highlights.length > 0 && (
              <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
                {review.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}