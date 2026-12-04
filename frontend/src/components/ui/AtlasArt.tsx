import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/*
 * Atlas illustrations built on the Folded Atlas mark (see Logo.tsx): two
 * folded map panels forming an "A" with a lime route climbing to a node.
 * All decorative (aria-hidden), drawn with token classes only.
 */

/** Large outlined A on a dashed compass ring (FAQ column). */
export function AtlasA({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="-24 -14 168 148"
      fill="none"
      className={cn('shrink-0', className)}
    >
      <circle
        cx="60"
        cy="62"
        r="70"
        className="stroke-navy-500"
        strokeDasharray="2 6"
      />
      <circle cx="60" cy="62" r="52" className="stroke-navy-600" />
      {/* Compass ticks */}
      <path
        d="M60 -8v8M60 124v8M-10 62h8M122 62h8"
        className="stroke-cloud-muted"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M60 12 L16 104 H36 L60 46 Z"
        className="fill-navy-600 stroke-navy-500"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <path
        d="M60 12 L104 104 H84 L60 46 Z"
        className="fill-navy-700 stroke-navy-500"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Fold creases */}
      <path
        d="M38 58 L49 58 M33 70 L44 70 M82 58 L71 58 M87 70 L76 70"
        className="stroke-navy-500"
        strokeWidth="1"
      />
      <path
        d="M50 104 L62 84 L56 72 L60 46"
        className="stroke-lime"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="46" r="4.5" className="fill-lime" />
      <circle cx="60" cy="46" r="9" className="stroke-lime/50" />
    </svg>
  );
}

/**
 * Final call to action: a tri-fold map lies flat, and the A rises out of
 * it, its route continuing the one drawn on the map. The A rises as the
 * section scrolls in (rise-from-map); it simply stands there without
 * scroll timelines or with reduced motion.
 */
export function MapUnfold({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 90 480 270"
      fill="none"
      className={cn('shrink-0', className)}
    >
      <defs>
        <clipPath id="map-unfold-panels">
          <path d="M40 270 L170 250 L300 262 L440 245 L450 318 L310 335 L190 320 L60 345 Z" />
        </clipPath>
      </defs>
      {/* The map, folded in three, lying on the table */}
      <path
        d="M40 270 L170 250 L190 320 L60 345 Z"
        className="fill-navy-600 stroke-navy-500"
        strokeLinejoin="round"
      />
      <path
        d="M170 250 L300 262 L310 335 L190 320 Z"
        className="fill-navy-700 stroke-navy-500"
        strokeLinejoin="round"
      />
      <path
        d="M300 262 L440 245 L450 318 L310 335 Z"
        className="fill-navy-600 stroke-navy-500"
        strokeLinejoin="round"
      />
      <g
        clipPath="url(#map-unfold-panels)"
        className="stroke-navy-500"
        strokeWidth="1"
      >
        <ellipse cx="110" cy="300" rx="46" ry="16" />
        <ellipse cx="110" cy="300" rx="26" ry="8" />
        <ellipse cx="380" cy="290" rx="52" ry="18" />
        <ellipse cx="380" cy="290" rx="30" ry="10" />
        <ellipse cx="380" cy="290" rx="12" ry="4" />
        <path d="M40 300 Q 200 280 450 296" strokeDasharray="3 5" />
      </g>
      {/* Route across the map, up to the foot of the A */}
      <path
        d="M74 326 L120 312 L160 306 L221 292"
        className="stroke-lime"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="120" cy="312" r="5" className="fill-critical" />
      <circle cx="120" cy="312" r="9" className="stroke-critical/60" />
      <circle cx="74" cy="326" r="4" className="fill-cloud" />
      {/* Fold lines lifting toward the A */}
      <path
        d="M150 262 Q 150 200 196 190 M330 258 Q 336 196 286 190"
        className="stroke-cloud-muted/60"
        strokeDasharray="2 5"
        strokeLinecap="round"
      />
      <ellipse cx="240" cy="294" rx="78" ry="9" className="fill-navy-900/70" />
      {/* The A, rising out of the map */}
      <g className="rise-from-map">
        <path d="M240 117 L156 292 H194 L240 182 Z" className="fill-cloud" />
        <path d="M240 117 L324 292 H286 L240 182 Z" className="fill-cloud/75" />
        <path
          d="M221 292 L244 254 L232 231 L240 182"
          className="stroke-lime"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="240" cy="182" r="7" className="fill-lime" />
      </g>
    </svg>
  );
}

