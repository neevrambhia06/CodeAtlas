import type { ComponentProps, ElementType, ReactNode } from 'react';
import { cn, focusRing } from '@/lib/cn';

export type CardVariant = 'raised' | 'sunken' | 'interactive';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

const variants: Record<CardVariant, string> = {
  raised: 'bg-navy-700 shadow-card',
  // Deepest surface: code panels, nested wells inside a raised card.
  sunken: 'bg-navy-900',
  // Whole card is a click target (wrap in a link or pass as="a"/"button").
  interactive: cn(
    'bg-navy-700 shadow-card cursor-pointer text-left transition-colors duration-100 ease-out',
    'ui-hover:bg-navy-600 ui-hover:border-cloud-muted/40',
    focusRing
  ),
};

const paddings: Record<CardPadding, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 md:p-6',
  lg: 'p-6 md:p-8',
};

type CardProps<T extends ElementType> = {
  as?: T;
  variant?: CardVariant;
  padding?: CardPadding;
  className?: string;
  children?: ReactNode;
} & Omit<ComponentProps<T>, 'as' | 'className' | 'children'>;

export function cardClasses(
  variant: CardVariant = 'raised',
  padding: CardPadding = 'md'
) {
  return cn(
    'rounded-card border border-navy-500 text-cloud',
    variants[variant],
    paddings[padding]
  );
}

export function Card<T extends ElementType = 'div'>({
  as,
  variant = 'raised',
  padding = 'md',
  className,
  children,
  ...rest
}: CardProps<T>) {
  const Tag: ElementType = as ?? 'div';
  return (
    <Tag className={cn(cardClasses(variant, padding), className)} {...rest}>
      {children}
    </Tag>
  );
}

type CardHeaderProps = {
  title: ReactNode;
  description?: ReactNode;
  /** Right-aligned slot: a badge, a link, a small button. */
  action?: ReactNode;
  /** Heading level for the title. Defaults to h3. */
  level?: 2 | 3 | 4;
  className?: string;
};

export function CardHeader({
  title,
  description,
  action,
  level = 3,
  className,
}: CardHeaderProps) {
  const Heading = `h${level}` as const;
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div className="min-w-0">
        <Heading className="font-display text-headline-sm font-bold text-cloud">
          {title}
        </Heading>
        {description && (
          <p className="mt-1 font-mono text-body-sm text-cloud-muted">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
