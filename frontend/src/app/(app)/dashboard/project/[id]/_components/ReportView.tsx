'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { FileSearch, TriangleAlert } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Tabs } from '@/components/ui/Tabs';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';
import { setJumpTarget } from '@/lib/jump-to-file';
import {
  fetchReport,
  mapReport,
  type FindingGroup,
  type Report,
} from '@/lib/report';
import { isFailed, isRunning, scanHref } from '@/lib/scans';
import { CapabilityList } from './CapabilityList';
import { FindingList, type FeedbackState } from './FindingList';
import { FlawDrawer } from './FlawDrawer';
import { Overview, type ReportTab } from './Overview';
import { ReportHeader } from './ReportHeader';
import { ScoreCards } from './ScoreCards';
import { ArchitectureMini } from './rail/ArchitectureMini';
import { FlawFiles, filesWithFindings } from './rail/FlawFiles';
import { ScanActivity } from './rail/ScanActivity';
import { ScanLog } from './rail/ScanLog';

const TABS: ReportTab[] = [
  'overview',
  'capabilities',
  'security',
  'missing',
  'hygiene',
];
const GROUP_TABS: FindingGroup[] = ['security', 'missing', 'hygiene'];

type Load =
  | { state: 'loading' }
  | { state: 'ready'; report: Report }
  | { state: 'failed-scan'; error: string | null }
  | { state: 'not-found' }
  | { state: 'error'; message: string };

function setParam(key: string, value: string | null, mode: 'push' | 'replace') {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(key);
  else url.searchParams.set(key, value);
  window.history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', url);
}

