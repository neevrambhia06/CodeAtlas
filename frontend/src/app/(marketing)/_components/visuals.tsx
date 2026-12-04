import type { CSSProperties } from 'react';
import { Check, ChevronRight, SearchX } from 'lucide-react';
import { CapabilityTag } from '@/components/ui/CapabilityTag';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { FindingRow } from '@/components/ui/FindingRow';
import { cn } from '@/lib/cn';
import { demoReport } from '@/lib/demo-report';

/*
 * The live mini visuals from the landing page's feature bento, shared with
 * /features (where they show larger). Sample data from the demo report.
 * Motion is transform/opacity only and stops under reduced motion.
 */

/* ---------- Capabilities: a mini map of the app ---------- */

// Positions in a 200 × 100 box; chips are placed by percent of the same box.
const HUB = { x: 100, y: 50 };
// Three rows so no two chips collide, even in a phone-width box: two on top,
// one each side of the core, Admin alone at the bottom.
const mapNodes = [
  { name: 'Login', x: 46, y: 15 },
  { name: 'Payments', x: 154, y: 15 },
  { name: 'Bookings', x: 160, y: 50 },
  { name: 'Chat', x: 40, y: 50 },
  { name: 'Admin', x: 100, y: 87 },
];

function route(x: number, y: number) {
  const dx = x - HUB.x;
  const dy = y - HUB.y;
  return {
    len: Math.hypot(dx, dy),
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}

/**
 * Capabilities as a mini map: the core, five capabilities, requests travelling
 * out. `aspect` sets its shape (the landing bento's by default).
 */
export function MiniMap({
  aspect = 'aspect-[4/3] sm:aspect-[2/1] lg:aspect-[3/1]',
}: {
  aspect?: string;
}) {
  const byName = new Map(demoReport.capabilities.map((c) => [c.name, c]));
  return (
    <div
      className={cn(
        'relative w-full overflow-hidden rounded-input border border-navy-500 bg-navy-900',
        aspect
      )}
    >
      <div aria-hidden className="absolute inset-0 dot-grid opacity-60" />
      <svg
        aria-hidden
        viewBox="0 0 200 100"
        preserveAspectRatio="none"
        className="absolute inset-0 size-full"
      >
        {mapNodes.map((node) => {
          const inferred = byName.get(node.name)?.status === 'INFERRED';
          return (
            <line
              key={node.name}
              x1={HUB.x}
              y1={HUB.y}
              x2={node.x}
              y2={node.y}
              vectorEffect="non-scaling-stroke"
              strokeWidth="1.5"
              strokeDasharray={inferred ? '4 4' : undefined}
              className={inferred ? 'stroke-navy-500' : 'stroke-cloud-muted/40'}
            />
          );
        })}
        {/* Requests travelling out from the core along three routes. */}
        {mapNodes.slice(0, 3).map((node, i) => {
          const r = route(node.x, node.y);
          return (
            <g
              key={node.name}
              transform={`translate(${HUB.x} ${HUB.y}) rotate(${r.angle})`}
            >
              <circle
                r="2.2"
                className="fill-lime opacity-0 motion-safe:animate-travel-route motion-reduce:hidden"
                style={
                  {
                    '--len': `${r.len}px`,
                    animationDelay: `${i * 1.05}s`,
                  } as CSSProperties
                }
              />
            </g>
          );
        })}
      </svg>
      <span
        aria-hidden
        className="absolute top-1/2 left-1/2 flex size-9 -translate-1/2 items-center justify-center rounded-full border border-lime/60 bg-navy-800"
      >
        <span className="size-2.5 rounded-full bg-lime" />
      </span>
      <ul aria-label="Capabilities found in the sample app">
        {mapNodes.map((node) => {
          const capability = byName.get(node.name);
          if (!capability) return null;
          return (
            <li
              key={node.name}
              className="absolute -translate-1/2"
              style={{ left: `${node.x / 2}%`, top: `${node.y}%` }}
            >
              <CapabilityTag
                name={capability.name}
                status={capability.status}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- Missing logic: where it looked, and what it didn't find ---------- */

const searched = ['src/bookings/cancel.ts', 'src/payments/'];

export function SearchedAreas() {
  return (
    <ul
      aria-label="Where the scan looked for a refund"
      className="flex flex-col gap-2 font-mono text-body-sm"
    >
      {searched.map((path) => (
        <li
          key={path}
          className="flex items-center justify-between gap-3 rounded-input border border-navy-500 bg-navy-900 px-3 py-2"
        >
          <code className="min-w-0 truncate text-cloud">{path}</code>
          <span className="flex shrink-0 items-center gap-1.5 text-good">
            <Check size={14} aria-hidden />
            Searched
          </span>
        </li>
      ))}
      <li className="flex items-center justify-between gap-3 rounded-input border border-dashed border-warning/70 px-3 py-2">
        <span className="flex min-w-0 items-center gap-2 text-cloud">
          <span aria-hidden className="relative flex size-2.5 shrink-0">
            <span className="absolute inset-0 rounded-full bg-warning motion-safe:animate-ping-soft" />
            <span className="relative size-2.5 rounded-full bg-warning" />
          </span>
          <span className="truncate">Refund call</span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-warning">
          <SearchX size={14} aria-hidden />
          Not found
        </span>
      </li>
    </ul>
  );
}

/* ---------- User journeys: a walk that stalls at the missing step ---------- */

const journey = ['Sign up', 'Book', 'Pay', 'Cancel'];

function JourneyTrack() {
  return (
    <div aria-hidden className="relative mx-2 h-6">
      <span className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-navy-500" />
      {[0, 25, 50, 75].map((at) => (
        <span
          key={at}
          className="absolute top-1/2 size-3 -translate-1/2 rounded-full border-2 border-cloud-muted bg-navy-800"
          style={{ left: `${at}%` }}
        />
      ))}
      <span className="absolute top-1/2 left-full size-4 -translate-1/2 rounded-full border-2 border-dashed border-warning bg-navy-800" />
      {/* The walker: a full-width carrier that slides 75% of its width. */}
      <span className="absolute inset-0 opacity-0 motion-safe:animate-journey motion-reduce:hidden">
        <span className="absolute top-1/2 left-0 size-3 -translate-1/2 rounded-full bg-lime shadow-glow-lime" />
      </span>
    </div>
  );
}

export const sqlFinding = demoReport.findings.find(
  (f) => f.id === 'sql-injection'
)!;
export const refundFinding = demoReport.findings.find(
  (f) => f.id === 'refund-hook'
)!;

/** A flagged line, with the scanner passing over the code, then its finding. */
export function SecurityVisual() {
  return (
    <div className="flex flex-col gap-4">
      {sqlFinding.snippet && (
        <div className="relative">
          <CodeBlock
            code={sqlFinding.snippet.code}
            startLine={sqlFinding.snippet.startLine}
            highlight={{ [sqlFinding.snippet.highlightLine]: 'critical' }}
            filename={`${sqlFinding.file}:${sqlFinding.line}`}
            language="python"
            copyable={false}
          />
          {/* The scanner passing over the code. */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-10 bottom-0 overflow-hidden motion-reduce:hidden"
          >
            <span className="absolute inset-0 opacity-0 motion-safe:animate-scan-down">
              <span className="absolute inset-x-0 top-0 h-px bg-lime/60 shadow-glow-lime" />
            </span>
          </span>
        </div>
      )}
      <FindingRow {...sqlFinding} />
    </div>
  );
}

/** Where the scan looked for a refund, and the finding it raised. */
export function MissingLogicVisual() {
  return (
    <div className="flex flex-col gap-4">
      <SearchedAreas />
      <FindingRow {...refundFinding} />
    </div>
  );
}

/** A user journey walked step by step, stalling where the refund should be. */
export function JourneyPanel({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex flex-col justify-center gap-6 rounded-input border border-navy-500 bg-navy-900 p-4 md:p-5',
        className
      )}
    >
      <JourneyTrack />
      <ol
        aria-label="Example journey"
        className="flex flex-wrap items-center gap-x-2 gap-y-3"
      >
        {journey.map((step) => (
          <li key={step} className="flex items-center gap-2">
            <span className="rounded-full border border-navy-500 bg-navy-900 px-3 py-1.5 font-mono text-body-sm text-cloud">
              {step}
            </span>
            <ChevronRight size={16} aria-hidden className="text-cloud-muted" />
          </li>
        ))}
        <li>
          <span className="rounded-full border border-dashed border-warning/70 px-3 py-1.5 font-mono text-body-sm text-warning">
            Refund: missing
          </span>
        </li>
      </ol>
    </div>
  );
}
