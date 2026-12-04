import { cn } from '@/lib/cn';
import { GlassCard } from './GlassCard';

type Node = {
  id: string;
  x: number;
  y: number;
  tone: 'plain' | 'capability' | 'flaw';
  labelAbove?: boolean;
};

const nodes: Node[] = [
  { id: 'index.ts', x: 192, y: 34, tone: 'plain', labelAbove: true },
  { id: 'auth.ts', x: 96, y: 86, tone: 'capability', labelAbove: true },
  { id: 'stripe.ts', x: 288, y: 86, tone: 'capability', labelAbove: true },
  { id: 'bookings.ts', x: 56, y: 150, tone: 'plain' },
  { id: 'db.py', x: 150, y: 150, tone: 'flaw' },
  { id: 'routes.ts', x: 238, y: 150, tone: 'plain' },
  { id: 'config.js', x: 330, y: 150, tone: 'plain' },
];

const edges: [string, string, 'solid' | 'dashed'][] = [
  ['index.ts', 'auth.ts', 'solid'],
  ['index.ts', 'stripe.ts', 'solid'],
  ['auth.ts', 'bookings.ts', 'solid'],
  ['auth.ts', 'db.py', 'solid'],
  ['stripe.ts', 'routes.ts', 'solid'],
  ['stripe.ts', 'config.js', 'solid'],
  ['db.py', 'routes.ts', 'dashed'],
];

const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

const nodeFill: Record<Node['tone'], string> = {
  plain: 'fill-cloud',
  capability: 'fill-lime',
  flaw: 'fill-critical',
};

/**
 * Small illustrative module graph: capabilities in lime, a flagged file in
 * red. Decorative product art for editorial panels (auth side panel).
 */
/** `wide` lets it fill its column (it's capped at 24rem otherwise). */
export function CodebaseMap({
  className,
  wide = false,
}: {
  className?: string;
  wide?: boolean;
}) {
  return (
    <GlassCard className={cn('w-full', !wide && 'max-w-sm', className)}>
      <div className="flex items-baseline justify-between">
        <p className="font-lcd text-label-md text-cloud">Codebase map</p>
        <p className="font-mono text-code-sm text-cloud-muted">
          7 modules, 1 flaw
        </p>
      </div>
      <svg
        viewBox="0 0 384 180"
        role="img"
        aria-label="Example module graph: index.ts links to auth.ts and stripe.ts; db.py is flagged."
        className="mt-4 block h-auto w-full"
      >
        {edges.map(([from, to, style]) => (
          <line
            key={`${from}-${to}`}
            x1={byId[from].x}
            y1={byId[from].y}
            x2={byId[to].x}
            y2={byId[to].y}
            strokeWidth={1.25}
            strokeDasharray={style === 'dashed' ? '3 4' : undefined}
            className={
              style === 'dashed'
                ? 'stroke-cloud-muted/70'
                : 'stroke-cloud-muted/50'
            }
          />
        ))}
        {nodes.map((node) => (
          <g key={node.id}>
            {node.tone === 'flaw' && (
              <circle
                cx={node.x}
                cy={node.y}
                r={11}
                className="fill-critical/20"
              />
            )}
            <circle
              cx={node.x}
              cy={node.y}
              r={node.tone === 'plain' ? 5 : 6.5}
              className={nodeFill[node.tone]}
            />
            <text
              x={node.x}
              y={node.labelAbove ? node.y - 13 : node.y + 22}
              textAnchor="middle"
              className="fill-cloud font-mono"
              style={{ fontSize: 11 }}
            >
              {node.id}
            </text>
          </g>
        ))}
      </svg>
    </GlassCard>
  );
}
