import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Sparkles } from 'lucide-react';
import { SectionHeading } from '@/components/landing/SectionHeading';
import { Reveal } from '@/components/ui/reveal';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';

interface Plan {
  name: string;
  monthly: number;
  yearly: number;
  tagline: string;
  features: string[];
  cta: string;
  highlight?: boolean;
}

const plans: Plan[] = [
  {
    name: 'Free',
    monthly: 0,
    yearly: 0,
    tagline: 'For individuals getting organized',
    features: ['Up to 3 contacts', 'Basic task list', 'Personal dashboard', 'Email support'],
    cta: 'Start for free',
  },
  {
    name: 'Pro',
    monthly: 12,
    yearly: 10,
    tagline: 'For growing teams that close',
    features: [
      'Unlimited contacts & deals',
      'Full analytics suite',
      'Unlimited tasks & priorities',
      'Advanced pipeline views',
      'Priority support',
    ],
    cta: 'Start 14-day trial',
    highlight: true,
  },
  {
    name: 'Business',
    monthly: 29,
    yearly: 24,
    tagline: 'For organizations at scale',
    features: [
      'Everything in Pro',
      'Admin controls & roles',
      'Team activity logs',
      'Custom fields & tags',
      'Dedicated success manager',
    ],
    cta: 'Talk to sales',
  },
];

export function Pricing() {
  const [yearly, setYearly] = useState(true);
  const price = (m: number, y: number) => (yearly ? y : m);

  return (
    <section id="pricing" className="section-pad">
      <div className="container-site">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple pricing that scales with you"
          subtitle="Start free. Upgrade when your team grows. Cancel anytime — no hidden fees."
        />

        {/* Billing toggle */}
        <Reveal className="mt-10 flex items-center justify-center gap-3">
          <span className={cn('text-sm font-medium', !yearly ? 'text-foreground' : 'text-muted-foreground')}>Monthly</span>
          <button
            role="switch"
            aria-checked={yearly}
            aria-label="Toggle yearly billing"
            onClick={() => setYearly((v) => !v)}
            className={cn('relative inline-flex h-6 w-11 items-center rounded-full transition-colors', yearly ? 'bg-primary' : 'bg-input')}
          >
            <span className={cn('inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform', yearly ? 'translate-x-[26px]' : 'translate-x-[3px]')} />
          </button>
          <span className={cn('text-sm font-medium', yearly ? 'text-foreground' : 'text-muted-foreground')}>
            Yearly <span className="ml-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">Save 2 months</span>
          </span>
        </Reveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {plans.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.08}>
              <div
                className={cn(
                  'relative flex h-full flex-col rounded-2xl border bg-card p-8',
                  p.highlight
                    ? 'border-primary/40 shadow-xl shadow-primary/10 ring-1 ring-primary/20'
                    : 'border-border',
                )}
              >
                {p.highlight && (
                  <span className="absolute -top-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                    <Sparkles className="h-3 w-3" /> Most popular
                  </span>
                )}
                <h3 className="text-lg font-semibold text-foreground">{p.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>
                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-5xl font-bold tracking-tight text-foreground">
                    {price(p.monthly, p.yearly) === 0 ? '$0' : formatCurrency(price(p.monthly, p.yearly))}
                  </span>
                  <span className="text-sm text-muted-foreground">/mo</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {price(p.monthly, p.yearly) === 0 ? 'free forever' : `billed ${yearly ? 'yearly' : 'monthly'}`}
                </p>

                <ul className="mt-8 flex-1 space-y-3">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm text-foreground/90">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      {f}
                    </li>
                  ))}
                </ul>

                <Link to="/register" className="mt-8">
                  <Button variant={p.highlight ? 'primary' : 'outline'} className={cn('w-full', !p.highlight && 'bg-background')}>
                    {p.cta}
                  </Button>
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}