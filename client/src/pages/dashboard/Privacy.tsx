import { toast } from 'sonner';
import { ShieldCheck, Trash2, Lock, Eye, RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { clearApiCache } from '@/services/api';

const AI_ACCESS = [
  { module: 'Goals & milestones', access: 'Allowed when you ask' },
  { module: 'Projects & tasks', access: 'Allowed when you ask' },
  { module: 'Notes & ideas', access: 'Allowed when you ask' },
  { module: 'Habits & calendar', access: 'Allowed when you ask' },
  { module: 'People & interactions', access: 'Allowed when you ask' },
  { module: 'AI conversations', access: 'Used to keep context' },
];

const PRINCIPLES = [
  {
    icon: Lock,
    title: 'Only your data, only on request',
    body: 'The Brain retrieves only records that belong to your account — and only the context relevant to your question. It never receives the whole database.',
  },
  {
    icon: Eye,
    title: 'Suggest → Confirm → Apply',
    body: 'AI actions never run silently. Every action shows what it will do and asks before touching your data.',
  },
  {
    icon: ShieldCheck,
    title: 'Explainability built in',
    body: 'Recommendations always show a "Why?" — the factors behind them — so you can judge, not just obey.',
  },
  {
    icon: RefreshCw,
    title: 'Nothing is deleted without you',
    body: 'LifeOS never auto-deletes. Cleanup suggestions are only ever suggestions.',
  },
];

/** Life Firewall (FR-14) — AI transparency + data controls. */
export function Privacy() {
  return (
    <>
      <PageHeader title="Privacy" description="Your data firewall between you and the AI." />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" /> AI data access
          </CardTitle>
          <CardDescription>
            The LifeOS Brain accesses your modules only to answer the questions you ask. Access is scoped to your account and logged per conversation.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {AI_ACCESS.map((row) => (
              <li key={row.module} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-foreground">{row.module}</span>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
                  {row.access}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {PRINCIPLES.map((p) => (
          <Card key={p.title}>
            <CardContent className="flex gap-3 pt-5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <p.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">{p.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{p.body}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Local controls</CardTitle>
          <CardDescription>Client-side data the app keeps to feel fast.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-foreground">Cached API responses</p>
              <p className="text-xs text-muted-foreground">Short-lived (~20s) response memory for instant navigation. Contains no credentials.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              icon={<Trash2 className="h-4 w-4" />}
              onClick={() => {
                clearApiCache();
                toast.success('Local cache cleared');
              }}
            >
              Clear now
            </Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}