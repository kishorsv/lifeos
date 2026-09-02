import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { Reveal } from '@/components/ui/reveal';
import { prefersReducedMotion } from '@/lib/motion';

const stats = [
  { value: 12, suffix: 'K+', label: 'Teams using LifeOS' },
  { value: 99.9, suffix: '%', label: 'Uptime across regions', decimals: 1 },
  { value: 24, suffix: '/7', label: 'Support availability' },
  { value: 97, suffix: '%', label: 'Customer satisfaction' },
];

function CountUp({ to, decimals = 0, suffix = '' }: { to: number; decimals?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) {
      setVal(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 1400;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(to * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, to]);

  return (
    <span ref={ref}>
      {val.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export function Stats() {
  return (
    <section className="border-y border-border bg-card/50">
      <div className="container-site grid grid-cols-2 gap-8 py-14 sm:py-16 lg:grid-cols-4">
        {stats.map((s) => (
          <Reveal key={s.label}>
            <div className="text-center">
              <p className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                <CountUp to={s.value} decimals={s.decimals ?? 0} suffix={s.suffix} />
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{s.label}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}