export function ReportView({ jobId }: { jobId: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [load, setLoad] = useState<Load>({ state: 'loading' });
  const [fileFilter, setFileFilter] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState>({});
  const openedHere = useRef(false);

  const tabParam = params.get('tab') as ReportTab | null;
  const tab: ReportTab =
    tabParam && TABS.includes(tabParam) ? tabParam : 'overview';
  const flawId = params.get('flaw');

  const loadReport = useCallback(async () => {
    setLoad({ state: 'loading' });
    try {
      const job = await fetchReport(jobId);
      if (isRunning(job.status)) {
        router.replace(scanHref(jobId));
        return;
      }
      if (isFailed(job.status)) {
        setLoad({
          state: 'failed-scan',
          error: (job as { error?: string | null }).error ?? null,
        });
        return;
      }
      // Older report pages (journeys, architecture map) read the current job from here.
      localStorage.setItem('activeJobId', jobId);
      if (job.feedback) {
        setFeedback(
          Object.fromEntries(
            Object.entries(job.feedback).map(([id, f]) => [
              id,
              { status: f.status ?? undefined, vote: f.vote ?? undefined },
            ])
          )
        );
      }
      setLoad({ state: 'ready', report: mapReport(job) });
    } catch (err) {
      if (err instanceof ApiError && (err.status === 404 || err.status === 403))
        setLoad({ state: 'not-found' });
      else
        setLoad({
          state: 'error',
          message:
            'We couldn’t load this report. Check your connection and try again.',
        });
    }
  }, [jobId, router]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  // Back button closed the drawer: forget that we pushed the entry.
  useEffect(() => {
    if (!flawId) openedHere.current = false;
  }, [flawId]);

  // Going back onto a history entry Next didn't create (an #anchor, for
  // example) doesn't update useSearchParams, which would leave the drawer
  // open on a URL without ?flaw=. Re-sync from the real URL when they differ.
  const flawRef = useRef(flawId);
  flawRef.current = flawId;
  useEffect(() => {
    const onPop = () =>
      requestAnimationFrame(() => {
        const inUrl = new URLSearchParams(window.location.search).get('flaw');
        if (inUrl !== flawRef.current)
          window.history.replaceState(null, '', window.location.href);
      });
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openFlaw = useCallback((id: string) => {
    openedHere.current = true;
    setParam('flaw', id, 'push');
  }, []);

  const closeFlaw = useCallback(() => {
    if (openedHere.current) {
      openedHere.current = false;
      window.history.back();
    } else {
      setParam('flaw', null, 'replace');
    }
  }, []);

  const selectTab = useCallback(
    (next: string) =>
      setParam('tab', next === 'overview' ? null : next, 'replace'),
    []
  );

  const report = load.state === 'ready' ? load.report : null;

  const selectFile = useCallback(
    (path: string | null) => {
      setFileFilter(path);
      if (!path || !report) return;
      // From Overview or Capabilities, jump to the first tab with findings in that file.
      if (
        tab === 'overview' ||
        (tab === 'capabilities' &&
          !report.capabilities.some((c) => c.files.includes(path)))
      ) {
        const hit = GROUP_TABS.find((g) =>
          report.groups[g].some(
            (f) => f.file === path || f.evidence.some((e) => e.file === path)
          )
        );
        if (hit) selectTab(hit);
        else if (report.capabilities.some((c) => c.files.includes(path)))
          selectTab('capabilities');
      }
    },
    [report, tab, selectTab]
  );

  // The rail's height, for its sticky offset (see the <aside>). Written as a CSS variable: no re-render.
  const measureRail = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const set = () => el.style.setProperty('--rail-h', `${el.offsetHeight}px`);
    set();
    const observer = new ResizeObserver(set);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Offer this report's files to the top bar's "Jump to file" (Ctrl/Cmd+K).
  const selectFileRef = useRef(selectFile);
  selectFileRef.current = selectFile;
  useEffect(() => {
    if (!report) return;
    const flagged = filesWithFindings(report.flaws);
    const paths = new Set([...flagged.keys(), ...report.files]);
    setJumpTarget({
      files: [...paths].map((path) => ({
        path,
        severities: flagged.get(path) ?? [],
      })),
      onJump: (path) => {
        selectFileRef.current(path);
        requestAnimationFrame(() =>
          document.getElementById('report-sections')?.scrollIntoView({
            block: 'start',
            behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
              .matches
              ? 'auto'
              : 'smooth',
          })
        );
      },
    });
    return () => setJumpTarget(null);
  }, [report]);

  const flaw = useMemo(
    () =>
      report && flawId
        ? (report.flaws.find((f) => f.id === flawId) ?? null)
        : null,
    [report, flawId]
  );

  if (load.state === 'loading') return <ReportSkeleton />;

  if (load.state === 'not-found') {
    return (
      <div className="container-page py-16">
        <h1 className="sr-only">Report</h1>
        <EmptyState
          icon={FileSearch}
          level={2}
          title="Report not found"
          description="This report doesn’t exist, or it belongs to an organization you’re not in."
          actionHref="/dashboard"
          actionLabel="Back to projects"
        />
      </div>
    );
  }

  if (load.state === 'error') {
    return (
      <div className="container-page py-16">
        <h1 className="sr-only">Report</h1>
        <ErrorBanner
          title="Report didn’t load"
          message={load.message}
          onRetry={loadReport}
        />
      </div>
    );
  }

  if (load.state === 'failed-scan') {
    return (
      <div className="container-page py-16">
        <h1 className="sr-only">Report</h1>
        <EmptyState
          icon={TriangleAlert}
          level={2}
          title="This scan didn’t finish"
          description={
            load.error
              ? `It stopped with: ${load.error}`
              : 'It stopped before writing a report.'
          }
          actionHref={scanHref(jobId)}
          actionLabel="See what happened"
        />
      </div>
    );
  }

  const { groups } = load.report;
  const r = load.report;
  const notChecked = Boolean(r.reasoningUnavailable);

  return (
    <div className="container-page flex flex-col gap-8 pt-8 pb-20 sm:pt-10">
      <ReportHeader report={r} />

      {r.reasoningUnavailable && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-card border border-warning/40 bg-warning/10 px-5 py-4"
        >
          <TriangleAlert
            size={18}
            aria-hidden
            className="mt-0.5 shrink-0 text-warning"
          />
          <p className="font-mono text-body-sm text-cloud">
            {r.reasoningUnavailable}
          </p>
        </div>
      )}

      <ScoreCards report={r} />

      <div className="mt-2 grid grid-cols-1 gap-8 rail:grid-cols-[minmax(0,1fr)_380px] rail:items-start">
        <div id="report-sections" className="min-w-0 scroll-mt-32">
          <Tabs
            label="Report sections"
            value={tab}
            onValueChange={selectTab}
            items={[
              {
                id: 'overview',
                label: 'Overview',
                content: (
                  <Overview
                    report={r}
                    onOpen={openFlaw}
                    onTab={selectTab}
                    feedback={feedback}
                  />
                ),
              },
              {
                id: 'capabilities',
                label: 'Capabilities',
                // No counts when nothing was checked: "0" would read as all clear.
                count: notChecked ? undefined : r.capabilities.length,
                content: (
                  <CapabilityList
                    capabilities={r.capabilities}
                    fileFilter={fileFilter}
                    notChecked={notChecked}
                  />
                ),
              },
              ...GROUP_TABS.map((g) => ({
                id: g,
                label: {
                  security: 'Security flaws',
                  missing: 'Missing logic',
                  hygiene: 'Hygiene',
                }[g],
                count: notChecked ? undefined : groups[g].length,
                content: (
                  <FindingList
                    group={g}
                    flaws={groups[g]}
                    fileFilter={fileFilter}
                    onClearFile={() => setFileFilter(null)}
                    onOpen={openFlaw}
                    feedback={feedback}
                    notChecked={notChecked}
                  />
                ),
              })),
            ]}
          />
        </div>

        {/*
         * The rail: instruments beside the report; under 980px it follows the
         * report. It never scrolls on its own. When it fits the window it sticks
         * under the top bar (5rem); when it's taller, top goes negative so it
         * scrolls with the page until its bottom edge shows, then sticks there.
         */}
        <aside
          ref={measureRail}
          aria-label="Scan details"
          className={cn(
            'grid grid-cols-1 content-start gap-4 sm:grid-cols-2 print:hidden',
            'rail:sticky rail:top-[min(5rem,calc(100dvh_-_var(--rail-h,0px)_-_1rem))] rail:grid-cols-1'
          )}
        >
          {r.events.length > 0 && (
            <ScanLog
              events={r.events}
              target={`${r.name}${r.branch ? `@${r.branch}` : ''}`}
            />
          )}
          {!notChecked && (
            <FlawFiles
              flaws={r.flaws}
              selected={fileFilter}
              onSelect={selectFile}
            />
          )}
          <ArchitectureMini
            name={r.name}
            capabilities={r.capabilities}
            flaws={r.flaws}
          />
          <ScanActivity name={r.name} jobId={r.jobId} />
        </aside>
      </div>

      <FlawDrawer
        report={r}
        flaw={flaw}
        notFound={flawId !== null && flaw === null}
        onClose={closeFlaw}
        feedback={feedback}
        onFeedback={(id, next) =>
          setFeedback((prev) => ({ ...prev, [id]: next }))
        }
      />
    </div>
  );
}

function ReportSkeleton() {
  const block =
    'animate-pulse rounded-card bg-navy-700 motion-reduce:animate-none';
  return (
    <div
      className="container-page flex flex-col gap-8 pt-10 pb-20"
      aria-busy="true"
      aria-label="Loading report"
    >
      <div className="flex flex-col gap-3">
        <div className={cn(block, 'h-12 w-72 max-w-full rounded-input')} />
        <div className={cn(block, 'h-4 w-48 rounded-input')} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
        <div className={cn(block, 'h-36 sm:col-span-3 lg:col-span-1')} />
        <div className={cn(block, 'h-36')} />
        <div className={cn(block, 'h-36')} />
        <div className={cn(block, 'h-36')} />
      </div>
      <div className={cn(block, 'h-8 w-full max-w-2xl rounded-input')} />
      <div className="grid grid-cols-1 gap-8 rail:grid-cols-[minmax(0,1fr)_380px]">
        <div className={cn(block, 'h-80')} />
        <div className={cn(block, 'h-80')} />
      </div>
    </div>
  );
}
