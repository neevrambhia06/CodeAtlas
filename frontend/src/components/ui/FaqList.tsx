import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';

export type FaqItem = { q: string; a: ReactNode };

/**
 * Accordion of questions, built on <details> so it works without JS and
 * with find-in-page. Items sharing `name` open one at a time.
 */
export function FaqList({
  items,
  name,
  className,
}: {
  items: FaqItem[];
  name: string;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {items.map((item) => (
        <details
          key={item.q}
          name={name}
          className="group rounded-input border border-navy-500 bg-navy-700"
        >
          <summary
            className={cn(
              'flex cursor-pointer list-none items-center justify-between gap-4 rounded-input px-5 py-4',
              'font-lcd text-label-lg text-cloud transition-colors duration-100 ease-out ui-hover:bg-navy-600',
              '[&::-webkit-details-marker]:hidden',
              focusRing
            )}
          >
            {item.q}
            <Plus
              size={18}
              aria-hidden
              className="shrink-0 text-cloud-muted transition-transform duration-150 ease-out group-open:rotate-45 motion-reduce:transition-none"
            />
          </summary>
          <div className="max-w-[65ch] px-5 pb-5 font-mono text-body-md text-cloud-muted">
            {item.a}
          </div>
        </details>
      ))}
    </div>
  );
}
