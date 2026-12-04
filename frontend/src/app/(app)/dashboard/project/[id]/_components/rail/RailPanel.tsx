import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';

/** One instrument in the report's right rail: a titled card with an optional action. */
export function RailPanel({
  title,
  meta,
  action,
  className,
  children,
}: {
  title: string;
  /** Short context on the right of the title, e.g. "6 findings". */
  meta?: ReactNode;
  /** A button or link on the right; replaces `meta` when both are given. */
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card
      as="section"
      padding="none"
      aria-label={title}
      className={cn('overflow-hidden', className)}
    >
      <div className="flex min-h-12 items-center justify-between gap-3 border-b border-navy-500 px-4 py-2">
        <h2 className="font-display text-headline-sm font-bold text-cloud">
          {title}
        </h2>
        {action ??
          (meta && (
            <span className="font-mono text-body-sm text-cloud-muted">
              {meta}
            </span>
          ))}
      </div>
      {children}
    </Card>
  );
}
