import { cn } from '@/lib/utils';

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-bold tracking-tight text-foreground', className)}>
      <span
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground',
          markClassName,
        )}
        aria-hidden
      >
        <svg width="18" height="18" viewBox="0 0 32 32" fill="none">
          <path d="M9 22V10l7 7 7-7v12" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>
        Life<span className="text-primary">OS</span>
      </span>
    </span>
  );
}