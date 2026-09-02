import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Play, Sparkles, TrendingUp, CheckCircle2, KanbanSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motionSafe, blurIn } from '@/lib/motion';

const container = motionSafe({
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
});

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pt-28 sm:pt-36">
      {/* Animated background */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute inset-0 subtle-grid [mask-image:radial-gradient(ellipse_60%_60%_at_50%_30%,black,transparent)]" />
        <div className="absolute -top-24 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px]" />
        <div className="absolute right-0 top-40 h-72 w-72 rounded-full bg-accent/15 blur-[110px]" />
      </div>

      <motion.div variants={container} initial="hidden" animate="show" className="container-site pb-20 sm:pb-28">
        <motion.div variants={motionSafe(blurIn)} className="flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3.5 py-1.5 text-sm font-medium text-muted-foreground backdrop-blur">
            <Sparkles className="h-4 w-4 text-primary" />
            New: AI-assisted pipelines are here
            <span className="mx-0.5 h-1 w-1 rounded-full bg-foreground/20" />
            <a href="#pricing" className="font-semibold text-primary hover:underline">See plans →</a>
          </span>
        </motion.div>

        <motion.h1
          variants={motionSafe(blurIn)}
          className="mx-auto mt-8 max-w-4xl text-center text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-6xl lg:text-7xl"
        >
          Work smarter.
          <br />
          <span className="text-gradient">Close faster.</span>
        </motion.h1>

        <motion.p
          variants={motionSafe(blurIn)}
          className="mx-auto mt-6 max-w-2xl text-center text-lg leading-relaxed text-muted-foreground"
        >
          LifeOS unifies your deals, tasks and analytics in one breathtakingly fast workspace — so your
          team spends less time managing and more time moving forward.
        </motion.p>

        <motion.div variants={motionSafe(blurIn)} className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/register">
            <Button size="lg" icon={<ArrowRight className="h-4 w-4" />}>
              Get started free
            </Button>
          </Link>
          <Link to="/login">
            <Button size="lg" variant="outline" icon={<Play className="h-4 w-4" />}>
              View live demo
            </Button>
          </Link>
        </motion.div>

        <motion.div
          variants={motionSafe(blurIn)}
          className="relative mx-auto mt-16 max-w-5xl"
        >
          <div className="absolute -inset-px -z-10 rounded-2xl bg-gradient-to-b from-primary/20 to-transparent blur-xl" aria-hidden />
          <BrowserFrame />
        </motion.div>
      </motion.div>
    </section>
  );
}

function BrowserFrame() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-black/10 dark:shadow-black/40">
      {/* Browser chrome */}
      <div className="flex items-center gap-3 border-b border-border bg-secondary/50 px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="h-3 w-3 rounded-full bg-rose-400/80" />
          <span className="h-3 w-3 rounded-full bg-amber-400/80" />
          <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
        </div>
        <div className="flex-1 rounded-md bg-background/70 px-3 py-1 text-center text-xs text-muted-foreground">
          app.lifeos.io/dashboard
        </div>
      </div>

      {/* Mock dashboard */}
      <div className="grid gap-4 p-5 sm:grid-cols-3">
        {[
          { label: 'Open deals', value: '128', change: '+12%', icon: KanbanSquare, color: 'text-primary' },
          { label: 'Pipeline value', value: '$482k', change: '+8.2%', icon: TrendingUp, color: 'text-emerald-500' },
          { label: 'Tasks done', value: '96%', change: '+4%', icon: CheckCircle2, color: 'text-violet-500' },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border bg-background/50 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">{s.label}</span>
              <s.icon className={`h-4 w-4 ${s.color}`} />
            </div>
            <p className="mt-2 text-2xl font-bold text-foreground">{s.value}</p>
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{s.change}</span>
          </div>
        ))}

        {/* Mini chart bars */}
        <div className="col-span-3 rounded-xl border border-border bg-background/40 p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">Weekly activity</span>
            <span className="text-xs text-muted-foreground">Last 7 days</span>
          </div>
          <div className="flex h-28 items-end gap-2">
            {[42, 58, 40, 72, 65, 88, 96].map((h, i) => (
              <motion.div
                key={i}
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
                style={{ height: `${h}%`, transformOrigin: 'bottom' }}
                className="flex-1 rounded-t-md bg-gradient-to-t from-primary/70 to-accent/80 will-change-transform"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}