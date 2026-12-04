'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { ChevronDown, CircleAlert } from 'lucide-react';
import { cn } from '@/lib/cn';

/*
 * Textarea and Select, with the same label, hint and error as Input.
 */

type Chrome = {
  /** Visible label. Always required. */
  label: string;
  hint?: ReactNode;
  /** Error message. Turns the field red and is announced with the field. */
  error?: ReactNode;
  className?: string;
};

function useFieldIds(
  idProp: string | undefined,
  error: ReactNode,
  hint: ReactNode
) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy =
    [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') ||
    undefined;
  return { id, errorId, hintId, describedBy };
}

function FieldFrame({
  id,
  label,
  error,
  errorId,
  hint,
  hintId,
  className,
  children,
}: Chrome & {
  id: string;
  errorId: string;
  hintId: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <label htmlFor={id} className="font-lcd text-label-md text-cloud">
        {label}
      </label>
      {children}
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
        <div id={hintId} className="font-mono text-body-sm text-cloud-muted">
          {hint}
        </div>
      )}
    </div>
  );
}

const box = (error: ReactNode) =>
  cn(
    'w-full rounded-input border bg-navy-900 font-mono text-body-md text-cloud outline-none',
    'transition-colors duration-100 ease-out placeholder:text-cloud-muted/70',
    error
      ? 'border-critical'
      : 'border-navy-500 ui-hover:border-cloud-muted/60',
    'ui-focus:border-lime ui-focus:ring-1 ui-focus:ring-lime',
    'disabled:pointer-events-none disabled:opacity-50'
  );

export function Textarea({
  label,
  hint,
  error,
  className,
  id: idProp,
  rows = 6,
  ...rest
}: Chrome & Omit<ComponentProps<'textarea'>, 'className'>) {
  const ids = useFieldIds(idProp, error, hint);
  return (
    <FieldFrame
      label={label}
      hint={hint}
      error={error}
      className={className}
      {...ids}
    >
      <textarea
        id={ids.id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        className={cn(box(error), 'min-h-32 resize-y px-3.5 py-3')}
        {...rest}
      />
    </FieldFrame>
  );
}

export function Select({
  label,
  hint,
  error,
  className,
  id: idProp,
  options,
  placeholder,
  ...rest
}: Chrome &
  Omit<ComponentProps<'select'>, 'className' | 'children'> & {
    options: { value: string; label: string }[];
    /** First, empty choice, e.g. "Choose a topic". */
    placeholder?: string;
  }) {
  const ids = useFieldIds(idProp, error, hint);
  return (
    <FieldFrame
      label={label}
      hint={hint}
      error={error}
      className={className}
      {...ids}
    >
      <div className="relative">
        <select
          id={ids.id}
          aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy}
          className={cn(
            box(error),
            'h-12 cursor-pointer appearance-none pr-10 pl-3.5 lg:h-11'
          )}
          {...rest}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-cloud-muted"
        />
      </div>
    </FieldFrame>
  );
}
