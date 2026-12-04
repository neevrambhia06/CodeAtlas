import { cn } from '@/lib/cn';

/** A small, stable number generator from a string, so a post always gets the same cover. */
function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/**
 * A post's cover: a window onto the site's contour map, picked by the
 * post's slug, with a route between two pins. Decorative.
 */
export function ContourCover({
  seed,
  className,
}: {
  seed: string;
  className?: string;
}) {
  const rnd = seeded(seed);
  const scale = 0.9 + rnd() * 0.8;
  const tx = -rnd() * (1200 * scale - 400);
  const ty = -rnd() * (800 * scale - 225);
  const pts = [0, 1, 2, 3].map((i) => [
    40 + i * 105 + rnd() * 30,
    50 + rnd() * 125,
  ]);
  const route = pts
    .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join('');
  const [start, end] = [pts[0], pts[pts.length - 1]];
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 400 225"
      preserveAspectRatio="xMidYMid slice"
      className={cn('block w-full bg-navy-900', className)}
    >
      <use
        href="#atlas-contours"
        transform={`translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${scale.toFixed(3)})`}
        className="text-navy-500"
        stroke="currentColor"
        strokeWidth={1}
        strokeOpacity={0.9}
      />
      <path
        d={route}
        fill="none"
        strokeWidth={2}
        strokeDasharray="6 5"
        strokeLinecap="round"
        className="stroke-lime/80"
      />
      <circle cx={start[0]} cy={start[1]} r={5} className="fill-cloud" />
      <circle cx={end[0]} cy={end[1]} r={7} className="fill-lime" />
      <circle
        cx={end[0]}
        cy={end[1]}
        r={12}
        fill="none"
        strokeWidth={1.5}
        className="stroke-lime/50"
      />
    </svg>
  );
}
