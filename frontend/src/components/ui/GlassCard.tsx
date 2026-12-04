import type { ComponentProps, ElementType, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type GlassCardProps<T extends ElementType> = {
  as?: T;
  /** `pill` is the floating navbar shape; `card` is the hero stat card. */
  shape?: 'card' | 'pill';
  className?: string;
  children?: ReactNode;
} & Omit<ComponentProps<T>, 'as' | 'className' | 'children'>;

/**
 * Frosted navy panel (navy-700 at 75% + backdrop blur). Use it only over
 * imagery or busy backgrounds, where the blur has something to show;
 * on a flat navy page use Card instead.
 */
export function GlassCard<T extends ElementType = 'div'>({
  as,
  shape = 'card',
  className,
  children,
  ...rest
}: GlassCardProps<T>) {
  const Tag: ElementType = as ?? 'div';
  return (
    <Tag
      className={cn(
        'glass border border-navy-500 text-cloud shadow-raised',
        shape === 'pill'
          ? 'rounded-full px-4 py-2 md:px-6'
          : 'rounded-card p-5',
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}
