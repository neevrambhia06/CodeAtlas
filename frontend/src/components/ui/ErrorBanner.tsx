import { CircleAlert, RefreshCw } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';

interface ErrorBannerProps {
  /** Short summary. Pass null for a single-line message (form errors). */
  title?: string | null;
  message: string;
  onRetry?: () => void;
  className?: string;
}

/** A failed action or load: what went wrong, and a retry when there is one. Announced as an alert. */
export function ErrorBanner({
  title = 'Something went wrong',
  message,
  onRetry,
  className,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col justify-between gap-4 rounded-input border border-critical/40 bg-critical-tint px-4 py-3 sm:flex-row sm:items-center',
        className
      )}
    >
      <div className="flex items-start gap-2.5">
        <CircleAlert
          size={16}
          aria-hidden
          className="mt-0.75 shrink-0 text-critical"
        />
        <div className="font-mono text-body-sm">
          {title && <p className="text-cloud">{title}</p>}
          <p className={title ? 'mt-0.5 text-critical' : 'text-critical'}>
            {message}
          </p>
        </div>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          type="button"
          className={cn(
            'inline-flex h-11 shrink-0 items-center gap-2 self-start rounded-full border border-critical/50 px-4 lg:h-8 lg:px-3.5 font-lcd text-label-sm text-critical',
            'transition-colors duration-100 ease-out ui-hover:bg-critical/10 sm:self-auto',
            focusRing
          )}
        >
          <RefreshCw size={14} aria-hidden />
          Retry
        </button>
      )}
    </div>
  );
}
