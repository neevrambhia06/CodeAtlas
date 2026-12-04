'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import { cn, focusRing } from '@/lib/cn';

export type SegmentOption<T extends string> = { value: T; label: ReactNode };

type SegmentedControlProps<T extends string> = {
  /** Accessible name for the group, e.g. "Billing period". */
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
};

/**
 * A pill of mutually exclusive choices (billing period, filters).
 * Behaves as a radio group: arrow keys move and select, Tab leaves.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  size = 'md',
  className,
}: SegmentedControlProps<T>) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = options.findIndex((o) => o.value === value);
    let next: SegmentOption<T> | undefined;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown')
      next = options[(index + 1) % options.length];
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp')
      next = options[(index - 1 + options.length) % options.length];
    else if (event.key === 'Home') next = options[0];
    else if (event.key === 'End') next = options[options.length - 1];
    if (!next) return;
    event.preventDefault();
    onChange(next.value);
    refs.current[next.value]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-navy-500 bg-navy-700 p-1',
        className
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            ref={(el) => {
              refs.current[option.value] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full font-lcd whitespace-nowrap transition-colors duration-100 ease-out',
              size === 'sm'
                ? 'h-11 px-3.5 text-label-sm lg:h-8'
                : 'h-11 px-4 text-label-md lg:h-9',
              selected
                ? 'bg-cloud text-navy-800'
                : 'text-cloud-muted ui-hover:text-cloud',
              focusRing
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
