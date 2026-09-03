import { cn } from '@/lib/utils';

/**
 * LifeOS logo — uses the brand mark image at /logo.svg (client/public/logo.svg).
 * To swap in your own artwork later, replace that single file (PNG also works:
 * update the src below accordingly).
 */
export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-bold tracking-tight text-foreground', className)}>
      <img
        src="/logo.svg"
        alt="LifeOS logo"
        width={32}
        height={32}
        className={cn('h-8 w-8 shrink-0 rounded-lg', markClassName)}
        decoding="async"
      />
      <span>
        Life<span className="text-primary">OS</span>
      </span>
    </span>
  );
}