import type { Metadata } from 'next';
import { FileSearch, GitPullRequest, NotebookPen } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TerminalCard } from '@/components/ui/TerminalCard';
import { FinalCta } from '../_components/FinalCta';
import { LandingSection } from '../_components/LandingSection';
import { PageHero } from '../_components/PageHero';
import { SectionHeading } from '../_components/SectionHeading';

export const metadata: Metadata = {
  title: 'Careers',
  description: 'How we work at CodeAtlas, and whether we’re hiring.',
  alternates: { canonical: '/careers' },
};

const culture = [
  {
    icon: FileSearch,
    title: 'Evidence over opinion',
    body: 'We hold our own decisions to the rule we hold findings to: show the file and line. Reviews quote the code they’re about.',
  },
  {
    icon: GitPullRequest,
    title: 'Small, careful changes',
    body: 'Short branches, one change per commit, security fixes on their own with tests. Our changelog is the git log.',
  },
  {
    icon: NotebookPen,
    title: 'Write it down first',
    body: 'Backend features start as a short design doc that someone approves before any code is written.',
  },
];

export default function CareersPage() {
  return (
    <>
      <PageHero
        name="Careers"
        title="Careers"
        lede="A small team building a tool that reads code carefully, and working the same way."
        visual={
          <TerminalCard
            title="jobs/"
            className="md:ml-auto md:max-w-md"
            lines={[
              { text: '$ ls jobs/open/', tone: 'prompt' },
              { text: 'total 0', tone: 'muted' },
              { text: '$ cat jobs/README.md', tone: 'prompt' },
              { text: 'No open roles right now.', tone: 'cloud' },
            ]}
          />
        }
      />

      <LandingSection
        labelledBy="culture-title"
        index={1}
        name="How we work"
        tone="deep"
      >
        <SectionHeading id="culture-title">How we work.</SectionHeading>
        <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {culture.map((c) => (
            <li
              key={c.title}
              className="flex flex-col gap-3 rounded-card border border-navy-500 bg-navy-700 p-6"
            >
              <c.icon size={20} aria-hidden className="text-cloud" />
              <h3 className="font-display text-headline-md font-bold text-cloud">
                {c.title}
              </h3>
              <p className="font-mono text-body-md text-cloud-muted">
                {c.body}
              </p>
            </li>
          ))}
        </ul>
      </LandingSection>

      <LandingSection labelledBy="roles-title" index={2} name="Open roles">
        <div className="flex flex-col items-start gap-5 rounded-card border border-dashed border-navy-500 bg-navy-900/60 px-6 py-12 md:items-center md:px-10 md:text-center">
          <p className="font-lcd text-label-md text-cloud-muted">
            0 open roles
          </p>
          <SectionHeading id="roles-title">
            No open roles right now.
          </SectionHeading>
          <p className="max-w-[52ch] font-mono text-body-lg text-cloud-muted">
            We’re not hiring at the moment. If you’d like to work on CodeAtlas
            when we are, send us a note about what you’d want to build.
          </p>
          <Button href="/contact" variant="secondary">
            Get in touch
          </Button>
        </div>
      </LandingSection>

      <FinalCta index={3} />
    </>
  );
}
