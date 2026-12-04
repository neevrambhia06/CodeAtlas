'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';

export type ToastTone = 'success' | 'error' | 'warning' | 'info';

const tones: Record<
  ToastTone,
  { border: string; icon: string; Icon: typeof Info }
> = {
  success: { border: 'border-good/40', icon: 'text-good', Icon: CircleCheck },
  error: {
    border: 'border-critical/50',
    icon: 'text-critical',
    Icon: CircleAlert,
  },
  warning: {
    border: 'border-warning/40',
    icon: 'text-warning',
    Icon: TriangleAlert,
  },
  info: { border: 'border-info/40', icon: 'text-info', Icon: Info },
};

export type ToastProps = {
  tone?: ToastTone;
  title: ReactNode;
  description?: ReactNode;
  /** One follow-up action, e.g. { label: 'Undo', onClick }. */
  action?: { label: string; onClick: () => void };
  onDismiss?: () => void;
  className?: string;
};

/** The toast surface. Use useToast() to show one; render this directly only for static previews. */
export function Toast({
  tone = 'info',
  title,
  description,
  action,
  onDismiss,
  className,
}: ToastProps) {
  const { border, icon, Icon } = tones[tone];
  return (
    <div
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-card border bg-navy-900 p-4 shadow-raised',
        border,
        className
      )}
    >
      <Icon size={18} aria-hidden className={cn('mt-0.5 shrink-0', icon)} />
      <div className="min-w-0 flex-1">
        <p className="text-body-md text-cloud">{title}</p>
        {description && (
          <p className="mt-0.5 text-body-sm text-cloud-muted">{description}</p>
        )}
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className={cn(
              'mt-2 rounded-sm font-lcd text-label-md text-lime ui-hover:text-lime-hover ui-hover:underline underline-offset-4',
              focusRing
            )}
          >
            {action.label}
          </button>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className={cn(
            '-mt-1 -mr-1 flex size-7 shrink-0 items-center justify-center rounded-full text-cloud-muted',
            'transition-colors duration-100 ui-hover:bg-navy-700 ui-hover:text-cloud',
            focusRing
          )}
        >
          <X size={14} aria-hidden />
        </button>
      )}
    </div>
  );
}

type QueuedToast = Omit<ToastProps, 'onDismiss' | 'className'> & {
  id: number;
  /** ms before auto-dismiss. Default 5000; 8000 when there's an action. */
  duration?: number;
};

type ToastContextValue = {
  show: (toast: Omit<QueuedToast, 'id'>) => number;
  dismiss: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

const MAX_VISIBLE = 3;

function TimedToast({
  toast,
  onDismiss,
}: {
  toast: QueuedToast;
  onDismiss: () => void;
}) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(toast.duration ?? (toast.action ? 8000 : 5000));
  const startedAt = useRef(0);

  useEffect(() => {
    if (paused) return;
    startedAt.current = Date.now();
    const timer = window.setTimeout(onDismiss, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, onDismiss]);

  return (
    <li
      // Errors interrupt; everything else is read by the list's polite live region.
      role={toast.tone === 'error' ? 'alert' : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="motion-safe:animate-toast-in"
    >
      <Toast
        tone={toast.tone}
        title={toast.title}
        description={toast.description}
        action={
          toast.action && {
            label: toast.action.label,
            onClick: () => {
              toast.action?.onClick();
              onDismiss();
            },
          }
        }
        onDismiss={onDismiss}
      />
    </li>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<QueuedToast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((toast: Omit<QueuedToast, 'id'>) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { ...toast, id }].slice(-MAX_VISIBLE));
    return id;
  }, []);

  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ol
        aria-label="Notifications"
        aria-live="polite"
        aria-relevant="additions"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-end gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96"
      >
        {toasts.map((toast) => (
          <TimedToast
            key={toast.id}
            toast={toast}
            onDismiss={() => dismiss(toast.id)}
          />
        ))}
      </ol>
    </ToastContext.Provider>
  );
}
