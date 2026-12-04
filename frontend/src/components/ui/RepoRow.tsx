import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronRight, FolderGit2, Lock } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';
import { Badge } from './Badge';
import { RelativeTime } from './RelativeTime';
import { ScoreRing } from './ScoreRing';

/** AnalysisJob.status from the backend. */
export type JobStatus =
  | 'QUEUED'
  | 'INGESTING'
  | 'PARSING'
  | 'REASONING'
  | 'PERSISTING'
  | 'COMPLETED'
  | 'FAILED';

const RUNNING: JobStatus[] = [
  'QUEUED',
  'INGESTING',
  'PARSING',
  'REASONING',
  'PERSISTING',
];

type RepoRowProps = {
  /** "owner/repo" or a project name. The owner part is shown muted. */
  name: string;
  /** Makes the whole row a link (reports lists). Not allowed together with actions. */
  href?: string;
  isPrivate?: boolean;
  language?: string | null;
  branch?: string;
  /** Last push to the repo: "Updated 2h ago". */
  updatedAt?: string | Date | null;
  /** Last scan finished: "Scanned 3d ago". Shown instead of updatedAt when both are set. */
  scannedAt?: string | Date | null;
  /** Latest scan status. Omit for repos that were never scanned. */
  status?: JobStatus | string;
  /** 0–100 health score. Only drawn when it's a number. */
  score?: number | null;
  /** Open critical/high findings, shown as a compact count. */
  criticalCount?: number;
  /** Controls at the end, e.g. a Review button. */
  actions?: ReactNode;
  className?: string;
};

function StatusSlot({
  status,
  score,
}: {
  status?: string;
  score?: number | null;
}) {
  const upper = status?.toUpperCase() as JobStatus | undefined;
  if (upper === 'FAILED') {
    return (
      <Badge tone="critical" size="sm">
        Scan failed
      </Badge>
    );
  }
  if (upper && RUNNING.includes(upper)) {
    // Hidden on phones: the row's action ("View progress") already says it, and the name needs the room.
    return (
      <span className="hidden sm:flex">
        <Badge tone="info" size="sm" dot="pulse">
          Scanning
        </Badge>
      </span>
    );
  }
  if (typeof score === 'number')
    return <ScoreRing value={score} size="sm" animate={false} />;
  return null;
}

/**
 * One repository in a list: repo picker, projects, recent reports.
 * Render rows inside a `<ul className="divide-y divide-navy-500">`; RepoRow is the `<li>`.
 */
export function RepoRow({
  name,
  href,
  isPrivate,
  language,
  branch,
  updatedAt,
  scannedAt,
  status,
  score,
  criticalCount,
  actions,
  className,
}: RepoRowProps) {
  const slash = name.indexOf('/');
  const owner = slash > 0 ? name.slice(0, slash + 1) : '';
  const repo = slash > 0 ? name.slice(slash + 1) : name;

  const body = (
    <>
      <FolderGit2 size={18} aria-hidden className="shrink-0 text-cloud-muted" />
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-2 font-mono text-body-md">
          <span className="truncate">
            {owner && <span className="text-cloud-muted">{owner}</span>}
            <span className="text-cloud">{repo}</span>
          </span>
          {isPrivate && (
            <>
              <Lock
                size={13}
                aria-hidden
                className="shrink-0 text-cloud-muted"
              />
              <span className="sr-only">(private)</span>
            </>
          )}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-code-sm text-cloud-muted">
          {language && <span>{language}</span>}
          {branch && <span>{branch}</span>}
          {scannedAt ? (
            <span>
              Scanned <RelativeTime date={scannedAt} />
            </span>
          ) : (
            updatedAt && (
              <span>
                Updated <RelativeTime date={updatedAt} />
              </span>
            )
          )}
        </p>
      </div>
      {typeof criticalCount === 'number' && criticalCount > 0 && (
        // Hidden on phones so the repo name keeps its room.
        <span className="hidden sm:flex">
          <Badge tone="critical" size="sm">
            {criticalCount} critical
          </Badge>
        </span>
      )}
      <StatusSlot status={status} score={score} />
    </>
  );

  const rowClasses = cn(
    'group/row flex min-h-[4.75rem] items-center gap-3 px-4 py-3 sm:gap-4 sm:px-5',
    'transition-colors duration-100 ease-out ui-hover:bg-navy-600/60'
  );

  if (href) {
    return (
      <li className={className}>
        <Link
          href={href}
          className={cn(rowClasses, focusRing, 'ui-focus:-outline-offset-2')}
        >
          {body}
          <ChevronRight
            size={16}
            aria-hidden
            className="shrink-0 text-cloud-muted transition-transform duration-100 ease-out group-hover/row:translate-x-0.5 motion-reduce:transition-none"
          />
        </Link>
      </li>
    );
  }

  return (
    <li className={cn(rowClasses, className)}>
      {body}
      {actions}
    </li>
  );
}
