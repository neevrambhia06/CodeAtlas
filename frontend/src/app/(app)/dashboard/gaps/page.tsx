'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  CheckCircle2,
  ArrowRight,
  Server,
  Sparkles,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { BackButton } from '@/components/BackButton';
import EvidencePanel, { EvidenceFinding } from '@/components/EvidencePanel';
import { CardSkeleton } from '@/components/ui/SkeletonLoaders';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function LogicGapAlerts() {
  const [gaps, setGaps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');

  // Slide-over Evidence Panel
  const [selectedFinding, setSelectedFinding] =
    useState<EvidenceFinding | null>(null);
  const [isEvidenceOpen, setIsEvidenceOpen] = useState(false);

  const fetchGaps = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const jobsRes = await fetchApi('/repositories/jobs');
      const jobsData = await jobsRes.json();

      const activeJobId =
        typeof window !== 'undefined'
          ? localStorage.getItem('activeJobId')
          : null;
      const latestJob = activeJobId
        ? jobsData.jobs.find((j: any) => j.job_id === activeJobId)
        : [...(jobsData.jobs || [])]
            .reverse()
            .find(
              (j: any) => j.status && j.status.toUpperCase() === 'COMPLETED'
            );

      if (!latestJob) {
        setLoading(false);
        return;
      }

      setCurrentJobId(latestJob.job_id);

      const res = await fetchApi(`/logic-gaps/${latestJob.job_id}`);
      if (res.ok) {
        const data = await res.json();
        setGaps(data.logic_gaps || []);
      } else {
        setError('Failed to fetch logic gaps from software reasoning engine.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred loading logic gaps.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGaps();
  }, [fetchGaps]);

  const severityCounts = useMemo(() => {
    const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    gaps.forEach((g) => {
      const sev = (g.severity || 'MEDIUM').toUpperCase() as keyof typeof counts;
      if (counts[sev] !== undefined) counts[sev]++;
    });
    return counts;
  }, [gaps]);

  const filteredGaps = useMemo(() => {
    if (severityFilter === 'ALL') return gaps;
    return gaps.filter(
      (g) => (g.severity || 'MEDIUM').toUpperCase() === severityFilter
    );
  }, [gaps, severityFilter]);

  const openEvidence = (gap: any) => {
    setSelectedFinding({
      finding_id: gap.gap_id || gap.finding_id || gap.id,
      title: gap.title || gap.name || 'Architectural Logic Gap',
      category: `${(gap.severity || 'HIGH').toUpperCase()} Severity Gap`,
      confidence: gap.confidence || 'HIGH',
      confidence_score: gap.confidence_score,
      reasoning_summary:
        gap.reasoning || gap.description || gap.reasoning_summary,
      evidence:
        gap.evidence ||
        (gap.affected_files
          ? gap.affected_files.map((f: string) => ({ reference: f }))
          : []),
    });
    setIsEvidenceOpen(true);
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity.toUpperCase()) {
      case 'CRITICAL':
        return {
          pill: 'bg-error/10 text-error border-error/30',
          indicator: 'bg-error',
        };
      case 'HIGH':
        return {
          pill: 'bg-warning-tint text-warning border-warning/30',
          indicator: 'bg-warning',
        };
      case 'MEDIUM':
        return {
          pill: 'bg-accent/10 text-accent border-accent/30',
          indicator: 'bg-accent',
        };
      default:
        return {
          pill: 'bg-navy-600 text-cloud-muted border-navy-500',
          indicator: 'bg-cloud-muted',
        };
    }
  };

  return (
    <div className="container-page pt-8 pb-20 space-y-6 flex-1 flex flex-col">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BackButton
            label="Back to Project Overview"
            href={
              currentJobId ? `/dashboard/project/${currentJobId}` : '/dashboard'
            }
            className="mb-3"
          />
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-textmain flex items-center gap-3">
            <span className="p-2 rounded-2xl bg-error/10 text-error">
              <ShieldAlert size={24} />
            </span>
            Logic Gap Alerts
          </h1>
          <p className="text-xs sm:text-sm text-textmuted mt-1">
            Structural edge cases, unhandled errors, missing business
            transactions, and database consistency gaps.
          </p>
        </div>

        {/* Outbound Link to Architecture Map (Fixed Gap 4 from SITEMAP.md) */}
        <Link
          href="/dashboard/graph"
          className="btn-secondary text-xs px-4 py-2 self-start sm:self-auto"
        >
          <Server size={14} className="text-primary" />
          <span>Inspect in Architecture Map</span>
        </Link>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : error ? (
        <ErrorBanner
          title="Could not load logic gaps"
          message={error}
          onRetry={fetchGaps}
        />
      ) : gaps.length === 0 ? (
        <EmptyState
          level={2}
          icon={CheckCircle2}
          title="No logic gaps reported"
          description="This scan didn’t report any. That isn’t proof there are none: if the AI review step was unavailable, nothing was checked. Open the report to see what ran."
          actionHref="/dashboard"
          actionLabel="Back to projects"
        />
      ) : (
        <div className="space-y-6">
          {/* Severity Filter Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 border-b border-bordercolor no-scrollbar">
            <button
              onClick={() => setSeverityFilter('ALL')}
              type="button"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                severityFilter === 'ALL'
                  ? 'bg-cloud text-navy-800 border-primary shadow-sm'
                  : 'bg-surface text-textmuted border-bordercolor hover:text-textmain'
              }`}
            >
              All Gaps ({gaps.length})
            </button>
            <button
              onClick={() => setSeverityFilter('CRITICAL')}
              type="button"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                severityFilter === 'CRITICAL'
                  ? 'bg-critical text-navy-800 border-critical shadow-sm'
                  : 'bg-surface text-error border-bordercolor hover:bg-error/10'
              }`}
            >
              Critical ({severityCounts.CRITICAL})
            </button>
            <button
              onClick={() => setSeverityFilter('HIGH')}
              type="button"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                severityFilter === 'HIGH'
                  ? 'bg-warning text-navy-800 border-warning shadow-sm'
                  : 'bg-surface text-warning border-bordercolor hover:bg-warning-tint'
              }`}
            >
              High ({severityCounts.HIGH})
            </button>
            <button
              onClick={() => setSeverityFilter('MEDIUM')}
              type="button"
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                severityFilter === 'MEDIUM'
                  ? 'bg-warning text-navy-800 border-accent shadow-sm'
                  : 'bg-surface text-accent border-bordercolor hover:bg-accent/10'
              }`}
            >
              Medium ({severityCounts.MEDIUM})
            </button>
          </div>

          {/* Logic Gap Cards Grid */}
          <div className="space-y-4">
            {filteredGaps.map((gap, idx) => {
              const severity = gap.severity || 'HIGH';
              const sevStyle = getSeverityStyle(severity);

              return (
                <div
                  key={gap.gap_id || idx}
                  className="card-premium p-6 space-y-4"
                >
                  {/* Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${sevStyle.indicator}`}
                        ></span>
                        <span
                          className={`text-code-sm font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${sevStyle.pill}`}
                        >
                          {severity} SEVERITY
                        </span>
                        <span className="text-code-sm font-bold text-textdim px-2 py-0.5 rounded-md bg-surfaceraised">
                          {gap.category || 'Architecture Gap'}
                        </span>
                      </div>
                      <h2 className="text-base font-bold font-heading text-textmain">
                        {gap.title ||
                          gap.name ||
                          'Unspecified Architecture Gap'}
                      </h2>
                    </div>

                    <button
                      onClick={() => openEvidence(gap)}
                      type="button"
                      className="btn-secondary text-xs px-3.5 py-1.5 shrink-0 self-start sm:self-auto"
                    >
                      <Sparkles size={13} className="text-primary" />
                      <span>Inspect Evidence</span>
                    </button>
                  </div>

                  {/* Plain Language Rationale */}
                  <p className="text-xs text-textmuted leading-relaxed">
                    {gap.reasoning || gap.description || gap.reasoning_summary}
                  </p>

                  {/* Concrete Remediation Advice */}
                  {gap.remediation && (
                    <div className="bg-primarylight/60 border border-primary/20 rounded-xl p-3.5 text-xs">
                      <span className="font-bold text-primary font-heading block mb-1">
                        Recommended Remediation:
                      </span>
                      <p className="text-textmain leading-relaxed">
                        {gap.remediation}
                      </p>
                    </div>
                  )}

                  {/* Affected Source Files */}
                  {gap.affected_files && gap.affected_files.length > 0 && (
                    <div className="pt-2 border-t border-bordercolor flex items-center justify-between gap-4 text-xs">
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                        <span className="text-textdim text-code-sm shrink-0 font-medium">
                          Impacted:
                        </span>
                        {gap.affected_files.map(
                          (file: string, fIdx: number) => (
                            <span
                              key={fIdx}
                              className="font-mono text-code-sm bg-surfaceraised px-2 py-0.5 rounded text-textmuted shrink-0"
                            >
                              {file}
                            </span>
                          )
                        )}
                      </div>

                      <Link
                        href="/dashboard/graph"
                        className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
                      >
                        <span>View in Graph</span>
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Slide-over Evidence Panel */}
      <EvidencePanel
        finding={selectedFinding}
        isOpen={isEvidenceOpen}
        onClose={() => setIsEvidenceOpen(false)}
      />
    </div>
  );
}