const footerArt: Record<string, ReactNode> = {
  Product: (
    <>
      <path
        d="M32 24 10 10M32 24l22-12M32 24 12 38"
        className="stroke-navy-500"
      />
      <path d="M32 24l20 14" className="stroke-lime" />
      {[
        [10, 10],
        [54, 12],
        [12, 38],
        [52, 38],
      ].map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="3.5"
          className="fill-navy-600 stroke-cloud-muted"
        />
      ))}
      <circle cx="32" cy="24" r="4.5" className="fill-lime" />
    </>
  ),
  Docs: (
    <>
      <path
        d="M8 10 32 14v28L8 38Z"
        className="fill-navy-600 stroke-navy-500"
        strokeLinejoin="round"
      />
      <path
        d="M32 14 56 10v28l-24 4Z"
        className="fill-navy-700 stroke-navy-500"
        strokeLinejoin="round"
      />
      <path
        d="M13 19l14 2M13 25l14 2M13 31l10 1.5M37 21l14-2M37 27l14-2"
        className="stroke-cloud-muted/70"
        strokeLinecap="round"
      />
      <path
        d="M47 10v13l3-3 3 3V10"
        className="fill-lime stroke-lime"
        strokeLinejoin="round"
      />
    </>
  ),
  Pricing: (
    <>
      <path
        d="M8 24 22 10h32v28H22Z"
        className="fill-navy-600 stroke-navy-500"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="24" r="3" className="stroke-lime" strokeWidth="2" />
      <path
        d="M30 18h16M30 24h12"
        className="stroke-cloud-muted"
        strokeLinecap="round"
      />
      <path
        d="M30 30h18"
        className="stroke-lime"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  Changelog: (
    <>
      <path d="M14 8v32" className="stroke-navy-500" strokeDasharray="2 3" />
      <circle cx="14" cy="10" r="4" className="fill-lime" />
      <circle
        cx="14"
        cy="24"
        r="3.5"
        className="fill-navy-600 stroke-cloud-muted"
      />
      <circle
        cx="14"
        cy="38"
        r="3.5"
        className="fill-navy-600 stroke-cloud-muted"
      />
      <rect
        x="24"
        y="7"
        width="30"
        height="6"
        rx="3"
        className="fill-navy-600"
      />
      <rect
        x="24"
        y="21"
        width="22"
        height="6"
        rx="3"
        className="fill-navy-600"
      />
      <rect
        x="24"
        y="35"
        width="26"
        height="6"
        rx="3"
        className="fill-navy-600"
      />
    </>
  ),
  Contact: (
    <>
      <path
        d="M22 43S8 29 8 20a14 14 0 0 1 28 0c0 9-14 23-14 23Z"
        className="fill-navy-600 stroke-cloud-muted"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="20" r="4.5" className="fill-lime" />
      <path
        d="M40 10h16a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-9l-5 4v-4h-2a3 3 0 0 1-3-3V13a3 3 0 0 1 3-3Z"
        className="fill-navy-700 stroke-navy-500"
        strokeLinejoin="round"
      />
      <path
        d="M43 18h10"
        className="stroke-cloud-muted"
        strokeLinecap="round"
      />
    </>
  ),
};

/** Small navy/lime drawing for a footer card, by its label. */
export function FooterArt({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  const art = footerArt[label];
  if (!art) return null;
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 64 48"
      fill="none"
      strokeWidth="1.5"
      className={cn('shrink-0', className)}
    >
      {art}
    </svg>
  );
}
