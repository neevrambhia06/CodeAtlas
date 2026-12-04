import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FindingRow } from '@/components/ui/FindingRow';
import { ScoreRing } from '@/components/ui/ScoreRing';
import { demoReport } from '@/lib/demo-report';
import { flags } from '@/lib/flags';
import { cn } from '@/lib/cn';
import { LandingSection } from './LandingSection';
import { SectionHeading } from './SectionHeading';

const preview = ['stripe-webhook', 'refund-hook', 'jwt-rotation'].map((id) =>
  demoReport.findings.find((f) => f.id === id)!
);

const counts = [
  {
    label: 'Flaws',
    value: demoReport.findings.filter((f) => f.kind === 'flaw').length,
    tone: 'text-critical',
  },
  {
    label: 'Missing',
    value: demoReport.findings.filter((f) => f.kind === 'missing').length,
    tone: 'text-warning',
  },
  {
    label: 'Capabilities',
    value: demoReport.capabilities.length,
    tone: 'text-cloud',
  },
];

const sql = demoReport.findings.find((f) => f.id === 'sql-injection')!;

// Floating around the window: more of what the report holds. Decorative; the window and its caption carry the content.
const chips = [
  // Straddling the window's edges where it has no text: the header's left, its top right, the bottom padding.
  {
    text: `High · ${sql.file}:${sql.line}`,
    dot: 'bg-warning',
    place: '-top-6 -left-6',
    motion: 'motion-safe:animate-float',
  },
  {
    text: `${demoReport.capabilities.length} capabilities mapped`,
    dot: 'bg-good',
    place: '-top-6 right-[9%]',
    motion: 'motion-safe:animate-float-late',
  },
  {
    text: 'Evidence: file and line',
    dot: 'bg-lime',
    place: '-bottom-6 right-[12%]',
    motion: 'motion-safe:animate-float',
  },
];

export function ReportPreview() {
  return (
    <LandingSection
      id="sample-report"
      labelledBy="report-title"
      index={4}
      name="Sample report"
      tone="deep"
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <SectionHeading id="report-title">What you get.</SectionHeading>
          <p className="mt-4 max-w-[52ch] font-mono text-body-lg text-cloud-muted">
            A sample report. Every finding links to the file and line it came
            from.
          </p>
        </div>
        <Button href="/demo" variant="link" size="lg">
          Open the sample report
        </Button>
      </div>

      <figure className="relative mx-auto mt-10 max-w-5xl md:mt-14 md:perspective-[1800px]">
        {/* Glow under the window, like light on the table. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-[10%] -bottom-10 h-24 rounded-full bg-radial from-lime/20 to-transparent to-70% blur-2xl"
        />
        <div
          aria-hidden
          className="absolute inset-x-10 inset-y-6 rounded-card shadow-glow-lime"
        />

        <div className="relative overflow-hidden rounded-card border border-navy-500 bg-navy-700 shadow-raised md:[transform:rotateX(7deg)_rotateY(-5deg)] md:origin-bottom">
          <div className="flex items-center gap-4 border-b border-navy-500 bg-navy-900 px-4 py-3">
            <span aria-hidden className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-navy-500" />
              <span className="size-2.5 rounded-full bg-navy-500" />
              <span className="size-2.5 rounded-full bg-navy-500" />
            </span>
            <span className="min-w-0 flex-1 truncate text-center font-mono text-code-sm text-cloud-muted">
              Sample report: {demoReport.repo}
            </span>
            <Badge size="sm">{demoReport.branch}</Badge>
          </div>

          <div className="grid grid-cols-1 gap-8 p-5 md:grid-cols-[13rem_1fr] md:items-center md:gap-10 md:p-8">
            {flags.scores ? (
              <ScoreRing
                value={demoReport.scores.overall}
                label="Overall health"
                size="lg"
                highlight
                className="mx-auto"
              />
            ) : (
              <dl className="grid grid-cols-3 gap-4 md:grid-cols-1">
                {counts.map((count) => (
                  <div key={count.label} className="flex flex-col-reverse">
                    <dt className="font-mono text-code-sm text-cloud-muted">
                      {count.label}
                    </dt>
                    <dd
                      className={`font-lcd text-score-lg tabular-nums ${count.tone}`}
                    >
                      {count.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <ul className="flex flex-col gap-3">
              {preview.map((finding) => (
                <li key={finding.id}>
                  <FindingRow {...finding} />
                </li>
              ))}
            </ul>
          </div>
        </div>
        {chips.map((chip) => (
          <span
            key={chip.text}
            aria-hidden
            className={cn('absolute hidden lg:block', chip.place)}
          >
            <span
              className={cn(
                'flex items-center gap-2 rounded-full border border-navy-500 bg-navy-800 px-3.5 py-2 font-mono text-body-sm whitespace-nowrap text-cloud shadow-raised',
                chip.motion
              )}
            >
              <span className={cn('size-2 rounded-full', chip.dot)} />
              {chip.text}
            </span>
          </span>
        ))}
        <figcaption className="sr-only">
          Sample report for {demoReport.repo}:{' '}
          {preview.map((f) => f.title).join('; ')}.
        </figcaption>
      </figure>
    </LandingSection>
  );
}
