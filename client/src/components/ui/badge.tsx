import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const Badge = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
  ({ className, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        'border-transparent bg-secondary text-secondary-foreground',
        className,
      )}
      {...props}
    />
  ),
);
Badge.displayName = 'Badge';

export const statusStyles: Record<string, string> = {
  lead: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
  qualified: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20',
  proposal: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
  won: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  lost: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
  todo: 'bg-muted text-muted-foreground',
  in_progress: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20',
  done: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  archived: 'bg-muted text-muted-foreground',
  low: 'bg-muted text-muted-foreground border-muted',
  medium: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
  high: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
};