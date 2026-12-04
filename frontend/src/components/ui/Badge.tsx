import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone =
  'neutral' | 'lime' | 'critical' | 'warning' | 'good' | 'info';
export type BadgeVariant = 'soft' | 'solid' | 'outline';

const soft: Record<BadgeTone, string> = {
  neutral: 'bg-navy-800 border-navy-500 text-cloud',
  lime: 'bg-navy-800 border-lime/60 text-lime',
  critical: 'bg-critical-tint border-critical/30 text-critical',
  warning: 'bg-warning-tint border-warning/30 text-warning',
  good: 'bg-good-tint border-good/30 text-good',
  info: 'bg-info-tint border-info/30 text-info',
};

// Solid fills always carry navy-800 ink.
const solid: Record<BadgeTone, string> = {
  neutral: 'bg-cloud border-cloud text-navy-800',
  lime: 'bg-lime border-lime text-on-lime',
  critical: 'bg-critical border-critical text-navy-800',
  warning: 'bg-warning border-warning text-navy-800',
  good: 'bg-good border-good text-navy-800',
  info: 'bg-info border-info text-navy-800',
};

const outline: Record<BadgeTone, string> = {
  neutral: 'border-navy-500 text-cloud-muted',
  lime: 'border-lime/60 text-lime',
  critical: 'border-critical/60 text-critical',
  warning: 'border-warning/60 text-warning',
  good: 'border-good/60 text-good',
  info: 'border-info/60 text-info',
};

const dotColor: Record<BadgeTone, string> = {
  neutral: 'bg-cloud-muted',
  lime: 'bg-lime',
  critical: 'bg-critical',
  warning: 'bg-warning',
  good: 'bg-good',
  info: 'bg-info',
};

export type BadgeProps = {
  tone?: BadgeTone;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  /** Leading status dot. `pulse` animates it (for in-progress states). */
  dot?: boolean | 'pulse';
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function Badge({
  tone = 'neutral',
  variant = 'soft',
  size = 'md',
  dot,
  icon,
  className,
  children,
}: BadgeProps) {
  const palette =
    variant === 'solid' ? solid : variant === 'outline' ? outline : soft;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border font-lcd leading-none tabular-nums',
        size === 'sm' ? 'h-6 px-2 text-label-sm' : 'h-7 px-3 text-label-md',
        palette[tone],
        className
      )}
    >
      {dot && (
        <span aria-hidden className="relative flex size-1.5">
          {dot === 'pulse' && (
            <span
              className={cn(
                'absolute inset-0 rounded-full opacity-75 motion-safe:animate-ping',
                variant === 'solid' ? 'bg-navy-800' : dotColor[tone]
              )}
            />
          )}
          <span
            className={cn(
              'relative size-1.5 rounded-full',
              variant === 'solid' ? 'bg-navy-800' : dotColor[tone]
            )}
          />
        </span>
      )}
      {icon && (
        <span aria-hidden className="flex [&>svg]:size-3.5">
          {icon}
        </span>
      )}
      {children}
    </span>
  );
}
