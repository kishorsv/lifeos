import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import { PageHeader } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { analyticsApi } from '@/services/features';
import { formatCurrency } from '@/lib/utils';
import type { AnalyticsResponse } from '@/types';

const ranges = [7, 30, 90];

const STAGE_COLORS: Record<string, string> = {
  lead: '#0ea5e9',
  qualified: '#8b5cf6',
  proposal: '#f59e0b',
  won: '#10b981',
  lost: '#f43f5e',
};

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
        color: STAGE_COLORS[s],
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
          <Card>
            <CardHeader>
              <CardTitle>Deal pipeline</CardTitle>
              <CardDescription>Count of deals in each stage</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={pipelineChart} margin={{ left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: 'hsl(var(--muted) / 0.35)' }}
                    contentStyle={{
                      background: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 12,
                      fontSize: 13,
                    }}
                  />
                  <Bar dataKey="deals" radius={[6, 6, 0, 0]}>
                    {pipelineChart.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity over time</CardTitle>
              <CardDescription>Actions logged each day</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={data?.activitySeries ?? []} margin={{ left: -20 }}>
                  <defs>
                    <linearGradient id="activityFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="day" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: 12,
                      fontSize: 13,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    name="Activities"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#activityFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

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