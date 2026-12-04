'use client';
import { useEffect, useState, useCallback } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  Node,
  Edge,
  MarkerType,
} from '@xyflow/react';
import {
  Route,
  Activity,
  Code,
  Server,
  Database,
  Component,
  FileCode,
  Sparkles,
  ChevronRight,
  List,
  GitBranch,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { nodeTypeColor, tokenColor } from '@/lib/token-color';
import { BackButton } from '@/components/BackButton';
import { nodeTypes } from '@/components/graph/CustomNodes';
import { getLayoutedElements } from '@/lib/graph-layout';
import EvidencePanel, { EvidenceFinding } from '@/components/EvidencePanel';
import { CardSkeleton } from '@/components/ui/SkeletonLoaders';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function JourneyExplorer() {
  const [journeys, setJourneys] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [selectedJourneyIndex, setSelectedJourneyIndex] = useState(0);
  const [viewMode, setViewMode] = useState<'flow' | 'list'>('flow');

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Slide-over Evidence Panel state
  const [selectedFinding, setSelectedFinding] =
    useState<EvidenceFinding | null>(null);
  const [isEvidenceOpen, setIsEvidenceOpen] = useState(false);

  const fetchJourneys = useCallback(async () => {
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

      const res = await fetchApi(`/journeys/${latestJob.job_id}`);
      if (res.ok) {
        const data = await res.json();
        setJourneys(data.journeys || []);
      } else {
        setError(
          'Failed to fetch user journeys from the software reasoning engine.'
        );
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred loading journeys.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJourneys();
  }, [fetchJourneys]);

  const activeJourney = journeys[selectedJourneyIndex] || null;

  // Transform active journey steps into React Flow nodes & edges
  useEffect(() => {
    if (
      !activeJourney ||
      !activeJourney.steps ||
      activeJourney.steps.length === 0
    ) {
      setNodes([]);
      setEdges([]);
      return;
    }

    const flowNodes: Node[] = [];
    const flowEdges: Edge[] = [];

    activeJourney.steps.forEach((step: any, idx: number) => {
      const nodeId = `step-${idx}`;
      let nodeType = 'service';
      const stepType = (step.step_type || step.type || '').toUpperCase();

      if (stepType === 'UI' || stepType === 'ENTRY') nodeType = 'frontend';
      else if (stepType === 'API' || stepType === 'ROUTE') nodeType = 'api';
      else if (stepType === 'DATABASE' || stepType === 'DB')
        nodeType = 'database';

      flowNodes.push({
        id: nodeId,
        type: nodeType,
        position: { x: 0, y: 0 },
        data: {
          label: step.name || step.action || `Step ${idx + 1}: ${stepType}`,
          name: step.name || step.action || `Step ${idx + 1}`,
          description:
            step.description ||
            step.snippet_or_description ||
            `Step ${idx + 1} of journey`,
          confidence: step.confidence || 'HIGH',
          evidence:
            step.evidence ||
            (step.reference
              ? [
                  {
                    reference: step.reference,
                    snippet_or_description: step.snippet_or_description,
                  },
                ]
              : []),
          category: `Step ${idx + 1} (${stepType || 'EXECUTION'})`,
        },
      });

      if (idx > 0) {
        flowEdges.push({
          id: `edge-${idx - 1}-${idx}`,
          source: `step-${idx - 1}`,
          target: nodeId,
          animated: true,
          style: { stroke: tokenColor('info'), strokeWidth: 2 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: tokenColor('info'),
          },
        });
      }
    });

    const layouted = getLayoutedElements(flowNodes, flowEdges, 'LR');
    setNodes(layouted.nodes);
    setEdges(layouted.edges);
  }, [activeJourney, setNodes, setEdges]);

  // Handle clicking a node to inspect evidence
  const onNodeClick = useCallback((_: any, node: Node) => {
    setSelectedFinding({
      finding_id: node.id,
      title: node.data.label as string,
      category: (node.data.category as string) || 'Journey Step',
      confidence: node.data.confidence as string,
      reasoning_summary:
        (node.data.description as string) || 'End-to-end traced workflow step.',
      evidence: (node.data.evidence as any[]) || [],
    });
    setIsEvidenceOpen(true);
  }, []);

  const getStepIcon = (type: string) => {
    switch (type) {
      case 'ENTRY':
      case 'ACTION':
        return <Activity size={14} className="text-secondary" />;
      case 'UI':
        return <Component size={14} className="text-primary" />;
      case 'FUNCTION':
      case 'SERVICE':
        return <Code size={14} className="text-cloud" />;
      case 'API':
        return <Server size={14} className="text-good" />;
      case 'DATABASE':
        return <Database size={14} className="text-accent" />;
      default:
        return <FileCode size={14} className="text-textmuted" />;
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
            <span className="p-2 rounded-2xl bg-secondarylight text-secondary">
              <Route size={24} />
            </span>
            User Journey Explorer
          </h1>
          <p className="text-xs sm:text-sm text-textmuted mt-1">
            End-to-end execution flows reconstructed across controllers,
            services, APIs, and database mutations.
          </p>
        </div>

        {/* View Mode Switcher */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setViewMode('flow')}
            type="button"
            className={`min-h-11 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
              viewMode === 'flow'
                ? 'bg-cloud text-navy-800 border-primary shadow-sm'
                : 'bg-surface text-textmuted border-bordercolor hover:text-textmain'
            }`}
          >
            <GitBranch size={14} />
            <span>Flow Diagram</span>
          </button>
          <button
            onClick={() => setViewMode('list')}
            type="button"
            className={`min-h-11 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
              viewMode === 'list'
                ? 'bg-cloud text-navy-800 border-primary shadow-sm'
                : 'bg-surface text-textmuted border-bordercolor hover:text-textmain'
            }`}
          >
            <List size={14} />
            <span>Step List</span>
          </button>
        </div>
      </div>

      {loading ? (
        <CardSkeleton count={3} />
      ) : error ? (
        <ErrorBanner
          title="Could not load journeys"
          message={error}
          onRetry={fetchJourneys}
        />
      ) : journeys.length === 0 ? (
        <EmptyState
          icon={Route}
          level={2}
          title="No user journeys yet"
          description="Journeys come from a finished scan. If a scan finished and none appear here, its AI review step may not have run; re-scan from the report."
          actionHref="/dashboard"
          actionLabel="Back to projects"
        />
      ) : (
        <div className="space-y-6">
          {/* Journey Selector Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 border-b border-bordercolor no-scrollbar">
            {journeys.map((j, idx) => {
              const isSelected = idx === selectedJourneyIndex;
              return (
                <button
                  key={j.journey_id || idx}
                  onClick={() => setSelectedJourneyIndex(idx)}
                  type="button"
                  className={`min-h-11 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border ${
                    isSelected
                      ? 'bg-cloud text-navy-800 border-primary shadow-sm'
                      : 'bg-surface text-textmuted border-bordercolor hover:border-borderstrong hover:text-textmain'
                  }`}
                >
                  <span>{j.title || j.name || `Journey ${idx + 1}`}</span>
                  <span className="ml-2 px-1.5 py-0.5 rounded-full text-code-sm bg-navy-800/10">
                    {j.steps?.length || 0} steps
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Journey Description Banner */}
          {activeJourney && (
            <div className="bg-surface border border-bordercolor rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold font-heading text-textmain">
                  {activeJourney.title ||
                    activeJourney.name ||
                    'Traced User Workflow'}
                </h2>
                <p className="text-xs text-textmuted mt-1 leading-relaxed">
                  {activeJourney.description ||
                    activeJourney.reasoning_summary ||
                    'Sequential trace from entry to data persistence.'}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedFinding({
                    finding_id: activeJourney.journey_id || 'journey-active',
                    title: activeJourney.title || activeJourney.name,
                    category: 'End-to-End Journey',
                    confidence: activeJourney.confidence || 'HIGH',
                    reasoning_summary:
                      activeJourney.description ||
                      activeJourney.reasoning_summary,
                    evidence:
                      activeJourney.evidence ||
                      activeJourney.steps?.flatMap(
                        (s: any) => s.evidence || []
                      ) ||
                      [],
                  });
                  setIsEvidenceOpen(true);
                }}
                type="button"
                className="btn-secondary text-xs px-3.5 py-2 shrink-0 self-start md:self-auto"
              >
                <Sparkles size={14} className="text-primary" />
                <span>Inspect Journey Evidence</span>
              </button>
            </div>
          )}

          {/* Mode 1: React Flow Visual Pipeline */}
          {viewMode === 'flow' ? (
            <div
              role="region"
              aria-label="Interactive Journey Pipeline"
              className="w-full h-135 bg-surface border border-bordercolor rounded-2xl shadow-sm overflow-hidden relative"
            >
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={onNodeClick}
                nodeTypes={nodeTypes}
                fitView
                minZoom={0.3}
                maxZoom={1.5}
                proOptions={{ hideAttribution: true }}
              >
                <Background
                  variant={BackgroundVariant.Dots}
                  gap={16}
                  size={1}
                  color="var(--color-cloud-muted)"
                  className="opacity-30"
                />
                <Controls className="!bg-surface !border !border-bordercolor !rounded-xl !shadow-sm !overflow-hidden" />
                <MiniMap
                  nodeStrokeWidth={3}
                  className="!border !border-bordercolor !rounded-xl !shadow-sm"
                  nodeColor={(n) => {
                    return nodeTypeColor(n.type);
                  }}
                />
              </ReactFlow>

              <div className="absolute bottom-4 left-4 z-10 bg-surface/90 backdrop-blur-md border border-bordercolor px-3.5 py-1.5 rounded-xl shadow-xs text-code-sm text-textmuted flex items-center gap-2 pointer-events-none">
                <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
                <span>
                  Click any step node to inspect backing AST code citations
                </span>
              </div>
            </div>
          ) : (
            /* Mode 2: Step List Accordion */
            <div className="space-y-3">
              {activeJourney?.steps?.map((step: any, idx: number) => {
                const stepType = (
                  step.step_type ||
                  step.type ||
                  'STEP'
                ).toUpperCase();
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      setSelectedFinding({
                        finding_id: `step-${idx}`,
                        title: step.name || `Step ${idx + 1}: ${stepType}`,
                        category: `Step ${idx + 1} (${stepType})`,
                        confidence: step.confidence || 'HIGH',
                        reasoning_summary:
                          step.description || step.snippet_or_description,
                        evidence:
                          step.evidence ||
                          (step.reference
                            ? [
                                {
                                  reference: step.reference,
                                  snippet_or_description:
                                    step.snippet_or_description,
                                },
                              ]
                            : []),
                      });
                      setIsEvidenceOpen(true);
                    }}
                    className="card-premium p-4 flex items-center justify-between gap-4 cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-surfaceraised flex items-center justify-center shrink-0 border border-bordercolor group-hover:border-primary">
                        {getStepIcon(stepType)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-code-sm font-bold uppercase tracking-wider text-primary">
                            Step {idx + 1}: {stepType}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold font-heading text-textmain truncate group-hover:text-primary transition-colors">
                          {step.name || step.action || `Step ${idx + 1}`}
                        </h4>
                        {step.description && (
                          <p className="text-xs text-textmuted line-clamp-1 mt-0.5">
                            {step.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <ChevronRight
                      size={16}
                      className="text-textdim group-hover:text-primary transition-colors shrink-0"
                    />
                  </div>
                );
              })}
            </div>
          )}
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
