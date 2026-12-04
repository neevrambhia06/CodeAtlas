import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

export type ScoreRingSize = 'sm' | 'md' | 'lg';
type Tone = 'lime' | 'good' | 'warning' | 'critical';

const dims: Record<
  ScoreRingSize,
  { box: number; stroke: number; text: string; label: string }
> = {
  sm: { box: 44, stroke: 4, text: 'text-label-lg', label: 'text-label-sm' },
  md: { box: 88, stroke: 6, text: 'text-score-lg', label: 'text-label-sm' },
  lg: { box: 144, stroke: 8, text: 'text-score-xl', label: 'text-label-md' },
};

const strokeTone: Record<Tone, string> = {
  lime: 'stroke-lime',
  good: 'stroke-good',
  warning: 'stroke-warning',
  critical: 'stroke-critical',
};
const textTone: Record<Tone, string> = {
  lime: 'text-lime',
  good: 'text-good',
  warning: 'text-warning',
  critical: 'text-critical',
};

/** 80+ good, 60–79 warning, below 60 critical. */
export function scoreTone(value: number): Exclude<Tone, 'lime'> {
  if (value >= 80) return 'good';
  if (value >= 60) return 'warning';
  return 'critical';
}

type ScoreRingProps = {
  /** 0–100. `null` renders the "no score yet" state. */
  value: number | null;
  /** Caption under the ring, e.g. "Security". Also used in the accessible name. */
  label?: string;
  size?: ScoreRingSize;
  /** Paint the ring lime: use once per view, for the headline score. */
  highlight?: boolean;
  /** Fill the ring on mount (skipped under reduced motion). Default true. */
  animate?: boolean;
  /** Show the label under the ring. Turn off when a heading next to it already says it. Default true. */
  caption?: boolean;
  className?: string;
};

export function ScoreRing({
  value,
  label,
  size = 'md',
  highlight = false,
  animate = true,
  caption = true,
  className,
}: ScoreRingProps) {
  const { box, stroke, text, label: labelText } = dims[size];
  const radius = (box - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const empty = value === null || Number.isNaN(value);
  const clamped = empty ? 0 : Math.round(Math.min(100, Math.max(0, value)));
  const offset = circumference * (1 - clamped / 100);
  const tone: Tone = highlight ? 'lime' : scoreTone(clamped);

  const name = label ?? 'Score';
  const accessibleName = empty
    ? `${name}: no score yet`
    : `${name}: ${clamped} out of 100`;

  return (
    <figure
      className={cn('inline-flex flex-col items-center gap-2', className)}
    >
      <div
        role="img"
        aria-label={accessibleName}
        className="relative"
        style={{ width: box, height: box }}
      >
        <svg
          width={box}
          height={box}
          viewBox={`0 0 ${box} ${box}`}
          className="-rotate-90"
          aria-hidden
        >
          <circle
            cx={box / 2}
            cy={box / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            // No score yet: a dashed ring that turns slowly (held still under reduced motion).
            className={
              empty
                ? 'origin-center stroke-cloud-muted/50 [transform-box:fill-box] motion-safe:animate-spin-slow'
                : 'stroke-navy-500'
            }
            strokeDasharray={empty ? '3 5' : undefined}
          />
          {!empty && clamped > 0 && (
            <circle
              cx={box / 2}
              cy={box / 2}
              r={radius}
              fill="none"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className={cn(
                strokeTone[tone],
                animate && 'motion-safe:animate-ring-fill'
              )}
              style={{ '--ring-circumference': circumference } as CSSProperties}
            />
          )}
        </svg>
        <span
          aria-hidden
          className={cn(
            'absolute inset-0 flex items-center justify-center font-lcd tabular-nums',
            text,
            empty ? 'text-cloud-muted' : textTone[tone]
          )}
        >
          {empty ? '–' : clamped}
        </span>
      </div>
      {label && caption && (
        <figcaption
          aria-hidden
          className={cn('font-lcd text-cloud-muted', labelText)}
        >
          {label}
        </figcaption>
      )}
    </figure>
  );
}
