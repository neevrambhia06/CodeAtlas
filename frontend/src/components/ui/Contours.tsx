import { cn } from '@/lib/cn';

/*
 * Topographic contour lines for the atlas backgrounds. The lines are real
 * isolines of a smooth height field (a few hills and a ridge), traced once
 * with marching squares when this module loads, so they never cross. The
 * path is defined once per page (<ContoursDefs/>, in MarketingLayout) and
 * every <Contours/> reuses it with <use>, so the HTML carries it once.
 */

const W = 1200;
const H = 800;
const STEP = 20;

const hills = [
  { x: 880, y: 260, a: 1, s: 210 },
  { x: 300, y: 560, a: 0.8, s: 240 },
  { x: 1080, y: 680, a: 0.55, s: 150 },
  { x: 520, y: 150, a: 0.45, s: 170 },
];

function height(x: number, y: number) {
  let h = 0;
  for (const hill of hills) {
    const dx = x - hill.x;
    const dy = y - hill.y;
    h += hill.a * Math.exp(-(dx * dx + dy * dy) / (2 * hill.s * hill.s));
  }
  // A low ridge and some long-wave relief so the rings aren't perfect circles.
  h += 0.18 * Math.sin(x / 170 + y / 260) + 0.1 * Math.cos(y / 120 - x / 310);
  return h;
}

type Pt = [number, number];

function trace(level: number, grid: number[][]): Pt[][] {
  const cols = grid[0].length;
  const rows = grid.length;
  const segments: [Pt, Pt][] = [];
  const lerp = (a: number, b: number) => (level - a) / (b - a);

  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const tl = grid[j][i];
      const tr = grid[j][i + 1];
      const br = grid[j + 1][i + 1];
      const bl = grid[j + 1][i];
      const x = i * STEP;
      const y = j * STEP;
      const top: Pt = [x + STEP * lerp(tl, tr), y];
      const right: Pt = [x + STEP, y + STEP * lerp(tr, br)];
      const bottom: Pt = [x + STEP * lerp(bl, br), y + STEP];
      const left: Pt = [x, y + STEP * lerp(tl, bl)];
      const c =
        (tl > level ? 8 : 0) |
        (tr > level ? 4 : 0) |
        (br > level ? 2 : 0) |
        (bl > level ? 1 : 0);
      switch (c) {
        case 1:
        case 14:
          segments.push([left, bottom]);
          break;
        case 2:
        case 13:
          segments.push([bottom, right]);
          break;
        case 3:
        case 12:
          segments.push([left, right]);
          break;
        case 4:
        case 11:
          segments.push([top, right]);
          break;
        case 6:
        case 9:
          segments.push([top, bottom]);
          break;
        case 7:
        case 8:
          segments.push([left, top]);
          break;
        case 5:
          segments.push([left, top], [bottom, right]);
          break;
        case 10:
          segments.push([left, bottom], [top, right]);
          break;
      }
    }
  }

  // Stitch the cell segments into polylines by shared endpoints.
  const key = (p: Pt) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
  const byEnd = new Map<string, number[]>();
  segments.forEach(([a, b], n) => {
    for (const p of [a, b]) {
      const k = key(p);
      byEnd.set(k, [...(byEnd.get(k) ?? []), n]);
    }
  });
  const used = new Set<number>();
  const lines: Pt[][] = [];
  const extend = (line: Pt[]) => {
    for (;;) {
      const next = (byEnd.get(key(line[line.length - 1])) ?? []).find(
        (n) => !used.has(n)
      );
      if (next === undefined) return;
      used.add(next);
      const [a, b] = segments[next];
      line.push(key(a) === key(line[line.length - 1]) ? b : a);
    }
  };
  segments.forEach(([a, b], n) => {
    if (used.has(n)) return;
    used.add(n);
    const line: Pt[] = [a, b];
    extend(line);
    line.reverse();
    extend(line);
    if (line.length > 3) lines.push(line);
  });
  return lines;
}

/** One smooth path: quadratic curves through the midpoints of each polyline. */
function toPath(lines: Pt[][]) {
  const r = (n: number) => Math.round(n);
  return lines
    .map((pts) => {
      let d = `M${r(pts[0][0])} ${r(pts[0][1])}`;
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        d += `Q${r(pts[i][0])} ${r(pts[i][1])} ${r(mx)} ${r(my)}`;
      }
      const last = pts[pts.length - 1];
      return `${d}L${r(last[0])} ${r(last[1])}`;
    })
    .join('');
}

function buildContours() {
  const grid: number[][] = [];
  for (let y = 0; y <= H; y += STEP) {
    const row: number[] = [];
    for (let x = 0; x <= W; x += STEP) row.push(height(x, y));
    grid.push(row);
  }
  const lines: Pt[][] = [];
  for (let level = -0.1; level < 1.05; level += 0.09)
    lines.push(...trace(level, grid));
  return toPath(lines);
}

const CONTOUR_PATH = buildContours();
const CONTOUR_ID = 'atlas-contours';

/** Render once per page, before any <Contours/>. */
export function ContoursDefs() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      <defs>
        <path
          id={CONTOUR_ID}
          d={CONTOUR_PATH}
          fill="none"
          vectorEffect="non-scaling-stroke"
        />
      </defs>
    </svg>
  );
}

/**
 * Topographic lines filling the nearest positioned ancestor: navy-500 at
 * 60% (navy-600 at 30% doesn't show on navy-800). Decoration only: mask it away from body text with `className`
 * (e.g. a mask-image gradient). `flip` mirrors it so neighbours differ.
 */
export function Contours({
  className,
  flip = false,
}: {
  className?: string;
  flip?: boolean;
}) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn(
        'pointer-events-none absolute inset-0 size-full text-navy-500',
        className
      )}
    >
      <use
        href={`#${CONTOUR_ID}`}
        stroke="currentColor"
        strokeWidth={1.25}
        strokeOpacity={0.6}
        transform={flip ? `matrix(-1 0 0 1 ${W} 0)` : undefined}
      />
    </svg>
  );
}
