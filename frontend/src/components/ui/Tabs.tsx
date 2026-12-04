'use client';

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn, focusRing } from '@/lib/cn';

export type TabItem = {
  id: string;
  label: ReactNode;
  /** Optional count shown after the label, e.g. "Security flaws 12". */
  count?: number;
  disabled?: boolean;
  /** Panel content. Omit when the tabs drive something else (e.g. the URL). */
  content?: ReactNode;
};

type TabsProps = {
  items: TabItem[];
  /** Accessible name for the tab list, e.g. "Report sections". */
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** Shown beside the panels from 1024px (below them on smaller screens), e.g. a file tree. */
  aside?: ReactNode;
  className?: string;
};

/**
 * Underline tabs with a lime indicator. Arrow keys, Home and End move
 * between tabs (automatic activation, roving tabindex).
 */
export function Tabs({
  items,
  label,
  value,
  defaultValue,
  onValueChange,
  aside,
  className,
}: TabsProps) {
  const baseId = useId();
  const [internal, setInternal] = useState(
    defaultValue ?? items.find((t) => !t.disabled)?.id
  );
  const active = value ?? internal;
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const select = (id: string) => {
    if (value === undefined) setInternal(id);
    onValueChange?.(id);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const enabled = items.filter((t) => !t.disabled);
    const index = enabled.findIndex((t) => t.id === active);
    let next: TabItem | undefined;
    if (event.key === 'ArrowRight')
      next = enabled[(index + 1) % enabled.length];
    else if (event.key === 'ArrowLeft')
      next = enabled[(index - 1 + enabled.length) % enabled.length];
    else if (event.key === 'Home') next = enabled[0];
    else if (event.key === 'End') next = enabled[enabled.length - 1];
    if (!next) return;
    event.preventDefault();
    select(next.id);
    refs.current[next.id]?.focus();
  };

  const hasPanels = items.some((t) => t.content !== undefined);

  return (
    <div className={className}>
      <div
        role="tablist"
        aria-label={label}
        onKeyDown={onKeyDown}
        className="flex gap-6 overflow-x-auto border-b border-navy-500 [scrollbar-width:none]"
      >
        {items.map((tab) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                refs.current[tab.id] = el;
              }}
              role="tab"
              type="button"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={
                hasPanels ? `${baseId}-panel-${tab.id}` : undefined
              }
              tabIndex={selected ? 0 : -1}
              disabled={tab.disabled}
              onClick={() => select(tab.id)}
              className={cn(
                'relative -mb-px flex min-h-11 shrink-0 items-center gap-2 rounded-t-sm border-b-2 pt-1 pb-2',
                'font-lcd text-label-md transition-colors duration-100 ease-out',
                'disabled:opacity-40',
                selected
                  ? 'border-lime text-cloud'
                  : 'border-transparent text-cloud-muted ui-hover:text-cloud ui-hover:border-navy-500',
                focusRing,
                // Inset ring: the tab strip scrolls horizontally and would clip an outer one.
                'ui-focus:-outline-offset-2 px-1'
              )}
            >
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-1.5 tabular-nums text-label-sm',
                    selected
                      ? 'bg-navy-600 text-cloud'
                      : 'bg-navy-700 text-cloud-muted'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div
        className={
          aside
            ? 'grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start'
            : undefined
        }
      >
        <div className="min-w-0">
          {hasPanels &&
            items.map((tab) => (
              <div
                key={tab.id}
                role="tabpanel"
                id={`${baseId}-panel-${tab.id}`}
                aria-labelledby={`${baseId}-tab-${tab.id}`}
                hidden={tab.id !== active}
                tabIndex={0}
                className={cn('pt-5', focusRing)}
              >
                {tab.content}
              </div>
            ))}
        </div>
        {aside}
      </div>
    </div>
  );
}
