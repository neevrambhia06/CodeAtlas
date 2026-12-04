'use client';

import { cn, focusRing } from '@/lib/cn';

/**
 * First focusable element on every page: jumps past the navigation.
 * Moves focus without adding #main to the URL, so it leaves no extra
 * history entry and shared links stay clean. The href still works without JS.
 */
export function SkipLink({ target = 'main' }: { target?: string }) {
  return (
    <a
      href={`#${target}`}
      onClick={(e) => {
        const el = document.getElementById(target);
        if (!el) return;
        e.preventDefault();
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: 'start' });
      }}
      className={cn(
        'fixed top-3 left-3 z-[60] inline-flex h-11 -translate-y-20 items-center rounded-full bg-lime px-5 font-lcd text-label-md text-on-lime',
        'transition-transform duration-150 ease-out focus-visible:translate-y-0',
        focusRing
      )}
    >
      Skip to content
    </a>
  );
}
