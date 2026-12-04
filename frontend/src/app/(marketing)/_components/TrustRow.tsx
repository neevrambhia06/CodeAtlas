import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { LanguageMark } from '@/components/ui/LanguageMarks';
import { Ticker } from '@/components/ui/Ticker';
import {
  flawCategories,
  flawCategoryCount,
  supportedLanguages,
} from '@/lib/product-facts';
import { LandingSection, Waypoint } from './LandingSection';

/*
 * Stitch shows customer logos and usage numbers. Neither exists yet, so
 * this row makes the same promise with facts the product can back up:
 * the languages it reads and what every report contains. Each stat card
 * carries a small picture of its fact (decorative; the text says it).
 */

/** The eight marks in a 4 × 2 grid. */
function LanguageGrid() {
  return (
    <div aria-hidden className="grid grid-cols-4 gap-2.5 text-cloud-muted">
      {supportedLanguages.map((language) => (
        <span
          key={language}
          className="flex size-12 items-center justify-center rounded-input border border-navy-500 bg-navy-900"
        >
          <LanguageMark language={language} />
        </span>
      ))}
    </div>
  );
}

// One segment per category, widest first, in the severity tones the report uses.
const categoryTones = [
  'bg-critical',
  'bg-critical/70',
  'bg-warning',
  'bg-warning/70',
  'bg-info',
  'bg-info/70',
  'bg-cloud-muted',
];
const categoryWidths = [22, 18, 16, 13, 12, 10, 9];

/** A stacked bar with a segment per flaw category, drawn like a map's scale bar. */
function CategoryBar() {
  return (
    <div aria-hidden className="w-full max-w-60">
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {flawCategories.map((category, i) => (
          <span
            key={category}
            className={categoryTones[i]}
            style={{ width: `${categoryWidths[i]}%` }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex h-2 border-x border-navy-500">
        {flawCategories.slice(1).map((category) => (
          <span
            key={category}
            className="flex-1 border-r border-navy-500 last:border-r-0"
          />
        ))}
      </div>
    </div>
  );
}

/** Two lines of code with a red pin on the flagged one. */
function PinnedSnippet() {
  return (
    <div
      aria-hidden
      className="w-full max-w-64 overflow-hidden rounded-input border border-navy-500 bg-navy-900 py-1.5 text-left font-mono text-code-sm"
    >
      <div className="flex gap-3 px-3 text-cloud-muted">
        <span className="w-5 text-right">41</span>
        <span className="truncate">q = &quot;SELECT *&quot;</span>
      </div>
      <div className="relative flex items-center gap-3 bg-critical/15 px-3 text-cloud">
        <span className="absolute inset-y-0 left-0 w-0.5 bg-critical" />
        <span className="w-5 text-right text-cloud-muted">42</span>
        <span className="truncate">cur.execute(q)</span>
        <span className="relative ml-auto flex size-2.5 shrink-0">
          <span className="absolute inset-0 rounded-full bg-critical motion-safe:animate-ping-soft" />
          <span className="relative size-2.5 rounded-full bg-critical" />
        </span>
      </div>
    </div>
  );
}

const stats: { value: string; label: string; visual: ReactNode }[] = [
  {
    value: String(supportedLanguages.length),
    label: 'languages read',
    visual: <LanguageGrid />,
  },
  {
    value: String(flawCategoryCount),
    label: 'flaw categories checked',
    visual: <CategoryBar />,
  },
  {
    value: 'file:line',
    label: 'evidence on every finding',
    visual: <PinnedSnippet />,
  },
];

export function TrustRow() {
  return (
    <LandingSection labelledBy="trust-title" index={1} name="Languages">
      <h2
        id="trust-title"
        className="relative font-lcd text-label-md text-cloud-muted"
      >
        <Waypoint />
        <span className="block text-center">Reads codebases written in</span>
      </h2>

      <Ticker
        label="Languages CodeAtlas reads"
        variant="plain"
        separator={null}
        reverse
        duration={36}
        className="mt-5 py-2"
        items={supportedLanguages.map((language) => (
          <span
            key={language}
            className="flex items-center gap-3 font-display text-headline-md font-bold text-cloud/80"
          >
            <LanguageMark language={language} className="text-cloud-muted" />
            {language}
          </span>
        ))}
      />

      <dl className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="flex flex-col items-center gap-2 text-center"
          >
            {/* dt first for the dl; the picture and number show above it. */}
            <dt className="font-mono text-body-sm text-cloud-muted">
              {stat.label}
            </dt>
            <dd className="order-first flex w-full flex-col items-center gap-5">
              <span className="flex h-28 w-full items-center justify-center">
                {stat.visual}
              </span>
              <span className="font-lcd text-score-xl text-cloud tabular-nums">
                {stat.value}
              </span>
            </dd>
          </Card>
        ))}
      </dl>
    </LandingSection>
  );
}
