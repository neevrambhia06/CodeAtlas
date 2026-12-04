'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FolderSearch, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Input } from '@/components/ui/Input';
import { RepoRow } from '@/components/ui/RepoRow';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { RepoRowSkeleton } from '@/components/ui/SkeletonLoaders';
import { parseApiDate } from '@/lib/time';
import {
  fetchProjects,
  isRunning,
  reportHref,
  rescan,
  scanHref,
  type Project,
} from '@/lib/scans';

type Load =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; projects: Project[]; loadedAt: number };
type Range = 'all' | 'week';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Projects: every repo you've scanned, latest scan first. */
export default function ProjectsPage() {
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ kind: 'loading' });
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<Range>('all');
  const [rescanning, setRescanning] = useState<string | null>(null);
  const [rescanError, setRescanError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setLoad({ kind: 'loading' });
    try {
      const projects = await fetchProjects();
      // New accounts have nothing to show yet: start them on the repo picker.
      if (projects.length === 0) {
        router.replace('/dashboard/new');
        return;
      }
      setLoad({ kind: 'ready', projects, loadedAt: Date.now() });
    } catch {
      setLoad({ kind: 'error' });
    }
  }, [router]);

  useEffect(() => {
    // OAuth sign-in hands the profile over in the URL hash (auth/routes.py).
    if (window.location.hash) {
      const hash = new URLSearchParams(window.location.hash.slice(1));
      if (hash.has('role') || hash.has('name') || hash.has('email')) {
        localStorage.setItem('role', hash.get('role') || 'Developer');
        localStorage.setItem('name', hash.get('name') || '');
        localStorage.setItem('email', hash.get('email') || '');
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
    void loadProjects();
  }, [loadProjects]);

  const visible = useMemo(() => {
    if (load.kind !== 'ready') return [];
    const q = query.trim().toLowerCase();
    const since = load.loadedAt - WEEK_MS;
    return load.projects.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (range === 'week') {
        const at = parseApiDate(p.latest.completed_at ?? p.latest.created_at);
        if (!at || at.getTime() < since) return false;
      }
      return true;
    });
  }, [load, query, range]);

  const onRescan = async (project: Project) => {
    setRescanning(project.latest.repo_id);
    setRescanError(null);
    try {
      router.push(scanHref(await rescan(project.latest.repo_id)));
    } catch (err) {
      setRescanning(null);
      setRescanError(
        err instanceof Error ? err.message : 'Couldn’t start the re-scan.'
      );
    }
  };

  return (
    <div className="container-page flex flex-col gap-8 pt-8 pb-20 sm:pt-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-display-md font-bold text-cloud">
            Projects
          </h1>
          <p className="mt-2 font-mono text-body-md text-cloud-muted">
            {load.kind === 'ready'
              ? `${load.projects.length} ${load.projects.length === 1 ? 'project' : 'projects'}, latest scan first.`
              : 'Every repository you’ve scanned.'}
          </p>
        </div>
        <Button
          href="/dashboard/new"
          leadingIcon={<Plus size={16} aria-hidden />}
        >
          Add project
        </Button>
      </header>

      {load.kind === 'error' && (
        <ErrorBanner
          title="Projects didn’t load"
          message="Check your connection and try again."
          onRetry={loadProjects}
        />
      )}

      {load.kind !== 'error' && (
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <Input
            label="Search projects"
            hideLabel
            type="search"
            placeholder="Search projects…"
            leadingIcon={<Search size={16} aria-hidden />}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-w-0 flex-1"
            disabled={load.kind === 'loading'}
          />
          <SegmentedControl<Range>
            label="Show"
            value={range}
            onChange={setRange}
            options={[
              { value: 'all', label: 'All' },
              { value: 'week', label: 'Scanned this week' },
            ]}
          />
        </div>
      )}

      {rescanError && (
        <p role="alert" className="font-mono text-body-sm text-critical">
          {rescanError}
        </p>
      )}

      {load.kind === 'loading' && (
        <Card padding="none" aria-busy="true">
          <span className="sr-only">Loading projects…</span>
          <RepoRowSkeleton rows={5} />
        </Card>
      )}

      {load.kind === 'ready' &&
        (visible.length === 0 ? (
          <EmptyState
            icon={FolderSearch}
            level={2}
            title={
              query
                ? `No projects match “${query}”`
                : 'Nothing scanned this week'
            }
            description={
              query
                ? 'Check the spelling, or clear the search.'
                : 'Re-scan a project, or add a new one.'
            }
            onAction={() => {
              setQuery('');
              setRange('all');
            }}
            actionLabel="Show all projects"
          />
        ) : (
          <Card padding="none" className="overflow-hidden">
            <ul className="divide-y divide-navy-500">
              {visible.map((project) => {
                const job = project.latest;
                const running = isRunning(job.status);
                return (
                  <RepoRow
                    key={project.name}
                    name={project.name}
                    status={job.status}
                    scannedAt={job.completed_at ?? job.created_at}
                    actions={
                      <>
                        {running ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            href={scanHref(job.job_id)}
                          >
                            View progress
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={rescanning === job.repo_id}
                            disabled={rescanning !== null}
                            onClick={() => onRescan(project)}
                          >
                            Re-scan
                          </Button>
                        )}
                        {project.lastReport && (
                          <Button
                            variant="outline"
                            size="sm"
                            href={reportHref(project.lastReport.job_id)}
                          >
                            Open report
                          </Button>
                        )}
                      </>
                    }
                  />
                );
              })}
            </ul>
          </Card>
        ))}
    </div>
  );
}
