import type { ReactNode } from 'react';
import { FolderPlus, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Button } from './Button';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: ReactNode;
  /** Simple call to action. For anything richer, pass `action`. */
  actionHref?: string;
  actionLabel?: string;
  onAction?: () => void;
  action?: ReactNode;
  /** Heading level for the title. Defaults to h3. */
  level?: 2 | 3 | 4;
  /** Draw its own dashed panel (default), or sit inside an existing card. */
  framed?: boolean;
  className?: string;
}

/** Nothing here yet: says why and what to do next. */
export function EmptyState({
  icon: Icon = FolderPlus,
  title,
  description,
  actionHref,
  actionLabel,
  onAction,
  action,
  level = 3,
  framed = true,
  className,
}: EmptyStateProps) {
  const Heading = `h${level}` as const;
  return (
    <div
      className={cn(
        'mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center md:py-16',
        framed &&
          'rounded-card border border-dashed border-navy-500 bg-navy-700',
        className
      )}
    >
      <span className="mb-5 flex size-16 items-center justify-center rounded-full border border-navy-500 bg-navy-900">
        <Icon size={26} aria-hidden className="text-lime" />
      </span>
      <Heading className="font-display text-headline-md font-bold text-cloud">
        {title}
      </Heading>
      <p className="mt-2 max-w-md font-mono text-body-md text-cloud-muted">
        {description}
      </p>

      {(action || (actionLabel && (actionHref || onAction))) && (
        <div className="mt-7">
          {action ??
            (actionHref ? (
              <Button href={actionHref}>{actionLabel}</Button>
            ) : (
              <Button onClick={onAction}>{actionLabel}</Button>
            ))}
        </div>
      )}
    </div>
  );
}
