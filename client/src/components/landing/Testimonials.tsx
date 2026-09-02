import { Star, Quote } from 'lucide-react';
import { SectionHeading } from '@/components/landing/SectionHeading';
import { Reveal } from '@/components/ui/reveal';
import { Avatar } from '@/components/ui/avatar';

// Placeholder data — replace with real customer testimonials.
const testimonials = [
  {
    name: 'Amelia Hart',
    role: 'Head of Sales',
    company: 'Northwind Studio',
    quote:
      'LifeOS collapsed our chaotic spreadsheet chaos into one calm board. Our reps are closing faster and actually enjoy using the tool.',
    rating: 5,
  },
  {
    name: 'Daniel Okafor',
    role: 'Founder & CEO',
    company: 'Pioneer Labs',
    quote:
      'The polish is unmatched. It feels like a product five times the price. Setup took an afternoon and my team adopted it immediately.',
    rating: 5,
  },
  {
    name: 'Sofia Marchetti',
    role: 'Operations Lead',
    company: 'Brightpath',
    quote:
      'Activities, tasks and analytics finally live together. The weekly reports alone save us hours of manual spreadsheet work.',
    rating: 5,
  },
];

export function Testimonials() {
  return (
    <section id="testimonials" className="section-pad bg-secondary/30">
      <div className="container-site">
        <SectionHeading
          eyebrow="Testimonials"
          title="Loved by teams that move fast"
          subtitle="Real results from teams who switched to a calmer way of working."
        />
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.1}>
              <figure className="flex h-full flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-sm">
                <div>
                  <Quote className="h-7 w-7 text-primary/30" aria-hidden />
                  <blockquote className="mt-4 text-[15px] leading-relaxed text-foreground/90">
                    “{t.quote}”
                  </blockquote>
                </div>
                <figcaption className="mt-6">
                  <div className="flex gap-0.5" aria-label={`${t.rating} out of 5 stars`}>
                    {Array.from({ length: t.rating }).map((_, si) => (
                      <Star key={si} className="h-4 w-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <Avatar name={t.name} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-foreground">{t.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.role} · {t.company}
                      </p>
                    </div>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}