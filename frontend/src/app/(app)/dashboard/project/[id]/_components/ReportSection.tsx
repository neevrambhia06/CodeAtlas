import type { ReactNode } from 'react';
import { cn, focusRing } from '@/lib/cn';

/** An Overview section: heading, then "See all N" (to its tab) or a custom action. */
export function ReportSection({
  title,
  count = 0,
  onAll,
  action,
  children,
}: {
  title: string;
  count?: number;
  onAll?: () => void;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-headline-md font-bold text-cloud">
          {title}
        </h2>
        {action ??
          (onAll && count > 0 && (
            <button
              type="button"
              onClick={onAll}
              className={cn(
                'inline-flex min-h-11 items-center rounded-sm font-mono text-body-sm text-cloud-muted underline-offset-4 ui-hover:text-cloud ui-hover:underline print:hidden lg:min-h-0',
                focusRing
              )}
            >
              See all {count}
            </button>
          ))}
      </div>
      {children}
    </section>
  );
}
