'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { History, Trash2, ExternalLink, FolderGit2 } from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { TimedUndoAction } from '@/components/TimedUndoAction';
import { BackButton } from '@/components/BackButton';
import { TableSkeleton } from '@/components/ui/SkeletonLoaders';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function HistoryPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [repos, setRepos] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{
    jobId: string;
    title: string;
  } | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // Jobs are the page: a failure must show the error, not an empty history.
      // Repo names only label the rows, so that request may fail quietly.
      const [jobsRes, reposRes] = await Promise.all([
        fetchApi('/repositories/jobs'),
        fetchApi('/repositories/').catch(() => null),
      ]);

      const jobsData = await jobsRes.json();
      setJobs(jobsData.jobs || []);
      if (reposRes && reposRes.ok) {
        const reposData = await reposRes.json();
        const repoMap: Record<string, string> = {};
        reposData.repositories?.forEach((r: any) => {
          repoMap[r.repo_id] = r.name;
        });
        setRepos(repoMap);
      }
    } catch {
      setError('Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const initiateDelete = (jobId: string, title: string) => {
    setPendingDelete({ jobId, title });
  };

  const confirmDelete = async (jobId: string) => {
    try {
      const res = await fetchApi(`/repositories/jobs/${jobId}`, {
        method: 'DELETE',
      }).catch(() => null);

      if (res && res.ok) {
        setJobs((prev) => prev.filter((j) => j.job_id !== jobId));
        if (localStorage.getItem('activeJobId') === jobId) {
          localStorage.removeItem('activeJobId');
        }
      }
    } catch {
      // Ignored
    } finally {
      setPendingDelete(null);
    }
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const activeJobsList = jobs.filter((j) => j.job_id !== pendingDelete?.jobId);

  return (
    <>
      <div className="w-full max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6 flex-1 flex flex-col animate-fade-in">
        <BackButton label="Back to Dashboard" href="/dashboard" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-textmain flex items-center gap-3">
              <span className="p-2 rounded-2xl bg-primarylight text-primary">
                <History size={24} />
              </span>
              Analysis History Ledger
            </h1>
            <p className="text-xs sm:text-sm text-textmuted mt-1">
              Historical ledger of repository reasoning runs with rollback
              protection.
            </p>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : error ? (
          <ErrorBanner
            title="History didn’t load"
            message={error}
            onRetry={fetchData}
          />
        ) : activeJobsList.length === 0 ? (
          <EmptyState
            icon={History}
            title="No Analysis History"
            description="You have not analyzed any repositories yet. Ingest your first codebase to record reasoning runs."
            actionHref="/dashboard/upload"
            actionLabel="Analyze Repository"
          />
        ) : (
          <div className="card-premium overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surfaceraised border-b border-bordercolor text-code-sm font-bold uppercase tracking-wider text-textdim font-heading">
                    <th className="p-4">Repository</th>
                    <th className="p-4 hidden sm:table-cell">Job ID</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 hidden md:table-cell">Analyzed At</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-bordercolor text-xs">
                  {activeJobsList.map((job) => {
                    const repoName =
                      repos[job.repo_id] || job.project_name || 'Repository';
                    const isCompleted =
                      job.status?.toUpperCase() === 'COMPLETED';

                    return (
                      <tr
                        key={job.job_id}
                        className="hover:bg-surfaceraised/50 transition-colors"
                      >
                        <td className="p-4 font-semibold text-textmain flex items-center gap-2.5">
                          <FolderGit2
                            size={16}
                            className="text-primary shrink-0"
                          />
                          <span className="truncate max-w-50" title={repoName}>
                            {repoName}
                          </span>
                        </td>
                        <td className="p-4 font-mono text-textmuted hidden sm:table-cell">
                          {job.job_id?.slice(0, 10)}…
                        </td>
                        <td className="p-4">
                          <span
                            className={`text-code-sm font-bold px-2.5 py-0.5 rounded-full border ${
                              isCompleted
                                ? 'bg-success/10 text-success border-success/30'
                                : 'bg-warning/10 text-warning border-warning/30'
                            }`}
                          >
                            {job.status}
                          </span>
                        </td>
                        <td className="p-4 text-textmuted hidden md:table-cell font-mono">
                          {formatDate(job.created_at)}
                        </td>
                        <td className="p-4 text-right space-x-2">
                          <Link
                            href={`/dashboard/project/${job.job_id}`}
                            className="btn-secondary text-code-sm px-3 py-1.5 inline-flex"
                          >
                            <span>Inspect</span>
                            <ExternalLink size={12} />
                          </Link>
                          <button
                            onClick={() => initiateDelete(job.job_id, repoName)}
                            type="button"
                            aria-label={`Delete ${repoName} analysis run`}
                            className="inline-flex size-11 items-center justify-center rounded-lg text-textdim transition-colors hover:bg-error/10 hover:text-error lg:size-8"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Two-stage TimedUndoAction Deletion Toast */}
      {pendingDelete && (
        <TimedUndoAction
          itemTitle={pendingDelete.title}
          onConfirmDelete={() => confirmDelete(pendingDelete.jobId)}
          onCancelUndo={() => setPendingDelete(null)}
        />
      )}
    </>
  );
}
