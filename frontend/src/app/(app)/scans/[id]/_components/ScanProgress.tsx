'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, CircleAlert, GitBranch, LoaderCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { LogoMark } from '@/components/ui/Logo';
import { ApiError } from '@/lib/api';
import { parseApiDate as parseTime } from '@/lib/time';
import { cn, focusRing } from '@/lib/cn';
import {
  fetchScan,
  isDone,
  isFailed,
  isRunning,
  repoDisplayName,
  reportHref,
  rescan,
  ScanStartError,
  scanHref,
  scanStages,
  stageStates,
  type ScanJob,
  type StageState,
} from '@/lib/scans';
import { ScanConstellation } from './ScanConstellation';

const POLL_MS = 2000;
const MAX_MISSES = 5;
const REDIRECT_MS = 1500;

type LogLine = {
  id: string;
  at: Date;
  text: string;
  tone: 'muted' | 'cloud' | 'good' | 'critical';
};

/** What each backend status means, in words, for the log. */
const statusLine: Record<string, string> = {
  QUEUED: 'Code fetched. Waiting for a free worker.',
  INGESTING: 'Scan started.',
  PARSING: 'Reading every file and building the code graph.',
  REASONING: 'Looking for capabilities, security flaws and missing logic.',
  PERSISTING: 'Saving the report.',
};

