import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';
import type { Capability, Flaw } from '@/lib/report';
import { RailPanel } from './RailPanel';

const MAX_NODES = 6;
const norm = (s: string) => s.trim().toLowerCase();

/** A capability has findings when a finding names it, or points at one of its files. */
function flawedCapabilities(capabilities: Capability[], flaws: Flaw[]) {
  const out = new Set<string>();
  for (const c of capabilities) {
    const files = new Set(c.files);
    if (
      flaws.some(
        (f) =>
          f.components.some((x) => norm(x) === norm(c.name)) ||
          (f.file && files.has(f.file)) ||
          f.evidence.some((e) => e.file && files.has(e.file))
      )
    )
      out.add(c.id);
  }
  return out;
}

/** Pairs of shown capabilities that one finding spans (it names both). */
function sharedFindingLinks(shown: Capability[], flaws: Flaw[]) {
  const links = new Set<string>();
  for (const f of flaws) {
    const hit = shown.filter((c) =>
      f.components.some((x) => norm(x) === norm(c.name))
    );
    for (let i = 0; i < hit.length; i++)
      for (let j = i + 1; j < hit.length; j++)
        links.add(`${hit[i].id}|${hit[j].id}`);
  }
  return [...links].map((k) => k.split('|') as [string, string]);
}

/**
 * Architecture at a glance: the app's capabilities around its core, ringed
 * red where findings land; a dashed red link means one finding spans both.
 * Links to the full graph. Hidden when the scan found no capabilities.
 */
export function ArchitectureMini({
  name,
  capabilities,
  flaws,
}: {
  name: string;
  capabilities: Capability[];
  flaws: Flaw[];
}) {
  if (capabilities.length === 0) return null;

  const flawed = flawedCapabilities(capabilities, flaws);
  // Flawed first, so the ones that matter are always on the map.
  const shown = [...capabilities]
    .sort((a, b) => Number(flawed.has(b.id)) - Number(flawed.has(a.id)))
    .slice(0, MAX_NODES);
  const hidden = capabilities.length - shown.length;

  // Around an ellipse in a 200 × 100 box, starting at the top, clear of the core's label.
  const pos = new Map(
    shown.map((c, i) => {
      const a = -Math.PI / 2 + (i / shown.length) * Math.PI * 2;
      return [c.id, { x: 100 + 64 * Math.cos(a), y: 50 + 40 * Math.sin(a) }];
    })
  );
  const links = sharedFindingLinks(shown, flaws);
  const flawedCount = capabilities.filter((c) => flawed.has(c.id)).length;

  return (
    <RailPanel
      title="Architecture"
      action={
        <Link
          href="/dashboard/graph"
          className={cn(
            'inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 font-mono text-body-sm text-cloud-muted',
            'transition-colors duration-100 ease-out ui-hover:text-cloud rail:min-h-8',
            focusRing
          )}
        >
          Open graph
          <ArrowRight size={14} aria-hidden />
        </Link>
      }
    >
      <div className="relative h-60 bg-navy-900">
        <div aria-hidden className="absolute inset-0 dot-grid opacity-60" />
        <svg
          aria-hidden
          viewBox="0 0 200 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          {shown.map((c) => {
            const p = pos.get(c.id)!;
            return (
              <line
                key={c.id}
                x1={100}
                y1={50}
                x2={p.x}
                y2={p.y}
                vectorEffect="non-scaling-stroke"
                strokeWidth="1.5"
                strokeDasharray={c.status === 'INFERRED' ? '4 4' : undefined}
                className="stroke-cloud-muted/35"
              />
            );
          })}
          {links.map(([a, b]) => {
            const p = pos.get(a)!;
            const q = pos.get(b)!;
            return (
              <line
                key={`${a}-${b}`}
                x1={p.x}
                y1={p.y}
                x2={q.x}
                y2={q.y}
                vectorEffect="non-scaling-stroke"
                strokeWidth="1.5"
                strokeDasharray="4 4"
                className="stroke-critical/70"
              />
            );
          })}
        </svg>
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 max-w-[40%] -translate-1/2 truncate rounded-full border border-lime/50 bg-navy-700 px-3 py-1 font-mono text-code-sm text-cloud"
        >
          {name.split('/').pop()}
        </span>
        <ul aria-label="Capabilities, with findings marked">
          {shown.map((c) => {
            const p = pos.get(c.id)!;
            const bad = flawed.has(c.id);
            return (
              <li
                key={c.id}
                className={cn(
                  'absolute max-w-[46%] -translate-1/2 truncate rounded-full border bg-navy-700 px-2.5 py-1 font-mono text-code-sm text-cloud',
                  bad
                    ? 'border-critical ring-3 ring-critical/20'
                    : 'border-navy-500'
                )}
                style={{ left: `${p.x / 2}%`, top: `${p.y}%` }}
              >
                {c.name}
                {bad && <span className="sr-only"> (has findings)</span>}
              </li>
            );
          })}
        </ul>
      </div>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-navy-500 px-4 py-3 font-mono text-body-sm text-cloud-muted">
        <span className="inline-flex items-center gap-2">
          <span
            aria-hidden
            className="size-3 rounded-full border border-critical ring-2 ring-critical/20"
          />
          {flawedCount} of {capabilities.length} with findings
        </span>
        {links.length > 0 && (
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden
              className="w-4 border-t-2 border-dashed border-critical/70"
            />
            one finding spans both
          </span>
        )}
        {hidden > 0 && <span>{hidden} more on the graph</span>}
      </p>
    </RailPanel>
  );
}
