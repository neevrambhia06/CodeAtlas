import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { GitHubIcon } from '@/components/ui/BrandIcons';
import { Button } from '@/components/ui/Button';
import { CodebaseMap } from '@/components/ui/CodebaseMap';
import { ScoreRing } from '@/components/ui/ScoreRing';
import { TerminalCard } from '@/components/ui/TerminalCard';
import { demoReport } from '@/lib/demo-report';
import { flawCategories, languageList } from '@/lib/product-facts';
import { githubSignInHref } from '@/lib/site-links';
import { FinalCta } from '../_components/FinalCta';
import { LandingSection } from '../_components/LandingSection';
import { PageHero } from '../_components/PageHero';
import { SectionHeading } from '../_components/SectionHeading';
import {
  JourneyPanel,
  MiniMap,
  MissingLogicVisual,
  SecurityVisual,
} from '../_components/visuals';

export const metadata: Metadata = {
  title: 'Features',
  description:
    'What a CodeAtlas scan maps: capabilities, security flaws pinned to file and line, missing logic, user journeys and the architecture graph.',
  alternates: { canonical: '/features' },
};

const flawCount = demoReport.findings.filter(
  (f) => f.severity === 'CRITICAL' || f.severity === 'HIGH'
).length;

const heroLog = [
  { text: `$ codeatlas scan ${demoReport.repo}`, tone: 'prompt' as const },
  {
    text: `✓ ${demoReport.capabilities.length} capabilities mapped`,
    tone: 'good' as const,
  },
  {
    text: `✗ ${flawCount} security flaws, each at file:line`,
    tone: 'critical' as const,
  },
  { text: '? 1 flow with no evidence of a refund', tone: 'warning' as const },
  { text: '→ 2 user journeys traced, 1 broken', tone: 'cloud' as const },
  { text: '✓ report ready', tone: 'good' as const },
];

type Feature = {
  id: string;
  name: string;
  title: string;
  body: string;
  points: string[];
  visual: ReactNode;
  soon?: boolean;
};

const features: Feature[] = [
  {
    id: 'capabilities',
    name: 'Capabilities',
    title: 'See what your app actually does.',
    body: 'CodeAtlas reads your routes, background workers and third-party hooks, and groups them into the features your users would recognise.',
    points: [
      'Each capability has a confidence level: high, medium or low.',
      'Marked implemented, partial or inferred, so a half-built feature doesn’t pass as finished.',
      'The files behind every capability, one click away.',
    ],
    visual: <MiniMap aspect="aspect-[4/3] sm:aspect-[16/10]" />,
  },
  {
    id: 'security',
    name: 'Security flaws',
    title: 'Every flaw pinned to its file and line.',
    body: `Injection, missing authorization, unvalidated input and other attack paths. The scan checks ${flawCategories.length} categories and reports only what it can point to.`,
    points: [
      'Severity from critical to low, sorted so the worst comes first.',
      'The exact lines, when the scan knows the range, with why it matters and how to fix it.',
      'A claim that names code the scan never saw is thrown out.',
    ],
    visual: <SecurityVisual />,
  },
  {
    id: 'missing-logic',
    name: 'Missing logic',
    title: 'Flows that start and never finish.',
    body: 'A cancellation that never refunds, an error that’s caught and dropped. Missing logic is about what isn’t there, so CodeAtlas shows where it looked.',
    points: [
      'Worded as “no evidence of”, never “definitely missing”.',
      'The files and folders it searched, listed with each finding.',
      'Error handling, data and API flows.',
    ],
    visual: <MissingLogicVisual />,
  },
  {
    id: 'journeys',
    name: 'User journeys',
    title: 'Follow a user from start to finish.',
    body: 'CodeAtlas rebuilds the paths people take through your app, step by step, from the routes and handlers it finds.',
    points: [
      'Each step tied to the code that handles it.',
      'The exact step where a journey breaks.',
      'Steps it couldn’t find are marked missing, not guessed.',
    ],
    visual: <JourneyPanel className="min-h-64" />,
  },
  {
    id: 'architecture',
    name: 'Architecture graph',
    title: 'Your codebase as a map.',
    body: 'Files, functions and capabilities, and how they connect. Flawed modules are marked, so you can see what a fix will touch.',
    points: [
      'Zoom, pan and filter the full graph from any report.',
      'Capabilities and flaws marked on the modules they belong to.',
      'Built from the same scan as the report, so the two always agree.',
    ],
    visual: <CodebaseMap wide />,
  },
  {
    id: 'scores',
    name: 'Health scores',
    title: 'One number per area, 0 to 100.',
    body: 'Security, completeness and maintainability, each scored, with an overall health score on top. Until the scoring engine ships, reports show counts instead.',
    points: [
      'Scores are only shown once they’re calculated from your findings.',
      'Until then, each area lists its findings by severity.',
    ],
    visual: (
      <div className="flex flex-wrap items-center justify-center gap-8 rounded-card border border-navy-500 bg-navy-900 px-6 py-10">
        <ScoreRing value={null} label="Security" />
        <ScoreRing value={null} label="Completeness" />
        <ScoreRing value={null} label="Maintainability" />
      </div>
    ),
    soon: true,
  },
];

