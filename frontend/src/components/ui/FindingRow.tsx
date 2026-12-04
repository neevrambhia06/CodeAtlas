import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';
import { Badge } from './Badge';
import { SeverityBadge, type Severity } from './SeverityBadge';

export type FindingKind = 'flaw' | 'missing' | 'verified';

type FindingRowProps = {
  title: string;
  kind: FindingKind;
  severity?: Severity;
  /** Where it is. Shown as "name.py:42" (full path in the tooltip). */
  file?: string;
  line?: number;
  /** Makes the row a button, e.g. to open the flaw drawer. */
  onSelect?: () => void;
  /** Extra badge after the title, e.g. "Marked fixed". */
  meta?: ReactNode;
  /** Bare: no border or background, for rows inside a divided list. */
  bare?: boolean;
  className?: string;
};

/** One report finding: what kind it is, what's wrong, and where (file:line). */
export function FindingRow({
  title,
  kind,
  severity,
  file,
  line,
  onSelect,
  meta,
  bare,
  className,
}: FindingRowProps) {
  const fileName = file ? (file.split('/').pop() ?? file) : null;
  const location = file ? `${file}${line ? `:${line}` : ''}` : null;

  const body = (
    <>
      <span className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
        <span className="shrink-0">
          {kind === 'flaw' ? (
            <SeverityBadge severity={severity ?? 'MEDIUM'} size="sm" />
          ) : kind === 'missing' ? (
            // We can only say no evidence was found, never that it's missing for certain.
            <Badge tone="warning" size="sm">
              No evidence
            </Badge>
          ) : (
            <Badge tone="good" size="sm">
              Verified
            </Badge>
          )}
        </span>
        <span className="min-w-0 font-mono text-body-sm text-cloud">
          {title}
        </span>
        {meta}
      </span>
      {location && (
        <code
          title={location}
          className="shrink-0 truncate font-mono text-code-sm text-cloud-muted sm:max-w-[16rem]"
        >
          {fileName}
          {line ? `:${line}` : ''}
        </code>
      )}
      {onSelect && (
        <ChevronRight
          size={16}
          aria-hidden
          className="hidden shrink-0 text-cloud-muted sm:block"
        />
      )}
    </>
  );

  const classes = cn(
    'flex w-full flex-col gap-2 px-4 py-3 text-left sm:flex-row sm:items-center sm:gap-4',
    !bare && 'rounded-input border border-navy-500 bg-navy-900',
    className
  );

  if (onSelect) {
    return (
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          classes,
          'transition-colors duration-100 ease-out ui-hover:bg-navy-600/60',
          focusRing,
          'ui-focus:-outline-offset-2'
        )}
      >
        {body}
      </button>
    );
  }
  return <div className={classes}>{body}</div>;
}
