import { motion } from 'framer-motion';
import { Kanban, ListChecks, BarChart3, Zap, ShieldCheck, Puzzle } from 'lucide-react';
import { SectionHeading } from '@/components/landing/SectionHeading';
import { motionSafe, staggerContainer } from '@/lib/motion';

const features = [
  {
    icon: Kanban,
    title: 'Deal pipeline',
    desc: 'A beautiful kanban board to move deals from lead to won — drag, update, and watch your funnel fill up in real time.',
  },
  {
    icon: ListChecks,
    title: 'Unified tasks',
    desc: 'Personal and follow-up tasks tied to your contacts, with priorities and due dates that keep you on track.',
  },
  {
    icon: BarChart3,
    title: 'Live analytics',
    desc: 'Understand pipeline value, activity trends and win rates with charts rendered from your own data.',
  },
  {
    icon: Zap,
    title: 'Lightning fast',
    desc: 'A modern React + edge-ready API from day one. Every interaction is instant, smooth and predictable.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure by design',
    desc: 'Password hashing, session rotation, rate limiting and role-based access — best practices baked in.',
  },
  {
    icon: Puzzle,
    title: 'Extensible',
    desc: 'A clean REST API and typed React architecture, so you can plug in your own features or integrations.',
  },
];

export function Features() {
  return (
    <section id="features" className="section-pad">
      <div className="container-site">
        <SectionHeading
          eyebrow="Features"
          title={
            <>
              Everything your team needs.
              <br />
              <span className="text-gradient">Nothing you don't.</span>
            </>
          }
          subtitle="A focused, beautifully-crafted feature set that gets out of your way and keeps your work moving."
        />

        <motion.div
          variants={motionSafe(staggerContainer)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-60px' }}
          className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((f) => (
            <motion.div
              key={f.title}
              variants={motionSafe({
                hidden: { opacity: 0, y: 20 },
                show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
              })}
              onMouseMove={(e) => {
                const el = e.currentTarget;
                const r = el.getBoundingClientRect();
                el.style.setProperty('--spot-x', `${e.clientX - r.left}px`);
                el.style.setProperty('--spot-y', `${e.clientY - r.top}px`);
              }}
              className="group relative overflow-hidden rounded-xl border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary/5"
            >
              {/* Cursor spotlight — pure CSS radial gradient driven by --spot-x/--spot-y */}
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                style={{
                  background:
                    'radial-gradient(280px circle at var(--spot-x, 50%) var(--spot-y, 50%), hsl(var(--primary) / 0.09), transparent 65%)',
                }}
              />
              <div className="absolute right-0 top-0 h-24 w-24 -translate-y-10 translate-x-10 rounded-full bg-primary/10 blur-2xl transition-opacity duration-300 group-hover:opacity-100" aria-hidden />
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-primary/15 bg-primary/5 text-primary transition-transform duration-300 group-hover:scale-110">
                <f.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-semibold text-foreground">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}