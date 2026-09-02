import { UserPlus, SlidersHorizontal, Workflow, Rocket, LineChart } from 'lucide-react';
import { SectionHeading } from '@/components/landing/SectionHeading';
import { Reveal } from '@/components/ui/reveal';

const steps = [
  { icon: UserPlus, title: 'Create account', desc: 'Sign up in seconds with email or Google.' },
  { icon: SlidersHorizontal, title: 'Configure your workspace', desc: 'Set your profile, preferences and brand.' },
  { icon: Workflow, title: 'Add deals & tasks', desc: 'Put your pipeline and follow-ups into LifeOS.' },
  { icon: Rocket, title: 'Move work forward', desc: 'Qualify, propose and close with your team.' },
  { icon: LineChart, title: 'Track your progress', desc: 'Watch analytics turn activity into insight.' },
];

export function HowItWorks() {
  return (
    <section id="about" className="section-pad">
      <div className="container-site">
        <SectionHeading
          eyebrow="How it works"
          title="From zero to organized in five steps"
          subtitle="Get up and running in minutes — no consultants, no configuration marathons."
        />

        <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.08}>
              <div className="relative flex h-full flex-col rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/30">
                <div className="flex items-center justify-between">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <s.icon className="h-5 w-5" />
                  </div>
                  <span className="text-3xl font-bold text-muted-foreground/20">0{i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold text-foreground">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}