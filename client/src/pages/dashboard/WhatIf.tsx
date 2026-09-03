import { useState } from 'react';
import { toast } from 'sonner';
import { FlaskConical, Sparkles, Info } from 'lucide-react';
import { PageHeader, EmptyState } from '@/components/dashboard/common';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { aiApi } from '@/services/ai';
import { errText } from '@/components/dashboard/v3shared';
import type { WhatIfResult } from '@/types/v3';

const PRESETS = [
  'Spend 2 hours every day on my top goal',
  'Double my weekly deep-work hours',
  'Move my deadline one month earlier',
];

function fmtVal(v: unknown): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') return String(Math.round(v * 10) / 10);
  return String(v);
}

/** What-If Simulator (FR-02 / §22) — hypothetical planning, clearly labeled estimated. */
export function WhatIf() {
  const [scenario, setScenario] = useState('');
  const [hours, setHours] = useState(2);
  const [days, setDays] = useState(30);
  const [focus, setFocus] = useState('my top goal');
  const [result, setResult] = useState<WhatIfResult | null>(null);
  const [running, setRunning] = useState(false);

  const run = async (text?: string) => {
    const s = (text ?? scenario).trim();
    if (!s || running) return;
    setRunning(true);
    setResult(null);
    try {
      setResult(await aiApi.whatIf(s));
    } catch (e) {
      toast.error(errText(e));
    } finally {
      setRunning(false);
    }
  };

  const compose = () => `Spend ${hours} hours every day on ${focus} for ${days} days`;

  return (
    <>
      <PageHeader
        title="What-If"
        description="Test a scenario against your real plan — without changing a thing."
      />

      {/* Controls */}
      <Card>
        <CardContent className="space-y-4 pt-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run();
            }}
            className="relative"
          >
            <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
            <Input
              value={scenario}
              onChange={(e) => setScenario(e.target.value)}
              placeholder="What if I spend 2 hours every day on my portfolio?"
              aria-label="Describe your scenario"
              className="pl-9 pr-24"
            />
            <button
              type="submit"
              disabled={running || !scenario.trim()}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              Simulate
            </button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => {
                  setScenario(p);
                  void run(p);
                }}
                className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Sliders → compose a scenario */}
          <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
            <label className="block text-xs">
              <span className="flex justify-between text-muted-foreground">
                Hours / day <span className="font-semibold text-foreground">{hours}h</span>
              </span>
              <input
                type="range"
                min={1}
                max={6}
                value={hours}
                onChange={(e) => setHours(Number(e.target.value))}
                className="mt-2 w-full accent-[hsl(var(--ai-1))]"
                aria-label="Hours per day"
              />
            </label>
            <label className="block text-xs">
              <span className="flex justify-between text-muted-foreground">
                Horizon <span className="font-semibold text-foreground">{days}d</span>
              </span>
              <input
                type="range"
                min={7}
                max={90}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="mt-2 w-full accent-[hsl(var(--ai-1))]"
                aria-label="Time horizon in days"
              />
            </label>
            <label className="block text-xs">
              <span className="text-muted-foreground">Focus</span>
              <Select value={focus} onChange={(e) => setFocus(e.target.value)} className="mt-1.5 h-9 text-sm">
                <option value="my top goal">my top goal</option>
                <option value="my most active project">my most active project</option>
                <option value="learning new skills">learning new skills</option>
                <option value="health and fitness">health and fitness</option>
              </Select>
            </label>
          </div>
          <Button size="sm" variant="outline" loading={running} onClick={() => void run(compose())}>
            Simulate composed scenario
          </Button>
          <p className="text-xs italic text-muted-foreground">“{compose()}”</p>
        </CardContent>
      </Card>

      {/* Split-screen result (§22) */}
      {running ? (
        <Card className="mt-6">
          <CardContent className="py-10 text-center">
            <p className="eyebrow-ai justify-center">
              <Sparkles className="h-3.5 w-3.5" /> Simulating scenario
            </p>
            <p className="ai-dots mt-3" aria-hidden><span /><span /><span /></p>
          </CardContent>
        </Card>
      ) : result ? (
        result.error ? (
          <Card className="mt-6">
            <CardContent className="py-8">
              <EmptyState icon={<FlaskConical className="h-6 w-6" />} title="Couldn't simulate that" description={result.error} />
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm uppercase tracking-wider text-muted-foreground">Current plan</CardTitle>
                </CardHeader>
                <CardContent>
                  <dl className="space-y-2 text-sm">
                    {Object.entries(result.current ?? {}).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3">
                        <dt className="capitalize text-muted-foreground">{k.replace(/([A-Z])/g, ' $1').toLowerCase()}</dt>
                        <dd className="font-medium text-foreground">{fmtVal(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
              <Card className="border-primary/40">
                <CardHeader className="flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm uppercase tracking-wider text-primary">Scenario</CardTitle>
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">ESTIMATED</span>
                </CardHeader>
                <CardContent>
                  <dl className="space-y-2 text-sm">
                    {Object.entries(result.projected ?? {}).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3">
                        <dt className="capitalize text-muted-foreground">{k.replace(/([A-Z])/g, ' $1').toLowerCase()}</dt>
                        <dd className="ai-gradient-text font-semibold">{fmtVal(v)}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            </div>
            {result.summary && (
              <Card className="mt-4">
                <CardContent className="pt-5">
                  <p className="eyebrow-ai">
                    <Info className="h-3.5 w-3.5" /> Read-out
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-foreground">{result.summary}</p>
                  <p className="mt-3 text-[11px] text-muted-foreground">
                    Estimates are directional — not predictions. Your real plan never changes unless you apply it.
                  </p>
                </CardContent>
              </Card>
            )}
          </>
        )
      ) : (
        <Card className="mt-6">
          <CardContent>
            <EmptyState
              icon={<FlaskConical className="h-6 w-6" />}
              title="Run your first simulation"
              description="Drag the sliders or describe any scenario — LifeOS compares it with your current plan."
            />
          </CardContent>
        </Card>
      )}
    </>
  );
}