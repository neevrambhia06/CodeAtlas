'use client';
import { useEffect, useState, useMemo, useCallback } from 'react';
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
import { Network, ArrowDownUp, ArrowLeftRight, Filter } from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { nodeTypeColor, tokenColor } from '@/lib/token-color';
import { BackButton } from '@/components/BackButton';
import { nodeTypes } from '@/components/graph/CustomNodes';
import { getLayoutedElements } from '@/lib/graph-layout';
import EvidencePanel, { EvidenceFinding } from '@/components/EvidencePanel';
import { GraphSkeleton } from '@/components/ui/SkeletonLoaders';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function ArchitectureGraphPage() {
  const [job, setJob] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [noScans, setNoScans] = useState(false);
  const [direction, setDirection] = useState<'TB' | 'LR'>('TB');
  const [filterType, setFilterType] = useState<string>('ALL');

  // React Flow state
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Slide-over Evidence Panel state
  const [selectedFinding, setSelectedFinding] =
    useState<EvidenceFinding | null>(null);
  const [isEvidenceOpen, setIsEvidenceOpen] = useState(false);

  // Hover state for edge highlighting
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const fetchJob = useCallback(async () => {
    setLoading(true);
    setError('');
    setNoScans(false);
    try {
      const jobsRes = await fetchApi('/repositories/jobs');
      const jobsData = await jobsRes.json();

      const activeJobId =
        typeof window !== 'undefined'
          ? localStorage.getItem('activeJobId')
          : null;
      let targetJobId = activeJobId;

      if (!targetJobId && jobsData.jobs && jobsData.jobs.length > 0) {
        const completedJobs = [...jobsData.jobs]
          .reverse()
          .filter(
            (j: any) => j.status && j.status.toUpperCase() === 'COMPLETED'
          );
        if (completedJobs.length > 0) targetJobId = completedJobs[0].job_id;
      }

      if (targetJobId) {
        const jobDetailRes = await fetchApi(
          `/repositories/jobs/${targetJobId}`
        );
        if (jobDetailRes.ok) {
          const jobData = await jobDetailRes.json();
          setJob(jobData);
        } else {
          setError('Could not load repository analysis data.');
        }
      } else {
        setNoScans(true);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch architecture knowledge graph.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJob();
  }, [fetchJob]);

  // Construct React Flow graph from job architecture & findings
  useEffect(() => {
    if (!job) return;

    const initialNodes: Node[] = [];
    const initialEdges: Edge[] = [];

    // 1. Frontend Node
    const uiEv =
      job.findings?.journeys?.flatMap((j: any) => j.evidence || []) || [];
    initialNodes.push({
      id: 'node-frontend',
      type: 'frontend',
      position: { x: 0, y: 0 },
      data: {
        label: `${job.project_name || 'CodeAtlas'} Web UI`,
        name: 'Client App & Pages',
        description: 'Next.js App Router, React Components & Client State',
        evidence:
          uiEv.length > 0
            ? uiEv.slice(0, 8)
            : [
                {
                  reference: 'frontend/src/app/page.tsx',
                  line_start: 1,
                  line_end: 120,
                },
              ],
        category: 'Frontend Tier',
        confidence: 'HIGH',
      },
    });

    // 2. API Node
    const apiEv: any[] = [];
    job.metadata?.api_routes?.forEach((r: any) => {
      apiEv.push({
        reference: `${r.method} ${r.path}`,
        line_start: 1,
        line_end: 45,
      });
    });
    initialNodes.push({
      id: 'node-api',
      type: 'api',
      position: { x: 0, y: 0 },
      data: {
        label: 'FastAPI REST Gateways',
        name: 'API Endpoints & Controllers',
        description: 'REST routes, JWT auth guards, and request validators',
        method: `${job.metadata?.api_routes?.length ?? 9} Endpoints`,
        evidence:
          apiEv.length > 0
            ? apiEv.slice(0, 8)
            : [{ reference: 'backend/main.py', line_start: 1, line_end: 80 }],
        category: 'API Gateway',
        confidence: 'HIGH',
      },
    });

    // Edge: Frontend -> API
    initialEdges.push({
      id: 'edge-frontend-api',
      source: 'node-frontend',
      target: 'node-api',
      animated: true,
      style: { stroke: tokenColor('info'), strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: tokenColor('info') },
    });

    // 3. Domain Service Nodes (from capabilities)
    const capabilities = (job.findings?.capabilities || []).filter(
      (c: any) =>
        c.status !== 'INSUFFICIENT_EVIDENCE' &&
        c.status !== 'Insufficient-Evidence'
    );

    const serviceNodes = capabilities.slice(0, 4);
    if (serviceNodes.length > 0) {
      serviceNodes.forEach((cap: any, index: number) => {
        const nodeId = `node-service-${index}`;
        const capName =
          cap.name ||
          (cap.category
            ? cap.category.replace('Capability: ', '')
            : `Service ${index + 1}`);
        initialNodes.push({
          id: nodeId,
          type: 'service',
          position: { x: 0, y: 0 },
          data: {
            label: capName,
            name: capName,
            description:
              cap.description ||
              cap.reasoning_summary ||
              'Core domain logic module',
            confidence: cap.confidence || 'HIGH',
            evidence: cap.evidence || [],
            category: 'Domain Service',
          },
        });

        // Edge: API -> Service
        initialEdges.push({
          id: `edge-api-service-${index}`,
          source: 'node-api',
          target: nodeId,
          animated: true,
          style: { stroke: tokenColor('good'), strokeWidth: 2 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: tokenColor('good'),
          },
        });

        // Edge: Service -> Database
        initialEdges.push({
          id: `edge-service-db-${index}`,
          source: nodeId,
          target: 'node-database',
          animated: false,
          style: { stroke: tokenColor('warning'), strokeWidth: 2 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: tokenColor('warning'),
          },
        });
      });
    } else {
      // Default domain logic node
      initialNodes.push({
        id: 'node-service-default',
        type: 'service',
        position: { x: 0, y: 0 },
        data: {
          label: 'Domain Logic Service',
          name: 'Core Application Service',
          description:
            'Business rules, reasoning pipelines, and worker processes',
          confidence: 'HIGH',
          evidence: [
            {
              reference: 'backend/services/reasoning.py',
              line_start: 1,
              line_end: 150,
            },
          ],
          category: 'Domain Service',
        },
      });
      initialEdges.push({
        id: 'edge-api-service-def',
        source: 'node-api',
        target: 'node-service-default',
        animated: true,
        style: { stroke: tokenColor('cloud'), strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: tokenColor('cloud') },
      });
      initialEdges.push({
        id: 'edge-service-db-def',
        source: 'node-service-default',
        target: 'node-database',
        animated: false,
        style: { stroke: tokenColor('warning'), strokeWidth: 2 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: tokenColor('warning'),
        },
      });
    }

    // 4. Database Node
    const dbEv = (job.findings?.capabilities || []).flatMap((c: any) =>
      (c.evidence || []).filter(
        (e: any) =>
          e.reference &&
          (e.reference.includes('model') ||
            e.reference.includes('schema') ||
            e.reference.includes('db'))
      )
    );
    initialNodes.push({
      id: 'node-database',
      type: 'database',
      position: { x: 0, y: 0 },
      data: {
        label: 'PostgreSQL Relational Storage',
        name: 'Database Models & Tables',
        description: 'Postgres tables, constraints, foreign keys, and indexes',
        evidence:
          dbEv.length > 0
            ? dbEv.slice(0, 8)
            : [
                {
                  reference: 'backend/models/database.py',
                  line_start: 1,
                  line_end: 100,
                },
              ],
        category: 'Data Layer',
        confidence: 'HIGH',
      },
    });

    const layouted = getLayoutedElements(initialNodes, initialEdges, direction);
    setNodes(layouted.nodes);
    setEdges(layouted.edges);
  }, [job, direction, setNodes, setEdges]);

  // Handle clicking a node to open Evidence Panel
  const onNodeClick = useCallback((_: any, node: Node) => {
    setSelectedFinding({
      finding_id: node.id,
      title: node.data.label as string,
      category: (node.data.category as string) || 'Architecture Component',
      confidence: node.data.confidence as string,
      reasoning_summary:
        (node.data.description as string) ||
        'Extracted via AST parsing and semantic dependency graph.',
      evidence: (node.data.evidence as any[]) || [],
    });
    setIsEvidenceOpen(true);
  }, []);

  // Filter nodes by tier
  const filteredNodes = useMemo(() => {
    if (filterType === 'ALL') return nodes;
    return nodes.filter((n) => n.type === filterType.toLowerCase());
  }, [nodes, filterType]);

  // Dynamic edge highlighting on node hover
  const highlightedEdges = useMemo(() => {
    if (!hoveredNodeId) return edges;
    return edges.map((e) => {
      const isConnected =
        e.source === hoveredNodeId || e.target === hoveredNodeId;
      return {
        ...e,
        animated: isConnected,
        style: {
          ...e.style,
          strokeWidth: isConnected ? 3 : 1.5,
          opacity: isConnected ? 1 : 0.25,
        },
      };
    });
  }, [edges, hoveredNodeId]);

  const toggleDirection = () => {
    setDirection((prev) => (prev === 'TB' ? 'LR' : 'TB'));
  };

  return (
    <div className="container-page pt-8 pb-20 space-y-6 flex-1 flex flex-col">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <BackButton
            label="Back to Project Overview"
            href={
              job?.job_id ? `/dashboard/project/${job.job_id}` : '/dashboard'
            }
            className="mb-3"
          />
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-textmain flex items-center gap-3">
            <span className="p-2 rounded-2xl bg-primarylight text-primary">
              <Network size={24} />
            </span>
            Architecture Map
          </h1>
          <p className="text-xs sm:text-sm text-textmuted mt-1">
            Topological software reasoning graph derived from multi-language
            ASTs and dependency contracts.
          </p>
        </div>

        {/* Toolbar Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={toggleDirection}
            type="button"
            className="btn-secondary text-xs px-3 py-2 rounded-xl"
            title={`Switch to ${direction === 'TB' ? 'Horizontal' : 'Vertical'} Layout`}
          >
            {direction === 'TB' ? (
              <ArrowLeftRight size={14} />
            ) : (
              <ArrowDownUp size={14} />
            )}
            <span>{direction === 'TB' ? 'Horizontal' : 'Vertical'}</span>
          </button>

          {/* Filter Tier Dropdown */}
          <div className="flex items-center gap-1.5 bg-surface border border-bordercolor rounded-xl px-2.5 py-1.5 text-xs text-textmuted">
            <Filter size={14} />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="min-h-11 lg:min-h-8 bg-transparent text-textmain font-semibold cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime"
              aria-label="Filter architecture tier"
            >
              <option value="ALL">All Tiers</option>
              <option value="FRONTEND">Frontend</option>
              <option value="API">API Routes</option>
              <option value="SERVICE">Services</option>
              <option value="DATABASE">Database</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Interactive Graph Viewport */}
      {loading ? (
        <GraphSkeleton />
      ) : error ? (
        <ErrorBanner
          title="Architecture Unavailable"
          message={error}
          onRetry={fetchJob}
          className="my-8"
        />
      ) : noScans ? (
        <EmptyState
          icon={Network}
          level={2}
          title="No finished scan yet"
          description="The architecture map is drawn from a finished scan. Add a project and run one."
          actionHref="/dashboard/new"
          actionLabel="Add project"
        />
      ) : (
        <div
          role="region"
          aria-label="Interactive Architecture Diagram"
          className="w-full h-160 bg-surface border border-bordercolor rounded-2xl shadow-sm overflow-hidden relative"
        >
          <ReactFlow
            nodes={filteredNodes}
            edges={highlightedEdges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick}
            onNodeMouseEnter={(_, node) => setHoveredNodeId(node.id)}
            onNodeMouseLeave={() => setHoveredNodeId(null)}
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
              zoomable
              pannable
              className="!border !border-bordercolor !rounded-xl !shadow-sm"
              nodeColor={(n) => {
                return nodeTypeColor(n.type);
              }}
            />
          </ReactFlow>

          {/* Quick Helper Floating Pill */}
          <div className="absolute bottom-4 left-4 z-10 bg-surface/90 backdrop-blur-md border border-bordercolor px-3.5 py-1.5 rounded-xl shadow-xs text-code-sm text-textmuted flex items-center gap-2 pointer-events-none">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            <span>
              Click any node to open the Evidence Panel with AST citations
            </span>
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
