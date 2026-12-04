'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** One line under the title. */
  description?: ReactNode;
  children: ReactNode;
  /** Buttons, right-aligned on wide screens, stacked on phones. */
  footer?: ReactNode;
  /** Block Esc / backdrop close while something is saving. */
  busy?: boolean;
  className?: string;
};

/**
 * A centred dialog on the native <dialog> element: the browser traps
 * focus, makes the page inert, and returns focus to the opener on close.
 * Esc and a backdrop click close it unless `busy`.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  busy,
  className,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      className={cn(
        'm-auto w-[min(32rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-card border border-navy-500 bg-navy-700 p-0 text-cloud shadow-raised',
        'opacity-100 transition-opacity duration-150 starting:opacity-0 motion-reduce:transition-none',
        'backdrop:bg-navy-900/70 backdrop:backdrop-blur-xs',
        className
      )}
    >
      {open && (
        <div className="flex flex-col gap-5 p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-display text-headline-lg font-bold text-cloud"
              >
                {title}
              </h2>
              {description && (
                <p
                  id={descId}
                  className="mt-2 font-mono text-body-md text-cloud-muted"
                >
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Close"
              className={cn(
                'inline-flex size-11 shrink-0 items-center justify-center rounded-input border border-navy-500 text-cloud-muted',
                'transition-colors duration-100 ease-out ui-hover:bg-navy-600 ui-hover:text-cloud disabled:opacity-50',
                focusRing
              )}
            >
              <X size={18} aria-hidden />
            </button>
          </div>
          {children}
          {footer && (
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              {footer}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
