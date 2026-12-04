import type { Metadata } from 'next';
import {
  Check,
  Map as MapIcon,
  Rocket,
  ScanLine,
  UserRound,
} from 'lucide-react';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { FindingRow } from '@/components/ui/FindingRow';
import { TerminalCard } from '@/components/ui/TerminalCard';
import { languageList, maxSnippetChars } from '@/lib/product-facts';
import { FinalCta } from '../_components/FinalCta';
import { LandingSection } from '../_components/LandingSection';
import { PageHero } from '../_components/PageHero';
import { SectionHeading } from '../_components/SectionHeading';
import { sqlFinding } from '../_components/visuals';

export const metadata: Metadata = {
  title: 'About',
  description:
    'CodeAtlas helps you understand any codebase before you ship it. Every finding comes with file and line evidence.',
  alternates: { canonical: '/about' },
};

const rules = [
  'Every finding names the file and line it came from, with the code that shows it.',
  'A claim about a file, route or function that isn’t in your repository is thrown out before the report is saved.',
  'When something is missing, the report says “no evidence of” and lists where it looked.',
  'Each finding has a confidence level, so you can see how sure the scan is.',
];

const steps = [
  {
    icon: ScanLine,
    name: 'Scan',
    body: `Read every file: ${languageList}, plus SQL and schema files. Then delete the source.`,
  },
  {
    icon: MapIcon,
    name: 'Map',
    body: 'Connect files, routes and functions into a graph, and work out what the app does from it.',
  },
  {
    icon: Rocket,
    name: 'Ship',
    body: 'Check that graph for flaws and missing logic, and hand you a fix plan with the evidence for each.',
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        name="About"
        title="Understand any codebase before you ship it."
        lede="CodeAtlas reads a repository and tells you what it does, where it’s open to attack and which flows stop short, with the evidence for every claim."
        visual={
          <TerminalCard
            title="MISSION.md"
            className="md:ml-auto md:max-w-lg"
            lines={[
              { text: '$ cat MISSION.md', tone: 'prompt' },
              { text: '# Never guess.', tone: 'cloud' },
              { text: 'Every finding has a file and a line.', tone: 'muted' },
              { text: 'No evidence, no finding.', tone: 'muted' },
              { text: 'Absent ≠ unknown: say where we looked.', tone: 'muted' },
            ]}
          />
        }
      />

      <LandingSection
        labelledBy="mission-title"
        index={1}
        name="Mission"
        tone="deep"
      >
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <SectionHeading id="mission-title">
              Code you didn’t write is still code you ship.
            </SectionHeading>
            <p className="mt-4 max-w-[60ch] font-mono text-body-lg text-cloud-muted">
              Teams inherit repositories, merge contractors’ work and accept
              code from AI assistants faster than anyone can read it. CodeAtlas
              gives you a map of what’s there before you put your name on it:
              the features, the attack paths, and the flows that start and never
              finish.
            </p>
            <p className="mt-4 max-w-[60ch] font-mono text-body-lg text-cloud-muted">
              It’s a careful first review, not a verdict. It points you at the
              lines worth reading, so the review you do yourself is shorter and
              better.
            </p>
          </div>
        </div>
      </LandingSection>

      <LandingSection labelledBy="guess-title" index={2} name="Never guess">
        <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-12">
          <div>
            <SectionHeading id="guess-title">
              The Never-Guess principle.
            </SectionHeading>
            <p className="mt-4 max-w-[52ch] font-mono text-body-lg text-cloud-muted">
              A finding you can’t check is a finding you can’t trust. So
              CodeAtlas holds every claim to the same rules:
            </p>
            <ul className="mt-6 flex flex-col gap-3">
              {rules.map((r) => (
                <li
                  key={r}
                  className="flex gap-3 font-mono text-body-md text-cloud"
                >
                  <Check
                    size={16}
                    aria-hidden
                    className="mt-0.5 shrink-0 text-good"
                  />
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col gap-4">
            {sqlFinding.snippet && (
              <CodeBlock
                code={sqlFinding.snippet.code}
                filename={`${sqlFinding.file}:${sqlFinding.line}`}
                startLine={sqlFinding.snippet.startLine}
                highlight={{ [sqlFinding.snippet.highlightLine]: 'critical' }}
                copyable={false}
                wrap
              />
            )}
            <FindingRow {...sqlFinding} />
            <p className="font-mono text-body-sm text-cloud-muted">
              Evidence snippets are capped at {maxSnippetChars} characters; your
              source is deleted after the scan.
            </p>
          </div>
        </div>
      </LandingSection>

      <LandingSection
        labelledBy="how-title"
        index={3}
        name="How a scan works"
        tone="deep"
      >
        <SectionHeading id="how-title">Scan, map, ship.</SectionHeading>
        <ol className="relative mt-10 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          {/* The route between the three stops: across on wide screens, down on phones. */}
          <span
            aria-hidden
            className="absolute top-6 bottom-6 left-6 border-l-2 border-dashed border-lime/60 md:top-6 md:right-[16.67%] md:bottom-auto md:left-[16.67%] md:border-t-2 md:border-l-0"
          />
          {steps.map((s, i) => (
            <li
              key={s.name}
              className="relative flex gap-5 md:flex-col md:items-center md:text-center"
            >
              <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full border border-navy-500 bg-navy-700 text-cloud">
                <s.icon size={20} aria-hidden />
                <span className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full border border-navy-500 bg-navy-900 font-lcd text-label-sm text-cloud">
                  {i + 1}
                </span>
              </span>
              <div>
                <h3 className="font-display text-headline-md font-bold text-cloud">
                  {s.name}
                </h3>
                <p className="mt-2 max-w-[34ch] font-mono text-body-md text-cloud-muted">
                  {s.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </LandingSection>

      <LandingSection labelledBy="team-title" index={4} name="Team">
        <SectionHeading id="team-title">The team.</SectionHeading>
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <li className="flex flex-col items-start gap-4 rounded-card border border-dashed border-navy-500 bg-navy-700/50 p-6">
            <span className="flex size-16 items-center justify-center rounded-full border border-dashed border-navy-500 bg-navy-900 text-cloud-muted">
              <UserRound size={28} aria-hidden />
            </span>
            <span>
              <span className="block font-display text-headline-md font-bold text-cloud">
                Name to come
              </span>
              <span className="mt-1 block font-mono text-body-md text-cloud-muted">
                Role to come
              </span>
            </span>
          </li>
        </ul>
      </LandingSection>

      <FinalCta index={5} />
    </>
  );
}
