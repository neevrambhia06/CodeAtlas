'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cn, focusRing } from '@/lib/cn';

type DropdownProps = {
  /** Accessible name of the trigger, e.g. "Account menu". */
  label: string;
  /** Trigger content (avatar, icon, chip…). */
  trigger: ReactNode;
  triggerClassName?: string;
  /**
   * `menu`: a list of MenuItems with arrow-key navigation.
   * `dialog`: a non-modal panel (e.g. notifications).
   */
  kind?: 'menu' | 'dialog';
  align?: 'start' | 'end';
  panelClassName?: string;
  children: ReactNode;
};

const itemSelector = '[role="menuitem"]:not([aria-disabled="true"])';

/**
 * Trigger + floating panel. Closes on Escape (focus returns to the
 * trigger), on a click outside, and when a menu item is chosen.
 */
export function Dropdown({
  label,
  trigger,
  triggerClassName,
  kind = 'menu',
  align = 'end',
  panelClassName,
  children,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const items = () =>
    Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>(itemSelector) ?? []
    );

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, close]);

  const openAndFocus = (which: 'first' | 'last') => {
    setOpen(true);
    if (kind !== 'menu') return;
    requestAnimationFrame(() => {
      const list = items();
      (which === 'first' ? list[0] : list[list.length - 1])?.focus();
    });
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (kind !== 'menu') return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      openAndFocus('first');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      openAndFocus('last');
    }
  };

  const onPanelKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    if (event.key === 'Tab') {
      close(false);
      return;
    }
    if (kind !== 'menu') return;
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    let next: HTMLElement | undefined;
    if (event.key === 'ArrowDown') next = list[(index + 1) % list.length];
    else if (event.key === 'ArrowUp')
      next = list[(index - 1 + list.length) % list.length];
    else if (event.key === 'Home') next = list[0];
    else if (event.key === 'End') next = list[list.length - 1];
    if (!next) return;
    event.preventDefault();
    next.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup={kind === 'menu' ? 'menu' : 'dialog'}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => (open ? close(false) : openAndFocus('first'))}
        onKeyDown={onTriggerKeyDown}
        className={cn(focusRing, triggerClassName)}
      >
        {trigger}
      </button>

      {open && (
        <div
          ref={panelRef}
          id={panelId}
          role={kind === 'menu' ? 'menu' : 'dialog'}
          aria-label={label}
          onKeyDown={onPanelKeyDown}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('[role="menuitem"]'))
              close(false);
          }}
          className={cn(
            'absolute top-full z-50 mt-2 min-w-56 rounded-card border border-navy-500 bg-navy-700 p-1.5 shadow-raised',
            'origin-top animate-pop-in motion-reduce:animate-none',
            align === 'end'
              ? 'right-0 origin-top-right'
              : 'left-0 origin-top-left',
            panelClassName
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
}

const itemClasses =
  'flex min-h-11 w-full items-center gap-3 rounded-input px-3 py-2 text-left lg:min-h-9 font-mono text-body-sm text-cloud ' +
  'transition-colors duration-100 ease-out ui-hover:bg-navy-600 focus-visible:bg-navy-600 ' +
  '[&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-cloud-muted';

type MenuItemProps = {
  icon?: ReactNode;
  tone?: 'default' | 'critical';
  className?: string;
  children: ReactNode;
} & (
  | { href: string; onSelect?: undefined }
  | { href?: undefined; onSelect: () => void }
);

export function MenuItem({
  icon,
  tone = 'default',
  className,
  children,
  ...action
}: MenuItemProps) {
  const classes = cn(
    itemClasses,
    focusRing,
    'ui-focus:-outline-offset-2',
    tone === 'critical' && 'text-critical [&>svg]:text-critical',
    className
  );
  if (action.href !== undefined) {
    return (
      <Link
        role="menuitem"
        tabIndex={-1}
        href={action.href}
        className={classes}
      >
        {icon}
        {children}
      </Link>
    );
  }
  return (
    <button
      role="menuitem"
      tabIndex={-1}
      type="button"
      onClick={action.onSelect}
      className={classes}
    >
      {icon}
      {children}
    </button>
  );
}

export function MenuSeparator() {
  return <div role="separator" className="my-1.5 h-px bg-navy-500" />;
}
