'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';

type TickerProps = {
  items: ReactNode[];
  /** Accessible name for the strip, e.g. "Example findings". */
  label: string;
  /** Seconds for one full loop. Default 40. */
  duration?: number;
  /** Start paused. */
  defaultPaused?: boolean;
  /** Between items. Default a lime ✦; null for none. */
  separator?: ReactNode;
  /** Scroll left to right. */
  reverse?: boolean;
  /** band: bordered navy-900 strip in the LCD font. plain: no surface, items bring their own type. */
  variant?: 'band' | 'plain';
  className?: string;
};

/**
 * Endless scrolling strip (landing page findings). Pauses on hover, has a
 * pause button (WCAG 2.2.2: moving content must be stoppable), and shows a
 * static, scrollable row under prefers-reduced-motion.
 */
export function Ticker({
  items,
  label,
  duration = 40,
  defaultPaused = false,
  separator = '✦',
  reverse = false,
  variant = 'band',
  className,
}: TickerProps) {
  const [paused, setPaused] = useState(defaultPaused);

  const sequence = (hidden: boolean) => (
    <ul
      aria-hidden={hidden || undefined}
      className="flex shrink-0 items-center motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-2"
    >
      {items.map((item, i) => (
        <li key={i} className="flex shrink-0 items-center">
          <span className="px-5 whitespace-nowrap">{item}</span>
          {separator !== null && (
            <span aria-hidden className="text-lime">
              {separator}
            </span>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'group/ticker relative flex items-center overflow-hidden',
        variant === 'band' &&
          'border-y border-navy-500 bg-navy-900 py-3 font-lcd text-label-lg text-cloud',
        className
      )}
    >
      {/* Static window: fades the edges so items slide in and out instead of being cut. */}
      <div className="w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_6%,black_90%,transparent)] motion-reduce:[mask-image:none]">
        <div
          className={cn(
            // Reduced motion: no scroll, the items wrap and all of them show.
            'flex w-max motion-safe:animate-ticker motion-reduce:w-full',
            reverse && '[animation-direction:reverse]',
            'group-hover/ticker:[animation-play-state:paused]',
            paused && '[animation-play-state:paused]'
          )}
          style={{ '--ticker-duration': `${duration}s` } as CSSProperties}
        >
          {sequence(false)}
          <div className="flex motion-reduce:hidden">{sequence(true)}</div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-label={paused ? 'Play scrolling strip' : 'Pause scrolling strip'}
        aria-pressed={paused}
        className={cn(
          'absolute right-1 flex size-11 items-center justify-center rounded-full border border-navy-500 bg-navy-900 text-cloud-muted',
          'transition-colors duration-100 ui-hover:text-cloud ui-hover:bg-navy-700 motion-reduce:hidden',
          focusRing
        )}
      >
        {paused ? (
          <Play size={14} aria-hidden />
        ) : (
          <Pause size={14} aria-hidden />
        )}
      </button>
    </div>
  );
}