function clock(date: Date) {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function elapsed(from: Date | null, to: number) {
  if (!from) return '0:00';
  const total = Math.max(0, Math.floor((to - from.getTime()) / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function count(list: unknown[] | undefined, one: string, many: string) {
  const n = list?.length ?? 0;
  return `${n} ${n === 1 ? one : many}`;
}

export function ScanProgress() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [job, setJob] = useState<ScanJob | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [offline, setOffline] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState('');

  const lastStatus = useRef<string | null>(null);
  // The last running status seen, so a failure can be pinned to its stage.
  const [failedDuring, setFailedDuring] = useState<string | undefined>(
    undefined
  );
  const misses = useRef(0);
  const [pollKey, setPollKey] = useState(0);

  const addLine = useCallback((text: string, tone: LogLine['tone']) => {
    setLog((prev) => [
      ...prev,
      { id: `${Date.now()}-${prev.length}`, at: new Date(), text, tone },
    ]);
  }, []);

  // Poll every 2s until the job finishes or fails.
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = async () => {
      try {
        const next = await fetchScan(id);
        if (cancelled) return;
        misses.current = 0;
        setOffline(false);
        setJob(next);

        const status = next.status.toUpperCase();
        if (isRunning(status)) setFailedDuring(status);
        if (status !== lastStatus.current) {
          lastStatus.current = status;
          if (statusLine[status]) addLine(statusLine[status], 'muted');
          if (isDone(status)) {
            const f = next.findings ?? {};
            addLine(
              `Done: ${count(f.capabilities, 'capability', 'capabilities')}, ${count(f.journeys, 'journey', 'journeys')}, ${count(f.gaps, 'gap', 'gaps')} found.`,
              'good'
            );
          }
          if (isFailed(status))
            addLine(
              `Scan stopped: ${next.error || 'no reason given.'}`,
              'critical'
            );
        }
        if (isRunning(status)) timer = setTimeout(tick, POLL_MS);
      } catch (err) {
        if (cancelled) return;
        if (
          err instanceof ApiError &&
          (err.status === 404 || err.status === 403)
        ) {
          setNotFound(true);
          return;
        }
        if (err instanceof ApiError && err.status === 401) return; // fetchApi is sending them to log in
        misses.current += 1;
        if (misses.current >= MAX_MISSES) {
          setOffline(true);
          return;
        }
        timer = setTimeout(tick, POLL_MS);
      }
    };

    tick();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [id, pollKey, addLine]);

  const status = job?.status.toUpperCase() ?? 'QUEUED';
  const running = !job || isRunning(status);
  const done = isDone(status);
  const failed = isFailed(status);

  // Tick the elapsed clock while running.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [running]);

  // Finished: open the report.
  useEffect(() => {
    if (!done) return;
    localStorage.setItem('activeJobId', id);
    const timer = setTimeout(() => router.replace(reportHref(id)), REDIRECT_MS);
    return () => clearTimeout(timer);
  }, [done, id, router]);

  const retry = async () => {
    if (!job) return;
    setRetrying(true);
    setRetryError('');
    try {
      const next = await rescan(job.repo_id);
      router.replace(scanHref(next));
    } catch (err) {
      setRetryError(
        err instanceof ScanStartError
          ? err.message
          : 'Couldn’t start the scan again. Try again in a moment.'
      );
      setRetrying(false);
    }
  };

  if (notFound) {
    return (
      <Centered>
        <ErrorBanner
          title="Scan not found"
          message="This scan doesn’t exist, or it belongs to another workspace."
        />
        <Button href="/dashboard/new" variant="secondary" className="mt-6">
          Pick a repository
        </Button>
      </Centered>
    );
  }

  const states = job ? stageStates(job, failedDuring) : null;
  const created = parseTime(job?.created_at ?? null);
  const finished = parseTime(job?.completed_at ?? null);
  const name = repoDisplayName(job?.project_name);
  const hasPercent = typeof job?.progress === 'number';
  const percent = hasPercent
    ? Math.round(Math.min(100, Math.max(0, job!.progress!)))
    : null;
  const activeLabel = states
    ? scanStages
        .filter((s) => states[s.id] === 'active')
        .map((s) => s.label)
        .join(', ')
    : '';

  return (
    <Centered>
      <header className="flex flex-col items-center text-center">
        <LogoMark size={32} />
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <h1 className="font-display text-headline-lg font-bold break-all text-cloud md:text-display-md">
            {job ? name : 'Loading scan…'}
          </h1>
          {job?.branch && (
            <Badge tone="neutral" variant="outline" size="sm">
              <GitBranch size={12} aria-hidden />
              {job.branch}
            </Badge>
          )}
        </div>
        <p className="sr-only" role="status" aria-live="polite">
          {done
            ? 'Scan complete. Opening the report.'
            : failed
              ? 'The scan failed.'
              : activeLabel}
        </p>
      </header>

      <div className="mt-8 w-full">
        <ScanConstellation
          state={done ? 'done' : failed ? 'failed' : 'running'}
        />
      </div>

      {/* Progress: a percentage only when the backend reports one; otherwise elapsed time. */}
      <section className="mt-8 w-full" aria-label="Progress">
        <div className="flex items-end justify-between gap-4">
          <p className="font-lcd text-score-xl leading-none text-cloud">
            {percent !== null ? (
              <>
                {percent}
                <span className="text-score-lg text-cloud-muted">%</span>
              </>
            ) : (
              <>
                <span className="sr-only">Elapsed time </span>
                {elapsed(created, finished?.getTime() ?? now)}
              </>
            )}
          </p>
          <p className="pb-1 text-right font-mono text-body-sm text-cloud-muted">
            {typeof job?.files_total === 'number' &&
            typeof job.files_done === 'number'
              ? `${job.files_done.toLocaleString('en-IN')} / ${job.files_total.toLocaleString('en-IN')} files`
              : percent === null
                ? 'elapsed'
                : null}
          </p>
        </div>

        {percent !== null ? (
          <div
            role="progressbar"
            aria-label="Scan progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-4 h-1.5 overflow-hidden rounded-full bg-navy-500"
          >
            <div
              className={cn(
                'h-full rounded-full transition-[width] duration-500 ease-out',
                failed ? 'bg-critical' : 'bg-lime'
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
        ) : (
          // One segment per stage: filled when done, pulsing while active.
          <div aria-hidden className="mt-4 grid grid-cols-6 gap-1.5">
            {scanStages.map((s) => {
              const state = states?.[s.id] ?? 'pending';
              return (
                <span
                  key={s.id}
                  className={cn(
                    'h-1.5 rounded-full',
                    state === 'done' && (done ? 'bg-good' : 'bg-lime'),
                    state === 'active' &&
                      'animate-pulse bg-lime/60 motion-reduce:animate-none',
                    state === 'failed' && 'bg-critical',
                    state === 'pending' && 'bg-navy-500'
                  )}
                />
              );
            })}
          </div>
        )}

        <ol className="mt-7 grid grid-cols-1 gap-x-10 gap-y-3.5 sm:grid-cols-2">
          {scanStages.map((s) => (
            <StageItem
              key={s.id}
              label={s.label}
              state={states?.[s.id] ?? 'pending'}
            />
          ))}
        </ol>
        {status === 'REASONING' && !job?.stage && (
          <p className="mt-4 font-mono text-body-sm text-cloud-muted">
            Capabilities, flaws and missing logic are checked in one pass, so
            they finish together.
          </p>
        )}
      </section>

      {failed && (
        <div className="mt-8 w-full">
          <ErrorBanner
            title="The scan failed"
            message={
              job?.error || 'The scanner stopped without giving a reason.'
            }
            onRetry={retrying ? undefined : retry}
          />
          {retrying && (
            <p
              role="status"
              className="mt-3 flex items-center gap-2 font-mono text-body-sm text-cloud-muted"
            >
              <LoaderCircle
                size={14}
                aria-hidden
                className="animate-spin motion-reduce:animate-none"
              />
              Starting a new scan…
            </p>
          )}
          {retryError && (
            <p className="mt-3 font-mono text-body-sm text-critical">
              {retryError}
            </p>
          )}
        </div>
      )}

      {offline && (
        <div className="mt-8 w-full">
          <ErrorBanner
            title="Lost connection"
            message="Can’t reach CodeAtlas to check this scan. It keeps running on the server."
            onRetry={() => {
              misses.current = 0;
              setOffline(false);
              setPollKey((k) => k + 1);
            }}
          />
        </div>
      )}

      <section
        aria-labelledby="log-heading"
        className="mt-8 w-full overflow-hidden rounded-card border border-navy-500 bg-navy-900"
      >
        <div className="flex items-center justify-between gap-4 border-b border-navy-500 px-5 py-3.5">
          <h2
            id="log-heading"
            className="font-lcd text-label-md text-cloud-muted"
          >
            Live log
          </h2>
          {running && !offline && (
            <Badge tone="lime" variant="outline" size="sm" dot="pulse">
              Live
            </Badge>
          )}
        </div>
        <ol className="flex min-h-28 flex-col gap-2 px-5 py-4 font-mono text-code-md">
          {log.length === 0 && (
            <li className="text-cloud-muted">Connecting…</li>
          )}
          {(job?.events?.length
            ? job.events.map((e, i) => ({
                id: `e-${i}`,
                at: parseTime(e.at) ?? new Date(),
                text: e.file
                  ? `${e.message} (${e.file}${e.line ? `:${e.line}` : ''})`
                  : e.message,
                tone: (e.kind === 'flaw' || e.kind === 'gap'
                  ? 'critical'
                  : e.kind === 'capability'
                    ? 'cloud'
                    : 'muted') as LogLine['tone'],
              }))
            : log
          ).map((line) => (
            <li key={line.id} className="flex gap-3">
              <time
                dateTime={line.at.toISOString()}
                className="shrink-0 text-cloud-muted/70"
              >
                {clock(line.at)}
              </time>
              <span
                className={cn(
                  'min-w-0 break-words',
                  line.tone === 'muted' && 'text-cloud-muted',
                  line.tone === 'cloud' && 'text-cloud',
                  line.tone === 'good' && 'text-good',
                  line.tone === 'critical' && 'text-critical'
                )}
              >
                {line.text}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-8 text-center font-mono text-body-sm text-cloud-muted">
        {done ? (
          <>
            Opening the report…{' '}
            <Link
              href={reportHref(id)}
              className={cn(
                'rounded-sm text-cloud underline underline-offset-4',
                focusRing
              )}
            >
              Open it now
            </Link>
          </>
        ) : (
          'Most scans finish in a few minutes. You can leave this page; the report will be in Projects when it’s ready.'
        )}
      </p>
    </Centered>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center px-6 py-10 md:px-10 md:py-14">
      {children}
    </div>
  );
}

function StageItem({ label, state }: { label: string; state: StageState }) {
  return (
    <li className="flex items-center gap-3 font-mono text-body-md">
      <span
        aria-hidden
        className="flex size-5 shrink-0 items-center justify-center"
      >
        {state === 'done' && (
          <span className="flex size-5 items-center justify-center rounded-full border border-good text-good">
            <Check size={12} strokeWidth={3} />
          </span>
        )}
        {state === 'active' && (
          <span className="relative flex size-3">
            <span className="absolute inset-0 animate-ping rounded-full bg-lime/50 motion-reduce:hidden" />
            <span className="relative size-3 rounded-full bg-lime" />
          </span>
        )}
        {state === 'failed' && (
          <CircleAlert size={18} className="text-critical" />
        )}
        {state === 'pending' && (
          <span className="size-3 rounded-full border border-cloud-muted/60" />
        )}
      </span>
      <span
        className={cn(
          state === 'pending'
            ? 'text-cloud-muted'
            : state === 'failed'
              ? 'text-critical'
              : 'text-cloud'
        )}
      >
        {label}
      </span>
      <span className="sr-only">
        {state === 'done'
          ? '(done)'
          : state === 'active'
            ? '(in progress)'
            : state === 'failed'
              ? '(failed)'
              : '(waiting)'}
      </span>
    </li>
  );
}
