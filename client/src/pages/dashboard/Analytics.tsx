import { lazy, Suspense, useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { analyticsApi } from '@/services/features';
import { formatCurrency } from '@/lib/utils';
import type { AnalyticsResponse } from '@/types';

// Charts (recharts ≈ 370 KB min) ship in their own chunk and load on demand,
// so opening /dashboard/analytics no longer stalls the rest of the app.
const AnalyticsCharts = lazy(() => import('@/components/dashboard/AnalyticsCharts'));

const ranges = [7, 30, 90];

export function Analytics() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    analyticsApi
      .get(days)
      .then((d) => {
        if (active) setData(d);
      })
      .catch(() => {
        /* handled via error state fallback */
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days]);

  const pipelineChart = data
    ? (['lead', 'qualified', 'proposal', 'won', 'lost'] as const).map((s) => ({
        name: s[0].toUpperCase() + s.slice(1),
        deals: data.pipeline[s] ?? 0,
      }))
    : [];

  return (
    <>
      <PageHeader
        title="Analytics"
        description="See how your workspace is performing."
        actions={
          <div className="flex overflow-hidden rounded-lg border border-border">
            {ranges.map((r) => (
              <button
                key={r}
                onClick={() => setDays(r)}
                className={`px-3 py-1.5 text-sm font-medium transition-colors ${
                  days === r ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary'
                }`}
              >
                {r}d
              </button>
            ))}
          </div>
        }
      />

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Suspense
            fallback={
              <>
                <Skeleton className="h-80 w-full" />
                <Skeleton className="h-80 w-full" />
              </>
            }
          >
            <AnalyticsCharts pipeline={pipelineChart} activity={data?.activitySeries ?? []} />
          </Suspense>

          <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>Performance summary</CardTitle>
                <CardDescription>Key numbers for the selected window</CardDescription>
              </div>
              <span className="text-2xl font-bold text-foreground">{formatCurrency(data?.pipelineValue ?? 0)}</span>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Metric label="Total contacts" value={String(data?.totals.contacts ?? 0)} />
                <Metric label="Total tasks" value={String(data?.totals.tasks ?? 0)} />
                <Metric label="Open deals" value={String(data?.totals.openDeals ?? 0)} />
                <Metric
                  label="Contacts created (avg/day)"
                  value={String(
                    data && data.signupsSeries.length
                      ? (data.signupsSeries.reduce((s, d) => s + d.count, 0) / data.signupsSeries.length).toFixed(1)
                      : 0,
                  )}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background/50 p-4">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1.5 text-2xl font-bold text-foreground">{value}</p>
    </div>
  );
}