type Row = { check: string; looksFor: string; youGet: string; soon?: boolean };

const checks: Row[] = [
  {
    check: 'Capabilities',
    looksFor: 'Routes, background workers and third-party hooks',
    youGet: 'Features with confidence, status and their files',
  },
  {
    check: 'Security flaws',
    looksFor: 'Injection, missing authorization, unvalidated input',
    youGet: 'Severity, file and line, why it matters, how to fix',
  },
  {
    check: 'Missing logic',
    looksFor: 'Unhandled errors, data and API flows that stop short',
    youGet: '“No evidence of” findings with the areas searched',
  },
  {
    check: 'Hygiene',
    looksFor: 'Architecture problems',
    youGet: 'Notes with the files involved',
  },
  {
    check: 'User journeys',
    looksFor: 'The paths users take through the app',
    youGet: 'Each step with its code, and where it breaks',
  },
  {
    check: 'Architecture graph',
    looksFor: 'Files, functions and how they connect',
    youGet: 'An interactive graph with flaws marked',
  },
  {
    check: 'Health scores',
    looksFor: 'Security, completeness, maintainability',
    youGet: 'A 0–100 score per area',
    soon: true,
  },
];

function SoonBadge() {
  return (
    <Badge tone="warning" variant="outline" size="sm">
      Coming soon
    </Badge>
  );
}

export default function FeaturesPage() {
  return (
    <>
      <PageHero
        name="Features"
        title="Everything a scan maps."
        lede="Capabilities, security flaws, missing logic, user journeys and the architecture of your app, each tied to the file and line it came from."
        visual={
          <TerminalCard
            title={`scan · ${demoReport.repo}`}
            lines={heroLog}
            className="md:ml-auto md:max-w-lg"
          />
        }
      >
        <Button href={githubSignInHref} leadingIcon={<GitHubIcon size={16} />}>
          Connect GitHub
        </Button>
        <Button href="/demo" variant="secondary">
          See a sample report
        </Button>
      </PageHero>

      {features.map((f, i) => (
        <LandingSection
          key={f.id}
          id={f.id}
          labelledBy={`${f.id}-title`}
          index={i + 1}
          name={f.name}
          tone={i % 2 === 0 ? 'deep' : 'base'}
        >
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12 md:gap-12">
            <div className="min-w-0 md:col-span-5">
              <p className="flex items-center gap-3 font-lcd text-label-md text-cloud-muted">
                {f.name}
                {f.soon && <SoonBadge />}
              </p>
              <SectionHeading
                id={`${f.id}-title`}
                className="mt-3 md:text-display-md"
              >
                {f.title}
              </SectionHeading>
              <p className="mt-4 max-w-[52ch] font-mono text-body-lg text-cloud-muted">
                {f.body}
              </p>
              <ul className="mt-6 flex flex-col gap-3">
                {f.points.map((p) => (
                  <li
                    key={p}
                    className="flex gap-3 font-mono text-body-md text-cloud"
                  >
                    <Check
                      size={16}
                      aria-hidden
                      className="mt-0.5 shrink-0 text-good"
                    />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0 md:col-span-7">{f.visual}</div>
          </div>
        </LandingSection>
      ))}

      <LandingSection
        labelledBy="checks-title"
        index={features.length + 1}
        name="What it checks"
        tone="deep"
      >
        <SectionHeading id="checks-title">
          What CodeAtlas checks.
        </SectionHeading>
        <p className="mt-4 max-w-[60ch] font-mono text-body-lg text-cloud-muted">
          It reads {languageList}, plus SQL and schema files for the data layer.
        </p>
        <div
          role="region"
          aria-label="Checks, scrollable table"
          tabIndex={0}
          className="mt-8 overflow-x-auto rounded-card border border-navy-500 bg-navy-700 focus-visible:outline-2 focus-visible:outline-lime"
        >
          <table className="w-full min-w-[44rem] border-collapse font-mono text-body-md">
            <thead>
              <tr className="bg-navy-900">
                {['Check', 'What it looks for', 'What you get', 'Status'].map(
                  (h) => (
                    <th
                      key={h}
                      scope="col"
                      className="px-5 py-3.5 text-left font-lcd text-label-sm font-normal text-cloud"
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {checks.map((r) => (
                <tr key={r.check} className="border-t border-navy-500">
                  <th
                    scope="row"
                    className="px-5 py-4 text-left font-bold whitespace-nowrap text-cloud"
                  >
                    {r.check}
                  </th>
                  <td className="px-5 py-4 text-cloud-muted">{r.looksFor}</td>
                  <td className="px-5 py-4 text-cloud-muted">{r.youGet}</td>
                  <td className="px-5 py-4 whitespace-nowrap">
                    {r.soon ? (
                      <SoonBadge />
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-good">
                        <Check size={14} aria-hidden />
                        Live
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LandingSection>

      <FinalCta index={features.length + 2} />
    </>
  );
}
