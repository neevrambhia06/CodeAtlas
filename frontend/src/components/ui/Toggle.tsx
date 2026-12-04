'use client';

import { useId, useState, type ReactNode } from 'react';
import { cn, focusRing } from '@/lib/cn';

type ToggleProps = {
  label: ReactNode;
  /** Second line under the label. */
  description?: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
  /** Hide the label visually (it stays the accessible name). */
  hideLabel?: boolean;
  className?: string;
};

export function Toggle({
  label,
  description,
  checked,
  defaultChecked = false,
  onCheckedChange,
  disabled,
  size = 'md',
  hideLabel,
  className,
}: ToggleProps) {
  const id = useId();
  const [internal, setInternal] = useState(defaultChecked);
  const on = checked ?? internal;

  const toggle = () => {
    if (checked === undefined) setInternal(!on);
    onCheckedChange?.(!on);
  };

  const track = size === 'sm' ? 'h-5 w-9' : 'h-6 w-11';
  const knob = size === 'sm' ? 'size-3.5' : 'size-4';
  const travel = size === 'sm' ? 'translate-x-4.5' : 'translate-x-5.5';

  return (
    <div
      className={cn(
        'flex items-start gap-3',
        disabled && 'opacity-40',
        className
      )}
    >
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={on}
        aria-describedby={description ? `${id}-desc` : undefined}
        disabled={disabled}
        onClick={toggle}
        className={cn(
          'relative inline-flex shrink-0 items-center rounded-full border transition-colors duration-100 ease-out',
          track,
          on
            ? 'border-lime bg-lime ui-hover:bg-lime-hover ui-hover:border-lime-hover'
            : 'border-navy-500 bg-navy-900 ui-hover:border-cloud-muted/60',
          focusRing
        )}
      >
        <span
          aria-hidden
          className={cn(
            'inline-block rounded-full transition-transform duration-150 ease-surface motion-reduce:transition-none',
            knob,
            on ? cn(travel, 'bg-on-lime') : 'translate-x-0.75 bg-cloud-muted'
          )}
        />
      </button>
      <div className={cn('flex flex-col gap-0.5', hideLabel && 'sr-only')}>
        <label
          htmlFor={id}
          className={cn(
            'text-body-md text-cloud',
            !disabled && 'cursor-pointer'
          )}
        >
          {label}
        </label>
        {description && (
          <p id={`${id}-desc`} className="text-body-sm text-cloud-muted">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}
