'use client';
import { useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
  Boxes,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Sparkles,
  Search,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { BackButton } from '@/components/BackButton';
import EvidencePanel, { EvidenceFinding } from '@/components/EvidencePanel';
import { CardSkeleton } from '@/components/ui/SkeletonLoaders';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function CapabilityExplorer() {
  const [capabilities, setCapabilities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDomain, setSelectedDomain] = useState<string>('ALL');

  // Slide-over Evidence Panel
  const [selectedFinding, setSelectedFinding] =
    useState<EvidenceFinding | null>(null);
  const [isEvidenceOpen, setIsEvidenceOpen] = useState(false);

  const fetchData = useCallback(async () => {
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

      const jobId = latestJob.job_id;
      setCurrentJobId(jobId);

      const capRes = await fetchApi(`/capabilities/${jobId}`).catch(() => null);

      if (capRes && capRes.ok) {
        const capData = await capRes.json();
        setCapabilities(capData.capabilities || []);
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred loading capabilities.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  // Derive unique domain clusters
  const domainClusters = useMemo(() => {
    const domains = new Set<string>();
    capabilities.forEach((c) => {
      const domain =
        c.domain || (c.category ? c.category.split(':')[0] : 'General');
      domains.add(domain);
    });
    return Array.from(domains);
  }, [capabilities]);

  // Filter capabilities by search and domain
  const filteredCapabilities = useMemo(() => {
    return capabilities.filter((c) => {
      const name = c.name || c.category || '';
      const desc = c.description || c.reasoning_summary || '';
      const domain =
        c.domain || (c.category ? c.category.split(':')[0] : 'General');
      const matchesSearch =
        name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        desc.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesDomain =
        selectedDomain === 'ALL' || domain === selectedDomain;
      return matchesSearch && matchesDomain;
    });
  }, [capabilities, searchQuery, selectedDomain]);

  const openEvidence = (cap: any) => {
    setSelectedFinding({
      finding_id: cap.finding_id || cap.id,
      title: cap.name || cap.category || 'Business Capability',
      category: cap.domain || cap.category || 'Business Feature',
      confidence: cap.confidence || 'HIGH',
      confidence_score: cap.confidence_score,
      reasoning_summary: cap.description || cap.reasoning_summary,
      evidence: cap.evidence || [],
    });
    setIsEvidenceOpen(true);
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
            <span className="p-2 rounded-2xl bg-primarylight text-primary">
              <Boxes size={24} />
            </span>
            Business Capability Explorer
          </h1>
          <p className="text-xs sm:text-sm text-textmuted mt-1">
            Deductive clustering of source code entities into verifiable
            business logic modules.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative min-w-60">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-textdim"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search capabilities…"
            className="w-full min-h-11 pl-9 pr-4 py-2 rounded-xl text-xs bg-surface border border-bordercolor outline-none focus-visible:border-lime focus-visible:ring-1 focus-visible:ring-lime transition-colors"
          />
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : error ? (
        <ErrorBanner
          title="Could not load capabilities"
          message={error}
          onRetry={fetchData}
        />
      ) : capabilities.length === 0 ? (
        <EmptyState
          level={2}
          icon={Boxes}
          title="No Business Capabilities Found"
          description="CodeAtlas could not find any recognizable business capabilities in this repository."
          actionHref="/dashboard/upload"
          actionLabel="Upload Repository"
        />
      ) : (
        <div className="space-y-6">
          {/* Domain Category Filter Tabs */}
          {domainClusters.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2 border-b border-bordercolor no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedDomain('ALL')}
                className={`min-h-11 lg:min-h-0 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                  selectedDomain === 'ALL'
                    ? 'bg-cloud text-navy-800 border-primary shadow-sm'
                    : 'bg-surface text-textmuted border-bordercolor hover:text-textmain'
                }`}
              >
                All Domains ({capabilities.length})
              </button>
              {domainClusters.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedDomain(domain)}
                  className={`min-h-11 lg:min-h-0 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                    selectedDomain === domain
                      ? 'bg-cloud text-navy-800 border-primary shadow-sm'
                      : 'bg-surface text-textmuted border-bordercolor hover:text-textmain'
                  }`}
                >
                  {domain}
                </button>
              ))}
            </div>
          )}

          {/* Capabilities Cards Grid */}
          <div className="space-y-4">
            {filteredCapabilities.map((cap, idx) => {
              const capId = cap.finding_id || cap.id || `cap-${idx}`;
              const isExpanded = expandedId === capId;
              const confidence = cap.confidence || 'HIGH';
              const isHigh = confidence === 'HIGH';

              return (
                <div
                  key={capId}
                  className="card-premium overflow-hidden transition-all"
                >
                  {/* Card Header Row */}
                  <div
                    onClick={() => toggleExpand(capId)}
                    className="p-5 flex items-start justify-between gap-4 cursor-pointer hover:bg-surfaceraised/50 transition-colors"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-code-sm font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-primarylight text-primary border border-primary/20">
                          {cap.domain || 'Domain Feature'}
                        </span>
                        <span
                          className={`text-code-sm font-bold px-2.5 py-0.5 rounded-full border ${
                            isHigh
                              ? 'bg-success/10 text-success border-success/30'
                              : 'bg-warning/10 text-warning border-warning/30'
                          }`}
                        >
                          {confidence} Confidence
                        </span>
                        <span className="text-code-sm font-mono text-textdim">
                          {cap.evidence?.length || 0} AST Citations
                        </span>
                      </div>
                      <h2 className="text-base font-bold font-heading text-textmain truncate">
                        {cap.name || cap.category}
                      </h2>
                      <p className="text-xs text-textmuted line-clamp-2 leading-relaxed">
                        {cap.description || cap.reasoning_summary}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEvidence(cap);
                        }}
                        type="button"
                        className="btn-secondary text-xs px-3 py-1.5"
                        title="Open Slide-Over Evidence Panel"
                      >
                        <Sparkles size={13} className="text-primary" />
                        <span>Inspect Evidence</span>
                      </button>
                      <button
                        type="button"
                        aria-label={
                          isExpanded ? 'Collapse card' : 'Expand card'
                        }
                        className="p-2 rounded-xl text-textdim hover:text-textmain"
                      >
                        {isExpanded ? (
                          <ChevronUp size={18} />
                        ) : (
                          <ChevronDown size={18} />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Accordion Body */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-3 border-t border-bordercolor bg-surfaceraised/40 space-y-4 animate-fade-in">
                      {/* Reasoning Summary */}
                      <div>
                        <h3 className="text-xs font-bold font-heading text-textmain mb-1">
                          Deductive Rationale
                        </h3>
                        <p className="text-xs text-textmuted leading-relaxed">
                          {cap.description || cap.reasoning_summary}
                        </p>
                      </div>

                      {/* Evidence Citations Preview */}
                      {cap.evidence && cap.evidence.length > 0 && (
                        <div>
                          <h3 className="text-xs font-bold font-heading text-textmain mb-2">
                            Backing Source Citations
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {cap.evidence
                              .slice(0, 4)
                              .map((ev: any, evIdx: number) => (
                                <div
                                  key={evIdx}
                                  className="bg-surface border border-bordercolor rounded-xl p-2.5 text-xs flex items-center justify-between gap-2"
                                >
                                  <span
                                    className="font-mono text-code-sm text-textmain truncate"
                                    title={ev.reference}
                                  >
                                    {ev.reference}
                                  </span>
                                  <span className="text-code-sm text-secondary font-semibold shrink-0">
                                    {ev.source_type || 'AST'}
                                  </span>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      {/* Cross-Explorer Links */}
                      <div className="pt-2 flex items-center gap-3">
                        <Link
                          href="/dashboard/journeys"
                          className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                        >
                          <span>Explore Related Journeys</span>
                          <ArrowRight size={13} />
                        </Link>
                        <span className="text-textdim">•</span>
                        <Link
                          href="/dashboard/gaps"
                          className="text-xs font-semibold text-accent hover:underline flex items-center gap-1"
                        >
                          <span>Review Related Logic Gaps</span>
                          <ArrowRight size={13} />
                        </Link>
                      </div>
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
