'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { RepoRow } from '@/components/ui/RepoRow';
import { RepoRowSkeleton } from '@/components/ui/SkeletonLoaders';
import {
  fetchRecentReports,
  repoDisplayName,
  reportHref,
  type JobSummary,
} from '@/lib/scans';

type State =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; reports: JobSummary[] };

/** The latest finished scans, newest first. No scores: the backend doesn't compute them yet. */
export function RecentReports() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  const load = useCallback(async () => {
    setState({ kind: 'loading' });
    try {
      setState({ kind: 'ready', reports: await fetchRecentReports(5) });
    } catch {
      setState({ kind: 'error' });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Card padding="none" aria-busy={state.kind === 'loading'}>
      <CardHeader
        level={2}
        title="Recent reports"
        className="px-5 pt-5 pb-3 md:px-6 md:pt-6"
      />
      {state.kind === 'loading' && (
        <>
          <span className="sr-only">Loading recent reports…</span>
          <RepoRowSkeleton rows={3} />
        </>
      )}
      {state.kind === 'error' && (
        <div className="flex flex-col items-start gap-3 px-5 pb-6 md:px-6">
          <p className="font-mono text-body-sm text-cloud-muted">
            Couldn’t load your reports.
          </p>
          <Button variant="secondary" size="sm" onClick={load}>
            Try again
          </Button>
        </div>
      )}
      {state.kind === 'ready' &&
        (state.reports.length === 0 ? (
          <p className="px-5 pb-6 font-mono text-body-sm text-cloud-muted md:px-6">
            No reports yet. Your first scan will show up here.
          </p>
        ) : (
          <ul className="divide-y divide-navy-500 border-t border-navy-500">
            {state.reports.map((job) => (
              <RepoRow
                key={job.job_id}
                name={repoDisplayName(job.project_name)}
                href={reportHref(job.job_id)}
                scannedAt={job.completed_at ?? job.created_at}
              />
            ))}
          </ul>
        ))}
    </Card>
  );
}
