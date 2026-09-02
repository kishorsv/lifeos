import { forwardRef } from 'react';
import { NavLink, type NavLinkProps } from 'react-router-dom';
import { prefetchRoute, type RouteKey } from '@/lib/prefetch';

type FastLinkProps = NavLinkProps & {
  /** Route chunk to warm on hover/focus/touch — must match the keys in lib/prefetch.ts. */
  prefetch?: RouteKey;
};

/**
 * Drop-in <NavLink> that prefetches the destination page chunk on
 * hover/focus/touchstart, so by the time the click lands the code is
 * already loaded and navigation renders instantly. All NavLink behaviour
 * (active classes, `end`, real <a> href for middle-click/new-tab) is kept.
 */
export const FastLink = forwardRef<HTMLAnchorElement, FastLinkProps>(function FastLink(
  { prefetch, onMouseEnter, onFocus, onTouchStart, ...rest },
  ref,
) {
  const queue = () => {
    if (prefetch) prefetchRoute(prefetch);
  };

  return (
    <NavLink
      {...rest}
      ref={ref}
      onMouseEnter={(e) => {
        queue();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        queue();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        queue();
        onTouchStart?.(e);
      }}
    />
  );
});