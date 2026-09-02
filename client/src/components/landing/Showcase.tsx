import { CheckCircle2 } from 'lucide-react';
import { SectionHeading } from '@/components/landing/SectionHeading';
import { Reveal } from '@/components/ui/reveal';
import { motion } from 'framer-motion';
import { motionSafe } from '@/lib/motion';

const points = [
  'Drag-and-drop deals across five pipeline stages',
  'Attach tasks to contacts and track them to done',
  'See pipeline value and activity trends instantly',
  'Role-based controls — admins manage the workspace',
];

const rows = [
  { stage: 'Lead', count: 42, pct: 70, color: 'bg-sky-500' },
  { stage: 'Qualified', count: 28, pct: 55, color: 'bg-violet-500' },
  { stage: 'Proposal', count: 17, pct: 40, color: 'bg-amber-500' },
  { stage: 'Won', count: 24, pct: 80, color: 'bg-emerald-500' },
];

export function Showcase() {
  return (
    <section id="solutions" className="section-pad bg-secondary/30">
      <div className="container-site grid items-center gap-14 lg:grid-cols-2">
        <div>
          <SectionHeading
            align="left"
            eyebrow="Solutions"
            title={
              <>
                Built for the way <span className="text-gradient">modern sales teams</span> actually work.
              </>
            }
            subtitle="LifeOS turns scattered spreadsheets and follow-up chaos into one calm, visual workspace."
          />
          <ul className="mt-8 space-y-4">
            {points.map((p, i) => (
              <Reveal key={p} delay={i * 0.05}>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <span className="text-[15px] text-foreground/90">{p}</span>
                </li>
              </Reveal>
            ))}
          </ul>
        </div>

        <motion.div
          variants={motionSafe({ hidden: { opacity: 0, x: 30 }, show: { opacity: 1, x: 0, transition: { duration: 0.7 } } })}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-60px' }}
          className="rounded-2xl border border-border bg-card p-6 shadow-xl shadow-black/5"
        >
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Pipeline health</h3>
          <div className="mt-6 space-y-5">
            {rows.map((r) => (
              <div key={r.stage}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-foreground">{r.stage}</span>
                  <span className="text-muted-foreground">{r.count} deals</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${r.pct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full rounded-full ${r.color}`}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 rounded-xl border border-border bg-background/50 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Closed value, this month</p>
            <p className="mt-1 text-3xl font-bold text-foreground">$184,200</p>
            <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">↑ 23% vs last month</span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}