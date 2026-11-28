'use client';
import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Layout, Server, Cpu, Database, ExternalLink } from 'lucide-react';

export const FrontendNode = memo(({ data, selected }: any) => {
  return (
    <div
      className={`min-w-[220px] max-w-[280px] bg-surface rounded-2xl border-2 shadow-sm transition-all p-3.5 ${
        selected
          ? 'border-primary ring-4 ring-primary/20 shadow-md scale-102'
          : 'border-blue-500/40 hover:border-blue-500 hover:shadow-md'
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-primary" />
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-6 h-6 rounded-lg bg-blue-500/10 text-primary flex items-center justify-center shrink-0">
          <Layout size={14} />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Frontend / UI</span>
      </div>
      <div className="text-sm font-bold font-heading text-textmain truncate">{data.label || data.name}</div>
      {data.description && (
        <p className="text-[11px] text-textmuted line-clamp-2 mt-1 leading-snug">{data.description}</p>
      )}
      <div className="mt-2.5 pt-2 border-t border-bordercolor flex items-center justify-between text-[10px] text-textdim font-mono">
        <span>{data.evidenceCount || (data.evidence?.length ?? 1)} citations</span>
        <span className="text-primary font-semibold flex items-center gap-0.5">
          Inspect <ExternalLink size={10} />
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-primary" />
    </div>
  );
});
FrontendNode.displayName = 'FrontendNode';

export const ApiNode = memo(({ data, selected }: any) => {
  return (
    <div
      className={`min-w-[220px] max-w-[280px] bg-surface rounded-2xl border-2 shadow-sm transition-all p-3.5 ${
        selected
          ? 'border-secondary ring-4 ring-secondary/20 shadow-md scale-102'
          : 'border-teal-500/40 hover:border-teal-500 hover:shadow-md'
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-secondary" />
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-6 h-6 rounded-lg bg-teal-500/10 text-secondary flex items-center justify-center shrink-0">
          <Server size={14} />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-secondary">API & Routing</span>
      </div>
      <div className="text-sm font-bold font-heading text-textmain truncate">{data.label || data.name}</div>
      {data.description && (
        <p className="text-[11px] text-textmuted line-clamp-2 mt-1 leading-snug">{data.description}</p>
      )}
      <div className="mt-2.5 pt-2 border-t border-bordercolor flex items-center justify-between text-[10px] text-textdim font-mono">
        <span>{data.method || 'REST API'}</span>
        <span className="text-secondary font-semibold flex items-center gap-0.5">
          Inspect <ExternalLink size={10} />
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-secondary" />
    </div>
  );
});
ApiNode.displayName = 'ApiNode';

export const ServiceNode = memo(({ data, selected }: any) => {
  return (
    <div
      className={`min-w-[220px] max-w-[280px] bg-surface rounded-2xl border-2 shadow-sm transition-all p-3.5 ${
        selected
          ? 'border-indigo-500 ring-4 ring-indigo-500/20 shadow-md scale-102'
          : 'border-indigo-500/40 hover:border-indigo-500 hover:shadow-md'
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-indigo-500" />
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-6 h-6 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
          <Cpu size={14} />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">Service / Logic</span>
      </div>
      <div className="text-sm font-bold font-heading text-textmain truncate">{data.label || data.name}</div>
      {data.description && (
        <p className="text-[11px] text-textmuted line-clamp-2 mt-1 leading-snug">{data.description}</p>
      )}
      <div className="mt-2.5 pt-2 border-t border-bordercolor flex items-center justify-between text-[10px] text-textdim font-mono">
        <span>{data.confidence || 'HIGH'}</span>
        <span className="text-indigo-500 font-semibold flex items-center gap-0.5">
          Inspect <ExternalLink size={10} />
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-indigo-500" />
    </div>
  );
});
ServiceNode.displayName = 'ServiceNode';

export const DatabaseNode = memo(({ data, selected }: any) => {
  return (
    <div
      className={`min-w-[220px] max-w-[280px] bg-surface rounded-2xl border-2 shadow-sm transition-all p-3.5 ${
        selected
          ? 'border-accent ring-4 ring-accent/20 shadow-md scale-102'
          : 'border-amber-500/40 hover:border-amber-500 hover:shadow-md'
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-accent" />
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-6 h-6 rounded-lg bg-amber-500/10 text-accent flex items-center justify-center shrink-0">
          <Database size={14} />
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-accent">Data & Storage</span>
      </div>
      <div className="text-sm font-bold font-heading text-textmain truncate">{data.label || data.name}</div>
      {data.description && (
        <p className="text-[11px] text-textmuted line-clamp-2 mt-1 leading-snug">{data.description}</p>
      )}
      <div className="mt-2.5 pt-2 border-t border-bordercolor flex items-center justify-between text-[10px] text-textdim font-mono">
        <span>Postgres / Schema</span>
        <span className="text-accent font-semibold flex items-center gap-0.5">
          Inspect <ExternalLink size={10} />
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-accent" />
    </div>
  );
});
DatabaseNode.displayName = 'DatabaseNode';

export const nodeTypes = {
  frontend: FrontendNode,
  api: ApiNode,
  service: ServiceNode,
  database: DatabaseNode,
};
