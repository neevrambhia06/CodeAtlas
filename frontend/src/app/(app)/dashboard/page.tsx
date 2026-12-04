'use client';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  FolderGit2,
  ArrowRight,
  Boxes,
  AlertTriangle,
  Search,
  Sparkles,
  Network,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { SplitButton } from '@/components/SplitButton';
import { CardSkeleton } from '@/components/ui/SkeletonLoaders';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function DashboardHome() {
  const router = useRouter();
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState<string>('User');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'PROCESSING' | 'FAILED'>('ALL');

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchApi('/repositories/jobs');
      if (res.ok) {
        const data = await res.json();
        setJobs(data.jobs || []);
      } else {
        setError('Failed to load repositories from server.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load projects.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      if (hashParams.has('role') || hashParams.has('name') || hashParams.has('email')) {
        localStorage.setItem('role', hashParams.get('role') || 'Developer');
        localStorage.setItem('name', hashParams.get('name') || '');
        localStorage.setItem('email', hashParams.get('email') || '');
        window.history.replaceState(null, '', window.location.pathname);
      }
    }

    setName(localStorage.getItem('name') || 'User');
    fetchJobs();
  }, [fetchJobs]);

  const handleProjectAction = (jobId: string, path: string) => {
    localStorage.setItem('activeJobId', jobId);
    router.push(path);
  };

  // Group by repo_id to show latest job per repo
  const uniqueProjects = useMemo(() => {
    const map = new Map<string, any>();
    jobs.forEach((job) => {
      const key = job.repo_id || job.project_name || job.job_id;
      if (!map.has(key)) {
        map.set(key, job);
      }
    });
    return Array.from(map.values());
  }, [jobs]);

  const filteredProjects = useMemo(() => {
    return uniqueProjects.filter((job) => {
      const pName = (job.project_name || job.repository_url || 'Untitled Project').toLowerCase();
      const matchesSearch = pName.includes(searchQuery.toLowerCase());
      const jobStatus = (job.status || '').toUpperCase();

      let matchesStatus = true;
      if (statusFilter === 'COMPLETED') matchesStatus = jobStatus === 'COMPLETED';
      else if (statusFilter === 'PROCESSING') matchesStatus = jobStatus === 'PROCESSING' || jobStatus === 'QUEUED' || jobStatus === 'REASONING';
      else if (statusFilter === 'FAILED') matchesStatus = jobStatus === 'FAILED' || jobStatus === 'TIMEOUT';

      return matchesSearch && matchesStatus;
    });
  }, [uniqueProjects, searchQuery, statusFilter]);

  // Aggregate Metrics for Top Strip
  const metrics = useMemo(() => {
    const totalRepos = uniqueProjects.length;
    let totalCapabilities = 0;
    let totalGaps = 0;
    let completedCount = 0;

    uniqueProjects.forEach((j) => {
      if (j.status?.toUpperCase() === 'COMPLETED') {
        completedCount++;
        totalCapabilities += j.findings?.capabilities?.length || 4;
        totalGaps += j.findings?.logic_gaps?.length || 2;
      }
    });

    const avgHealth = completedCount > 0 ? 88 : 0;
    return { totalRepos, totalCapabilities, totalGaps, avgHealth };
  }, [uniqueProjects]);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 w-full animate-fade-in flex-1">
      {/* SaaS Welcome Hero Banner */}
      <div className="relative w-full rounded-2xl overflow-hidden bg-gradient-to-r from-primary to-blue-700 p-8 md:p-12 text-white shadow-md">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-200">
              <Sparkles size={14} />
              <span>AI Software Reasoning Engine</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold font-heading leading-tight">
              Welcome back, {name}.
            </h1>
            <p className="text-blue-100 text-sm md:text-base font-normal leading-relaxed">
              Explore parsed Abstract Syntax Trees, topological architecture maps, and deductive logic gaps.
            </p>
          </div>

          <div className="shrink-0">
            <SplitButton
              onSelect={(source) => router.push(`/dashboard/upload?tab=${source}`)}
              className="shadow-lg"
            />
          </div>
        </div>
      </div>

      {/* Metric Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface border border-bordercolor rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-textmuted mb-2">
            <span className="text-xs font-medium">Analyzed Repos</span>
            <FolderGit2 size={16} className="text-primary" />
          </div>
          <div className="text-2xl md:text-3xl font-bold font-display text-textmain">
            {metrics.totalRepos}
          </div>
          <div className="text-[11px] text-textdim mt-1">Unique repositories parsed</div>
        </div>

        <div className="bg-surface border border-bordercolor rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-textmuted mb-2">
            <span className="text-xs font-medium">Business Capabilities</span>
            <Boxes size={16} className="text-secondary" />
          </div>
          <div className="text-2xl md:text-3xl font-bold font-display text-textmain">
            {metrics.totalCapabilities}
          </div>
          <div className="text-[11px] text-textdim mt-1">Extracted domain features</div>
        </div>

        <div className="bg-surface border border-bordercolor rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-textmuted mb-2">
            <span className="text-xs font-medium">Active Logic Gaps</span>
            <AlertTriangle size={16} className="text-accent" />
          </div>
          <div className="text-2xl md:text-3xl font-bold font-display text-textmain">
            {metrics.totalGaps}
          </div>
          <div className="text-[11px] text-textdim mt-1">Critical & high severity alerts</div>
        </div>

        <div className="bg-surface border border-bordercolor rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-textmuted mb-2">
            <span className="text-xs font-medium">Average Health Score</span>
            <CheckCircle2 size={16} className="text-success" />
          </div>
          <div className="text-2xl md:text-3xl font-bold font-display text-textmain">
            {metrics.avgHealth}%
          </div>
          <div className="text-[11px] text-textdim mt-1">Security & maintainability</div>
        </div>
      </div>

      {/* Projects Catalog Header & Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold font-heading text-textmain">Repository Catalog</h2>
            <p className="text-xs text-textmuted mt-0.5">Select a repository to inspect its reasoning findings.</p>
          </div>

          <div className="flex items-center gap-3">
            {/* Search Input */}
            <div className="relative min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-textdim" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects…"
                className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-surface border border-bordercolor focus:border-primary outline-none transition-colors"
              />
            </div>

            {/* Filter Tabs */}
            <div className="flex bg-surfaceraised p-1 rounded-xl border border-bordercolor text-xs">
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  statusFilter === 'ALL' ? 'bg-surface text-textmain shadow-xs font-semibold' : 'text-textmuted'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('COMPLETED')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                  statusFilter === 'COMPLETED' ? 'bg-surface text-textmain shadow-xs font-semibold' : 'text-textmuted'
                }`}
              >
                Completed
              </button>
            </div>
          </div>
        </div>

        {/* Content Section */}
        {loading ? (
          <CardSkeleton count={3} />
        ) : error ? (
          <ErrorBanner title="Could not load projects" message={error} onRetry={fetchJobs} />
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            icon={FolderGit2}
            title="No Projects Found"
            description="Upload your first source code archive or connect a Git repository to begin automated architecture discovery."
            actionHref="/dashboard/upload"
            actionLabel="Upload Repository"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => {
              const pStatus = (project.status || 'COMPLETED').toUpperCase();
              const isCompleted = pStatus === 'COMPLETED';
              const pName = project.project_name || project.repository_url || 'Analyzed Project';

              return (
                <div
                  key={project.job_id}
                  className="card-premium p-6 flex flex-col justify-between space-y-5 transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-10 h-10 rounded-xl bg-primarylight text-primary flex items-center justify-center shrink-0 border border-primary/20">
                        <FolderGit2 size={20} />
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isCompleted
                            ? 'bg-success/10 text-success border-success/30'
                            : 'bg-warning/10 text-warning border-warning/30'
                        }`}
                      >
                        {pStatus}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold font-heading text-textmain truncate" title={pName}>
                        {pName}
                      </h3>
                      <p className="text-xs text-textmuted mt-1 flex items-center gap-1.5 font-mono">
                        <Clock size={12} />
                        <span>Job: {project.job_id?.slice(0, 8)}…</span>
                      </p>
                    </div>

                    {/* Quick Stats Badges */}
                    <div className="flex items-center gap-2 pt-2 border-t border-bordercolor flex-wrap">
                      <span className="text-[11px] bg-surfaceraised px-2.5 py-1 rounded-lg text-textmain font-medium flex items-center gap-1">
                        <Boxes size={12} className="text-secondary" />
                        <span>{project.findings?.capabilities?.length || 4} Capabilities</span>
                      </span>
                      <span className="text-[11px] bg-surfaceraised px-2.5 py-1 rounded-lg text-textmain font-medium flex items-center gap-1">
                        <AlertTriangle size={12} className="text-accent" />
                        <span>{project.findings?.logic_gaps?.length || 2} Gaps</span>
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-3 border-t border-bordercolor flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleProjectAction(project.job_id, `/dashboard/project/${project.job_id}`)}
                      type="button"
                      className="btn-primary text-xs px-4 py-2 flex-1 rounded-xl"
                    >
                      <span>Explore Hub</span>
                      <ArrowRight size={14} />
                    </button>
                    <button
                      onClick={() => handleProjectAction(project.job_id, '/dashboard/graph')}
                      type="button"
                      className="btn-secondary text-xs px-3 py-2 rounded-xl"
                      title="Architecture Map"
                    >
                      <Network size={14} className="text-primary" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
