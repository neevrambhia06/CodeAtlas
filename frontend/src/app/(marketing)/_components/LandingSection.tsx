import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/*
 * Frame for every landing section after the hero. Gives each one:
 * - its tone: sections alternate navy-800 ("base", the page surface) and
 *   navy-900 ("deep"); deep is slightly see-through so the page's dot grid
 *   and grain carry on underneath;
 * - its stretch of the route line: a dashed navy track down the left
 *   gutter with a lime line drawn over it as you scroll (route-draw);
 * - a coordinate label in the top-right corner, e.g. "SEC 02 · FEATURES".
 * Clipped with overflow: clip, not hidden: hidden would make the section
 * a scroll container, and the route's view timeline would track it instead
 * of the page (stuck at 50%).
 * `backdrop` takes absolutely positioned decoration (contours, glows) that
 * sits behind the content; keep it clear of body text.
 */
export function LandingSection({
  id,
  labelledBy,
  index,
  name,
  tone = 'base',
  backdrop,
  className,
  children,
}: {
  id?: string;
  labelledBy: string;
  index: number;
  name: string;
  tone?: 'base' | 'deep';
  backdrop?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn(
        'relative isolate scroll-mt-28 overflow-clip',
        tone === 'deep' && 'bg-navy-900/75',
        className
      )}
    >
      {backdrop}
      <div className="container-page relative py-10 md:py-14">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-2 w-0.5 -translate-x-1/2 md:left-5"
        >
          <span className="absolute inset-y-0 left-0 border-l-2 border-dashed border-navy-500" />
          <span className="absolute inset-0 bg-lime/75 route-draw" />
        </span>
        <p
          aria-hidden
          className="pointer-events-none absolute top-3 right-6 flex items-center gap-2 font-lcd text-label-sm text-cloud-muted md:top-4 md:right-10"
        >
          <svg
            viewBox="0 0 10 10"
            className="size-2.5 stroke-cloud-muted"
            strokeWidth="1.5"
          >
            <path d="M5 0v10M0 5h10" />
          </svg>
          SEC {String(index).padStart(2, '0')} · {name.toUpperCase()}
        </p>
        {children}
      </div>
    </section>
  );
}

/**
 * The route's waypoint for a section heading. Place it as the first child
 * of a `relative` heading that starts at the container's left edge: it
 * sits on the route line in the gutter and lights up as the line reaches it.
 */
export function Waypoint() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-[0.55em] left-[-1rem] -translate-1/2 md:left-[-1.25rem]"
    >
      <span className="block size-3 rounded-full border-2 border-lime bg-navy-900 route-waypoint" />
    </span>
  );
}
