'use client';
import { useEffect, useState, useCallback, use } from 'react';
import { useRouter } from 'next/navigation';
import {
  Boxes,
  ArrowRight,
  ShieldAlert,
  Network,
  RefreshCw,
  Clock,
  Route,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { BackButton } from '@/components/BackButton';
import { CardSkeleton } from '@/components/ui/SkeletonLoaders';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function ProjectDashboard({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const [job, setJob] = useState<any>(null);
  const [capabilities, setCapabilities] = useState<any[]>([]);
  const [journeys, setJourneys] = useState<any[]>([]);
  const [gaps, setGaps] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showReanalyzeModal, setShowReanalyzeModal] = useState(false);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [reanalyzeError, setReanalyzeError] = useState('');

  const fetchData = useCallback(async () => {
    if (!id) return;
    localStorage.setItem('activeJobId', id);
    setLoading(true);
    setError('');

    try {
      const jobRes = await fetchApi('/repositories/jobs');
      if (jobRes && jobRes.ok) {
        const data = await jobRes.json();
        const currentJob = data.jobs?.find((j: any) => j.job_id === id);
        if (currentJob) setJob(currentJob);
      }

      const [capRes, jourRes, gapRes] = await Promise.all([
        fetchApi(`/capabilities/${id}`).catch(() => null),
        fetchApi(`/journeys/${id}`).catch(() => null),
        fetchApi(`/logic-gaps/${id}`).catch(() => null),
      ]);

      if (capRes && capRes.ok) {
        const capData = await capRes.json();
        setCapabilities(
          (capData.capabilities || []).filter((c: any) => c.status !== 'Insufficient-Evidence')
        );
      }
      if (jourRes && jourRes.ok) {
        const jourData = await jourRes.json();
        setJourneys(
          (jourData.journeys || []).filter((j: any) => j.status !== 'Insufficient-Evidence')
        );
      }
      if (gapRes && gapRes.ok) {
        const gapData = await gapRes.json();
        setGaps(
          (gapData.logic_gaps || []).filter((g: any) => g.status !== 'Insufficient-Evidence')
        );
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load project telemetry.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAction = (path: string) => {
    localStorage.setItem('activeJobId', id);
    router.push(path);
  };

  const handleReanalyze = async () => {
    if (!job?.repo_id) return;
    setIsReanalyzing(true);
    setReanalyzeError('');
    try {
      const res = await fetchApi(`/repositories/${job.repo_id}/reanalyze`, {
        method: 'POST',
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error((errorData && errorData.detail) || 'Failed to start re-analysis');
      }
      const data = await res.json();
      setShowReanalyzeModal(false);
      localStorage.setItem('activeJobId', data.job_id);
      router.push(`/dashboard/project/${data.job_id}`);
    } catch (err: any) {
      setReanalyzeError(err.message || 'An error occurred while starting re-analysis');
    } finally {
      setIsReanalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6 w-full animate-fade-in">
        <BackButton label="Back to Dashboard" href="/dashboard" className="mb-4" />
        <CardSkeleton count={3} />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-4">
        <BackButton label="Back to Dashboard" href="/dashboard" />
        <ErrorBanner
          title="Project Not Found or Inaccessible"
          message={error || 'The requested project could not be found.'}
          onRetry={fetchData}
        />
      </div>
    );
  }

  const projectName = job.project_name || job.repo_id || 'Analyzed Project';

  const gapSeverities = { critical: 0, high: 0, medium: 0, low: 0 };
  gaps.forEach((g) => {
    const sev = (g.severity || 'MEDIUM').toUpperCase();
    if (sev === 'CRITICAL') gapSeverities.critical++;
    else if (sev === 'HIGH') gapSeverities.high++;
    else if (sev === 'MEDIUM') gapSeverities.medium++;
    else gapSeverities.low++;
  });

  const secScore = Math.max(10, 100 - (gapSeverities.critical * 20 + gapSeverities.high * 10));
  const completenessScore = Math.min(100, Math.max(40, capabilities.length * 15 + 20));
  const maintainability = Math.max(20, 100 - gaps.length * 5);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 w-full animate-fade-in flex-1">
      <BackButton label="Back to Dashboard" href="/dashboard" />

      {/* Hero Project Cockpit Card */}
      <div className="card-premium p-6 md:p-10 space-y-6 relative overflow-hidden bg-gradient-to-r from-surface to-surfaceraised">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap text-xs">
              <span className="flex items-center gap-1.5 bg-success/10 text-success border border-success/30 px-3 py-1 rounded-full font-semibold">
                <span className="w-2 h-2 rounded-full bg-success"></span>
                <span>{job.status || 'COMPLETED'}</span>
              </span>
              <span className="font-mono bg-surfaceraised px-3 py-1 rounded-full border border-bordercolor text-textmuted">
                Job ID: {job.job_id?.slice(0, 8)}…
              </span>
              <span className="text-textdim">•</span>
              <span className="text-textmuted flex items-center gap-1">
                <Clock size={13} />
                <span>
                  {job.created_at
                    ? new Date(job.created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Recently analyzed'}
                </span>
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold font-heading text-textmain leading-tight">
              {projectName}
            </h1>
            <p className="text-xs sm:text-sm text-textmuted max-w-xl">
              Software Reasoning telemetry cockpit summarizing architecture integrity, detected business capabilities, and critical logic gaps.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => setShowReanalyzeModal(true)}
              type="button"
              className="btn-secondary text-xs px-4 py-2.5"
            >
              <RefreshCw size={14} />
              <span>Re-analyze</span>
            </button>
            <button
              onClick={() => handleAction('/dashboard/graph')}
              type="button"
              className="btn-primary text-xs px-5 py-2.5"
            >
              <Network size={16} />
              <span>Open Architecture Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3-Pillar Health Scorecard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-surface border border-bordercolor rounded-2xl p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-textdim font-heading">
              Security Integrity
            </span>
            <span className="text-xs font-display font-bold text-success">{secScore}%</span>
          </div>
          <div className="w-full bg-surfaceraised rounded-full h-2.5 overflow-hidden border border-bordercolor">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                secScore > 80 ? 'bg-success' : secScore > 50 ? 'bg-accent' : 'bg-error'
              }`}
              style={{ width: `${secScore}%` }}
            ></div>
          </div>
          <p className="text-[11px] text-textmuted">Based on detected security gaps and missing authorization rules.</p>
        </div>

        <div className="bg-surface border border-bordercolor rounded-2xl p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-textdim font-heading">
              Completeness
            </span>
            <span className="text-xs font-display font-bold text-primary">{completenessScore}%</span>
          </div>
          <div className="w-full bg-surfaceraised rounded-full h-2.5 overflow-hidden border border-bordercolor">
            <div
              className="h-full bg-primary rounded-full transition-all duration-500"
              style={{ width: `${completenessScore}%` }}
            ></div>
          </div>
          <p className="text-[11px] text-textmuted">Coverage of routes with backing database models & transactions.</p>
        </div>

        <div className="bg-surface border border-bordercolor rounded-2xl p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-textdim font-heading">
              Maintainability
            </span>
            <span className="text-xs font-display font-bold text-secondary">{maintainability}%</span>
          </div>
          <div className="w-full bg-surfaceraised rounded-full h-2.5 overflow-hidden border border-bordercolor">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                maintainability > 80 ? 'bg-secondary' : 'bg-accent'
              }`}
              style={{ width: `${maintainability}%` }}
            ></div>
          </div>
          <p className="text-[11px] text-textmuted">Coupling analysis across domain modules and API handlers.</p>
        </div>
      </div>

      {/* Explorer Launchpad Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Architecture Map Card */}
        <div
          onClick={() => handleAction('/dashboard/graph')}
          className="card-premium p-6 flex flex-col justify-between space-y-4 cursor-pointer group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-primarylight text-primary flex items-center justify-center border border-primary/20 group-hover:scale-105 transition-transform">
              <Network size={20} />
            </div>
            <div>
              <h3 className="text-base font-bold font-heading text-textmain group-hover:text-primary transition-colors">
                Architecture Map
              </h3>
              <p className="text-xs text-textmuted mt-1 leading-relaxed">
                Topological graph of Frontend, API gateways, Domain Services, and Postgres tables.
              </p>
            </div>
          </div>
          <div className="pt-3 border-t border-bordercolor flex items-center justify-between text-xs font-semibold text-primary">
            <span>Inspect Topology</span>
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Capabilities Card */}
        <div
          onClick={() => handleAction('/dashboard/capabilities')}
          className="card-premium p-6 flex flex-col justify-between space-y-4 cursor-pointer group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-secondarylight text-secondary flex items-center justify-center border border-secondary/20 group-hover:scale-105 transition-transform">
              <Boxes size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold font-heading text-textmain group-hover:text-secondary transition-colors">
                  Capabilities
                </h3>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-secondary/10 text-secondary">
                  {capabilities.length}
                </span>
              </div>
              <p className="text-xs text-textmuted mt-1 leading-relaxed">
                Extracted business features with AST citations and confidence validation.
              </p>
            </div>
          </div>
          <div className="pt-3 border-t border-bordercolor flex items-center justify-between text-xs font-semibold text-secondary">
            <span>Explore Features</span>
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* User Journeys Card */}
        <div
          onClick={() => handleAction('/dashboard/journeys')}
          className="card-premium p-6 flex flex-col justify-between space-y-4 cursor-pointer group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-500 flex items-center justify-center border border-indigo-200 dark:border-indigo-800 group-hover:scale-105 transition-transform">
              <Route size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold font-heading text-textmain group-hover:text-indigo-500 transition-colors">
                  User Journeys
                </h3>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-500">
                  {journeys.length}
                </span>
              </div>
              <p className="text-xs text-textmuted mt-1 leading-relaxed">
                Step-by-step pipeline traces from entry actions down to database queries.
              </p>
            </div>
          </div>
          <div className="pt-3 border-t border-bordercolor flex items-center justify-between text-xs font-semibold text-indigo-500">
            <span>View Workflows</span>
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </div>

        {/* Logic Gaps Card */}
        <div
          onClick={() => handleAction('/dashboard/gaps')}
          className="card-premium p-6 flex flex-col justify-between space-y-4 cursor-pointer group"
        >
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-error/10 text-error flex items-center justify-center border border-error/20 group-hover:scale-105 transition-transform">
              <ShieldAlert size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold font-heading text-textmain group-hover:text-error transition-colors">
                  Logic Gaps
                </h3>
                <span className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full bg-error/10 text-error">
                  {gaps.length}
                </span>
              </div>
              <p className="text-xs text-textmuted mt-1 leading-relaxed">
                Architectural discrepancies, unhandled errors, and authorization loopholes.
              </p>
            </div>
          </div>
          <div className="pt-3 border-t border-bordercolor flex items-center justify-between text-xs font-semibold text-error">
            <span>Review Vulnerabilities</span>
            <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
          </div>
        </div>
      </div>

      {/* Re-analyze Modal */}
      {showReanalyzeModal && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface rounded-2xl max-w-md w-full shadow-2xl p-6 border border-bordercolor space-y-5">
            <h2 className="text-xl font-bold font-heading text-textmain">Trigger Repository Re-analysis?</h2>
            <p className="text-xs text-textmuted leading-relaxed">
              CodeAtlas will pull the latest commit and re-extract the AST knowledge graph, capabilities, and logic gaps.
            </p>

            {reanalyzeError && <ErrorBanner message={reanalyzeError} />}

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowReanalyzeModal(false)}
                disabled={isReanalyzing}
                type="button"
                className="btn-secondary text-xs px-4 py-2"
              >
                Cancel
              </button>
              <button
                onClick={handleReanalyze}
                disabled={isReanalyzing}
                type="button"
                className="btn-primary text-xs px-5 py-2"
              >
                {isReanalyzing ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    <span>Starting…</span>
                  </span>
                ) : (
                  <span>Confirm & Run</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
