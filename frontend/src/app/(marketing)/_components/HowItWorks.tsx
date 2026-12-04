import { CircleCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { GitHubIcon } from '@/components/ui/BrandIcons';
import { ScoreRing } from '@/components/ui/ScoreRing';
import { demoReport } from '@/lib/demo-report';
import { flags } from '@/lib/flags';
import { LandingSection } from './LandingSection';
import { SectionHeading } from './SectionHeading';

// Each step shows a small, inert picture of that screen. They're
// illustrations, so they're hidden from assistive tech and never focusable.
const steps = [
  {
    title: 'Connect GitHub',
    body: 'Sign in with your GitHub account.',
    art: (
      <span className="inline-flex h-10 items-center gap-2 rounded-full border border-cloud/60 px-5 font-lcd text-label-md text-cloud">
        <GitHubIcon size={16} />
        Connect GitHub
      </span>
    ),
  },
  {
    title: 'Pick a repo',
    body: 'Paste a repository URL, or upload a ZIP.',
    art: (
      <span className="flex h-11 w-full max-w-64 items-center justify-between gap-3 rounded-input border border-navy-500 bg-navy-900 px-3.5">
        <span className="truncate font-mono text-body-sm text-cloud">
          {demoReport.repo}
        </span>
        <Badge size="sm">{demoReport.branch}</Badge>
      </span>
    ),
  },
  {
    title: 'Get your report',
    body: 'Capabilities, flaws and missing logic, with the evidence for each.',
    art: flags.scores ? (
      <span className="flex items-center gap-3">
        <ScoreRing
          value={demoReport.scores.overall}
          size="sm"
          animate={false}
        />
        <span className="font-mono text-body-sm text-cloud">Report ready</span>
      </span>
    ) : (
      <Badge tone="good" icon={<CircleCheck />}>
        Report ready
      </Badge>
    ),
  },
];

export function HowItWorks() {
  return (
    <LandingSection
      id="how-it-works"
      labelledBy="how-title"
      index={3}
      name="How it works"
    >
      <SectionHeading id="how-title">How it works.</SectionHeading>

      <ol className="relative mt-10 grid grid-cols-1 gap-12 md:mt-12 md:grid-cols-3 md:gap-8">
        {/*
          The route joining the three steps, through their numbers: down the
          middle on phones, across on wider screens. A dot travels it by
          transform (a full-size carrier sliding its own length).
        */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-12 left-1/2 w-0 border-l-2 border-dashed border-navy-500 md:hidden"
        >
          <span className="absolute inset-y-0 left-[-1px] w-0 opacity-0 motion-safe:animate-travel-y motion-reduce:hidden">
            <span className="absolute top-0 left-0 size-3 -translate-1/2 rounded-full bg-lime shadow-glow-lime" />
          </span>
        </span>

        {steps.map((step, index) => (
          <li
            key={step.title}
            className="relative flex flex-col items-center gap-5 md:items-start"
          >
            <span
              aria-hidden
              className="flex w-full items-center justify-center md:justify-start"
            >
              {/* Phones: the number covers the vertical route behind it. */}
              <span className="relative bg-navy-800 px-3 font-lcd text-[6rem] leading-none text-transparent tabular-nums [-webkit-text-stroke:1.5px_var(--color-cloud-muted)] md:bg-transparent md:px-0">
                {String(index + 1).padStart(2, '0')}
              </span>
              {/* Wider screens: a leg of the route from this number to the next, with a dot relaying along it. */}
              {index < steps.length - 1 && (
                <span className="relative mr-[-2rem] ml-4 hidden h-0 flex-1 border-t-2 border-dashed border-navy-500 md:block">
                  <span
                    className="absolute inset-x-0 top-[-1px] h-0 opacity-0 motion-safe:animate-travel-x motion-reduce:hidden"
                    style={{ animationDelay: `${index * 3}s` }}
                  >
                    <span className="absolute top-0 left-0 size-3 -translate-1/2 rounded-full bg-lime shadow-glow-lime" />
                  </span>
                </span>
              )}
            </span>
            <div
              aria-hidden
              className="relative flex h-32 w-full items-center justify-center rounded-card border border-navy-500 bg-navy-700 px-6 shadow-card"
            >
              {step.art}
            </div>
            <div className="self-stretch bg-navy-800 md:bg-transparent">
              <h3 className="font-lcd text-label-lg text-cloud">
                <span className="sr-only">Step {index + 1}: </span>
                {step.title}
              </h3>
              <p className="mt-1.5 max-w-[34ch] font-mono text-body-sm text-cloud-muted">
                {step.body}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </LandingSection>
  );
}
