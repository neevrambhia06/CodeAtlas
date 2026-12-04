import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

/*
 * Decorative only: an abstract code graph with a sweep crossing it while a
 * scan runs. No file names, and no red "flaw" node, so it can't be mistaken
 * for this repo's real structure or findings. Pure SVG + CSS keyframes
 * (scan-sweep, scan-node in tokens.css); static under reduced motion.
 */

const CYCLE = 4.8; // seconds; matches --scan-cycle
const W = 800;

const nodes: [number, number][] = [
  [70, 128],
  [150, 60],
  [168, 182],
  [262, 104],
  [300, 196],
  [352, 40],
  [410, 128],
  [470, 70],
  [508, 188],
  [566, 112],
  [622, 46],
  [650, 160],
  [716, 96],
  [742, 200],
  [770, 136],
];

const edges: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [3, 5],
  [3, 6],
  [4, 6],
  [5, 7],
  [6, 7],
  [6, 8],
  [7, 9],
  [8, 9],
  [9, 10],
  [9, 11],
  [10, 12],
  [11, 12],
  [11, 13],
  [12, 14],
  [13, 14],
  [4, 8],
];

/** Seconds into the cycle when the sweep reaches x. Negative so every node starts mid-cycle in step. */
const delayFor = (x: number) => ((x + 60) / (W + 120)) * CYCLE - CYCLE;

export function ScanConstellation({
  state,
}: {
  state: 'running' | 'done' | 'failed';
}) {
  const running = state === 'running';
  return (
    <div
      aria-hidden
      className="relative overflow-hidden rounded-card border border-navy-500 bg-navy-700 shadow-card"
      style={{ '--scan-cycle': `${CYCLE}s` } as CSSProperties}
    >
      <svg
        viewBox={`0 0 ${W} 240`}
        className="block h-auto w-full"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="scan-trail" x1="0" x2="1" y1="0" y2="0">
            <stop
              offset="0"
              className="[stop-color:var(--color-lime)]"
              stopOpacity="0"
            />
            <stop
              offset="1"
              className="[stop-color:var(--color-lime)]"
              stopOpacity="0.22"
            />
          </linearGradient>
        </defs>

        <g className="stroke-navy-500" strokeWidth={1.25}>
          {edges.map(([a, b]) => (
            <line
              key={`${a}-${b}`}
              x1={nodes[a][0]}
              y1={nodes[a][1]}
              x2={nodes[b][0]}
              y2={nodes[b][1]}
            />
          ))}
        </g>

        {running && (
          <g className="animate-scan-sweep motion-reduce:hidden">
            <rect
              x={-90}
              y={12}
              width={90}
              height={216}
              fill="url(#scan-trail)"
            />
            <line
              x1={0}
              x2={0}
              y1={12}
              y2={228}
              className="stroke-lime"
              strokeWidth={2}
            />
            <circle cx={0} cy={12} r={3} className="fill-lime" />
            <circle cx={0} cy={228} r={3} className="fill-lime" />
          </g>
        )}

        <g>
          {nodes.map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={i % 4 === 0 ? 6 : 4.5}
              className={cn(
                state === 'done' && 'fill-good',
                state === 'failed' && 'fill-cloud-muted opacity-40',
                running &&
                  'fill-cloud-muted opacity-50 animate-scan-node motion-reduce:animate-none'
              )}
              style={
                running
                  ? { animationDelay: `${delayFor(x).toFixed(2)}s` }
                  : undefined
              }
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
