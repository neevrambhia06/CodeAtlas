'use client';

import { useId, type ComponentProps, type ReactNode } from 'react';
import { Check, CircleAlert } from 'lucide-react';
import { cn } from '@/lib/cn';

type CheckboxProps = Omit<ComponentProps<'input'>, 'type' | 'children'> & {
  /** Label content; may contain links. */
  children: ReactNode;
  error?: ReactNode;
  className?: string;
};

/** Native checkbox with the system's box: navy, lime when checked, lime focus ring. */
export function Checkbox({
  children,
  error,
  className,
  id: idProp,
  ...rest
}: CheckboxProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const errorId = `${id}-error`;

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-start gap-3">
        {/* 44px tap target around an 18px box; the negative margin keeps the layout. */}
        <span className="relative -mx-3.25 -mt-3 -mb-3.25 flex size-11 shrink-0 items-center justify-center">
          <input
            id={id}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
            {...rest}
          />
          <span
            aria-hidden
            className={cn(
              'pointer-events-none size-4.5 rounded-chip border bg-navy-900',
              'transition-colors duration-100 ease-out peer-checked:border-lime peer-checked:bg-lime',
              error
                ? 'border-critical'
                : 'border-navy-500 peer-hover:border-cloud-muted',
              'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lime'
            )}
          />
          <Check
            size={13}
            strokeWidth={3}
            aria-hidden
            className="pointer-events-none absolute inset-0 m-auto text-on-lime opacity-0 peer-checked:opacity-100"
          />
        </span>
        <label
          htmlFor={id}
          className="cursor-pointer font-mono text-body-sm text-cloud-muted"
        >
          {children}
        </label>
      </div>
      {error && (
        <p
          id={errorId}
          className="flex items-start gap-1.5 pl-7.5 font-mono text-body-sm text-critical"
        >
          <CircleAlert size={14} aria-hidden className="mt-0.75 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
