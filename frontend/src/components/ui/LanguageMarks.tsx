import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/*
 * Monochrome marks for the languages CodeAtlas reads. Simplified, drawn in
 * currentColor so they stay inside the palette (the official logos use
 * colours outside the tokens). Decorative: always shown next to the name.
 * Lettering is 13 units in a 32-unit box, so keep size >= 32 to hold 13px.
 */

const letter = (text: string, x = 16, y = 21, extra?: string) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    fontSize="13"
    fontWeight="700"
    fill="currentColor"
    stroke="none"
    className={cn('font-display', extra)}
  >
    {text}
  </text>
);

const marks: Record<string, ReactNode> = {
  JavaScript: (
    <>
      <rect x="3" y="3" width="26" height="26" rx="5" />
      {letter('JS', 18, 25)}
    </>
  ),
  TypeScript: (
    <>
      <rect
        x="3"
        y="3"
        width="26"
        height="26"
        rx="5"
        fill="currentColor"
        fillOpacity="0.18"
      />
      {letter('TS', 18, 25)}
    </>
  ),
  Python: (
    <>
      <path d="M16 4h-4a5 5 0 0 0-5 5v4h9v2H7a4 4 0 0 0-4 4v2a5 5 0 0 0 5 5h2" />
      <path d="M16 28h4a5 5 0 0 0 5-5v-4h-9v-2h9a4 4 0 0 0 4-4v-2a5 5 0 0 0-5-5h-2" />
      <circle cx="11" cy="8.5" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="21" cy="23.5" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  Go: (
    <>
      <path d="M2 12h6M1 16h5M3 20h5" />
      {letter('GO', 19, 21, 'italic')}
    </>
  ),
  Java: (
    <>
      <path d="M7 15h16v4a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7z" />
      <path d="M23 17h2a3 3 0 0 1 0 6h-3" />
      <path d="M12 5c-2 2 2 3 0 6M17 4c-2 2 2 3 0 6" />
      <path d="M5 29h20" />
    </>
  ),
  'C#': (
    <>
      <path d="M16 2.5 28 9.25v13.5L16 29.5 4 22.75V9.25z" />
      {letter('C#', 16, 20.5)}
    </>
  ),
  PHP: (
    <>
      <ellipse cx="16" cy="16" rx="14" ry="9" />
      {letter('php', 16, 19.5)}
    </>
  ),
  Ruby: (
    <>
      <path d="M5 12 10 5h12l5 7-11 15z" />
      <path d="M5 12h22M10 5l3 7 3-7 3 7 3-7M13 12l3 15 3-15" />
    </>
  ),
};

/** A language's mark, or null if there isn't one. */
export function LanguageMark({
  language,
  size = 32,
  className,
}: {
  language: string;
  size?: number;
  className?: string;
}) {
  const mark = marks[language];
  if (!mark) return null;
  return (
    <svg
      aria-hidden
      focusable="false"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
    >
      {mark}
    </svg>
  );
}
