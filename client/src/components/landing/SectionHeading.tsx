import { Reveal } from '@/components/ui/reveal';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

interface SectionHeadingProps {
  eyebrow: string;
  title: ReactNode;
  subtitle?: string;
  align?: 'left' | 'center';
  className?: string;
}

export function SectionHeading({ eyebrow, title, subtitle, align = 'center', className }: SectionHeadingProps) {
  return (
    <Reveal
      className={cn('mx-auto max-w-2xl', align === 'center' ? 'text-center' : 'text-left mx-0', className)}
    >
      <div className={cn('flex gap-2', align === 'center' && 'justify-center')}>
        <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-primary">
          {eyebrow}
        </span>
      </div>
      <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-[2.6rem]">
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{subtitle}</p>
      )}
    </Reveal>
  );
}