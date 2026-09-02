import { cn, initials } from '@/lib/utils';

const palette = [
  'bg-indigo-500',
  'bg-violet-500',
  'bg-sky-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-rose-500',
  'bg-fuchsia-500',
];

function colorFor(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return palette[sum % palette.length];
}

interface AvatarProps {
  name?: string;
  src?: string | null;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-16 w-16 text-lg' };

export function Avatar({ name = '', src, size = 'md', className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn('rounded-full object-cover ring-1 ring-border', sizes[size], className)}
      />
    );
  }
  return (
    <span
      aria-label={name || 'avatar'}
      className={cn(
        'inline-flex items-center justify-center rounded-full font-semibold text-white ring-1 ring-black/5',
        sizes[size],
        name ? colorFor(name) : 'bg-muted text-muted-foreground',
        className,
      )}
    >
      {name ? initials(name) : '?'}
    </span>
  );
}