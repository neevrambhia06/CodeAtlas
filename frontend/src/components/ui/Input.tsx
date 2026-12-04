'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';

export type InputProps = Omit<ComponentProps<'input'>, 'size'> & {
  /** Visible label. Always required for accessibility; use hideLabel to hide it visually. */
  label: string;
  hideLabel?: boolean;
  /** Helper text under the field. */
  hint?: ReactNode;
  /** Error message. Turns the field red and is announced with the field. */
  error?: ReactNode;
  /** Icon inside the field, before the text. */
  leadingIcon?: ReactNode;
  /** Slot at the end of the label row, e.g. a "Forgot password?" link. */
  labelAction?: ReactNode;
  className?: string;
};

export function Input({
  label,
  hideLabel,
  hint,
  error,
  leadingIcon,
  labelAction,
  className,
  id: idProp,
  type = 'text',
  disabled,
  ...rest
}: InputProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const isPassword = type === 'password';
  const [revealed, setRevealed] = useState(false);

  const describedBy = [error ? errorId : null, hint ? hintId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div
        className={cn(
          'flex items-baseline justify-between gap-3',
          hideLabel && 'sr-only'
        )}
      >
        <label htmlFor={id} className="font-lcd text-label-md text-cloud">
          {label}
        </label>
        {labelAction}
      </div>

      <div
        className={cn(
          'flex h-12 items-center gap-2.5 rounded-input border bg-navy-900 px-3.5 lg:h-11',
          'transition-colors duration-100 ease-out',
          error
            ? 'border-critical'
            : 'border-navy-500 ui-hover:border-cloud-muted/60',
          // Lime focus ring on the whole field, even when it has an error.
          'ui-focus-within:border-lime ui-focus-within:ring-1 ui-focus-within:ring-lime',
          disabled && 'pointer-events-none opacity-50'
        )}
      >
        {leadingIcon && (
          <span
            className="flex shrink-0 text-cloud-muted [&>svg]:size-4"
            aria-hidden
          >
            {leadingIcon}
          </span>
        )}
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'h-full min-w-0 flex-1 bg-transparent font-mono text-body-md text-cloud',
            'placeholder:text-cloud-muted/70 outline-none'
          )}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((v) => !v)}
            disabled={disabled}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
            className={cn(
              '-mr-3 flex size-11 shrink-0 items-center justify-center rounded-full text-cloud-muted',
              'transition-colors duration-100 ui-hover:bg-navy-700 ui-hover:text-cloud',
              focusRing,
              'ui-focus:outline-offset-0'
            )}
          >
            {revealed ? (
              <EyeOff size={16} aria-hidden />
            ) : (
              <Eye size={16} aria-hidden />
            )}
          </button>
        )}
      </div>

      {error && (
        <p
          id={errorId}
          className="flex items-start gap-1.5 font-mono text-body-sm text-critical"
        >
          <CircleAlert size={14} aria-hidden className="mt-0.75 shrink-0" />
          <span>{error}</span>
        </p>
      )}
      {hint && (
        // A div, not a p: the hint can be rich (e.g. the password strength meter).
        <div id={hintId} className="font-mono text-body-sm text-cloud-muted">
          {hint}
        </div>
      )}
    </div>
  );
}
