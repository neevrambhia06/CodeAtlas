'use client';
import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Layout, Server, Cpu, Database, ExternalLink } from 'lucide-react';

export const FrontendNode = memo(({ data, selected }: any) => {
  return (
    <div
      className={`min-w-55 max-w-70 bg-surface rounded-2xl border-2 shadow-sm transition-all p-3.5 ${
        selected
          ? 'border-primary ring-4 ring-primary/20 scale-102'
          : 'border-info/40 hover:border-info '
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-info" />
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-6 h-6 rounded-lg bg-info/10 text-info flex items-center justify-center shrink-0">
          <Layout size={14} />
        </div>
        <span className="font-lcd text-label-sm text-info">Frontend / UI</span>
      </div>
      <div className="text-sm font-bold font-heading text-textmain truncate">
        {data.label || data.name}
      </div>
      {data.description && (
        <p className="text-code-sm text-textmuted line-clamp-2 mt-1 leading-snug">
          {data.description}
        </p>
      )}
      <div className="mt-2.5 pt-2 border-t border-bordercolor flex items-center justify-between text-code-sm text-textdim font-mono">
        <span>
          {data.evidenceCount || (data.evidence?.length ?? 1)} citations
        </span>
        <span className="text-info font-semibold flex items-center gap-0.5">
          Inspect <ExternalLink size={10} />
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-info" />
    </div>
  );
});
FrontendNode.displayName = 'FrontendNode';

export const ApiNode = memo(({ data, selected }: any) => {
  return (
    <div
      className={`min-w-55 max-w-70 bg-surface rounded-2xl border-2 shadow-sm transition-all p-3.5 ${
        selected
          ? 'border-secondary ring-4 ring-secondary/20 scale-102'
          : 'border-good/40 hover:border-good '
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-good" />
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-6 h-6 rounded-lg bg-good/10 text-good flex items-center justify-center shrink-0">
          <Server size={14} />
        </div>
        <span className="font-lcd text-label-sm text-good">API & Routing</span>
      </div>
      <div className="text-sm font-bold font-heading text-textmain truncate">
        {data.label || data.name}
      </div>
      {data.description && (
        <p className="text-code-sm text-textmuted line-clamp-2 mt-1 leading-snug">
          {data.description}
        </p>
      )}
      <div className="mt-2.5 pt-2 border-t border-bordercolor flex items-center justify-between text-code-sm text-textdim font-mono">
        <span>{data.method || 'REST API'}</span>
        <span className="text-good font-semibold flex items-center gap-0.5">
          Inspect <ExternalLink size={10} />
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-good" />
    </div>
  );
});
ApiNode.displayName = 'ApiNode';

export const ServiceNode = memo(({ data, selected }: any) => {
  return (
    <div
      className={`min-w-55 max-w-70 bg-surface rounded-2xl border-2 shadow-sm transition-all p-3.5 ${
        selected
          ? 'border-cloud ring-4 ring-cloud/20 scale-102'
          : 'border-cloud/40 hover:border-cloud '
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-cloud" />
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-6 h-6 rounded-lg bg-cloud/10 text-cloud flex items-center justify-center shrink-0">
          <Cpu size={14} />
        </div>
        <span className="font-lcd text-label-sm text-cloud">
          Service / Logic
        </span>
      </div>
      <div className="text-sm font-bold font-heading text-textmain truncate">
        {data.label || data.name}
      </div>
      {data.description && (
        <p className="text-code-sm text-textmuted line-clamp-2 mt-1 leading-snug">
          {data.description}
        </p>
      )}
      <div className="mt-2.5 pt-2 border-t border-bordercolor flex items-center justify-between text-code-sm text-textdim font-mono">
        <span>{data.confidence || 'HIGH'}</span>
        <span className="text-cloud font-semibold flex items-center gap-0.5">
          Inspect <ExternalLink size={10} />
        </span>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-cloud" />
    </div>
  );
});
ServiceNode.displayName = 'ServiceNode';

export const DatabaseNode = memo(({ data, selected }: any) => {
  return (
    <div
      className={`min-w-55 max-w-70 bg-surface rounded-2xl border-2 shadow-sm transition-all p-3.5 ${
        selected
          ? 'border-accent ring-4 ring-accent/20 scale-102'
          : 'border-warning/40 hover:border-warning '
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-warning" />
      <div className="flex items-center gap-2 mb-1.5">
        <div className="w-6 h-6 rounded-lg bg-warning/10 text-warning flex items-center justify-center shrink-0">
          <Database size={14} />
        </div>
        <span className="font-lcd text-label-sm text-warning">
          Data & Storage
        </span>
      </div>
      <div className="text-sm font-bold font-heading text-textmain truncate">
        {data.label || data.name}
      </div>
      {data.description && (
        <p className="text-code-sm text-textmuted line-clamp-2 mt-1 leading-snug">
          {data.description}
        </p>
      )}
      <div className="mt-2.5 pt-2 border-t border-bordercolor flex items-center justify-between text-code-sm text-textdim font-mono">
        <span>Postgres / Schema</span>
        <span className="text-warning font-semibold flex items-center gap-0.5">
          Inspect <ExternalLink size={10} />
        </span>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-warning"
      />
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
