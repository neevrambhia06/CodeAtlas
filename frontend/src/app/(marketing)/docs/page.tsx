import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Crosshair,
  FileSearch,
  Gauge,
  HelpCircle,
  RefreshCw,
  Rocket,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { GitHubIcon } from '@/components/ui/BrandIcons';
import { ContentSearch } from '@/components/content/ContentSearch';
import { TerminalCard } from '@/components/ui/TerminalCard';
import { cn, focusRing } from '@/lib/cn';
import { docList, guideList, searchIndex, type DocSlug } from '@/lib/content';
import { FinalCta } from '../_components/FinalCta';
import { LandingSection } from '../_components/LandingSection';
import { PageHero } from '../_components/PageHero';
import { SectionHeading } from '../_components/SectionHeading';

export const metadata: Metadata = {
  title: 'Docs',
  description:
    'How to scan a repository with CodeAtlas, read the report, judge severity and check the evidence behind every finding.',
  alternates: { canonical: '/docs' },
};

const icons: Record<DocSlug, LucideIcon | typeof GitHubIcon> = {
  'getting-started': Rocket,
  'connecting-github': GitHubIcon,
  'reading-a-report': FileSearch,
  'severity-levels': Gauge,
  'finding-evidence': Crosshair,
  're-scanning': RefreshCw,
  'organizations-and-roles': Users,
  faq: HelpCircle,
};

const card = cn(
  'group flex h-full flex-col gap-3 rounded-card border border-navy-500 bg-navy-700 p-5',
  'transition-colors duration-100 ease-out ui-hover:bg-navy-600',
  focusRing
);

export default async function DocsIndex() {
  const [docs, guides, index] = await Promise.all([
    docList(),
    guideList(),
    searchIndex(),
  ]);
  const tree = [
    { text: '$ tree docs/', tone: 'prompt' as const },
    { text: 'docs/', tone: 'cloud' as const },
    ...docs.map((d, i) => ({
      text: `${i === docs.length - 1 ? '└' : '├'} ${d.slug}.mdx`,
      tone: 'muted' as const,
    })),
    { text: `${docs.length} files`, tone: 'good' as const },
  ];

  return (
    <>
      <PageHero
        name="Docs"
        title="Docs"
        lede="How a scan works, what a report tells you, and how to check every finding before you act on it."
        visual={
          <TerminalCard
            title="codeatlas/docs"
            lines={tree}
            className="md:ml-auto md:max-w-md"
          />
        }
      >
        <div className="w-full max-w-md">
          <ContentSearch entries={index} />
        </div>
      </PageHero>

      <LandingSection
        labelledBy="docs-pages"
        index={1}
        name="Pages"
        tone="deep"
      >
        <SectionHeading id="docs-pages">Start with the basics.</SectionHeading>
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {docs.map((d) => {
            const Icon = icons[d.slug];
            return (
              <li key={d.slug}>
                <Link href={`/docs/${d.slug}`} className={card}>
                  <Icon size={20} aria-hidden className="text-cloud" />
                  <span className="font-display text-headline-md font-bold text-cloud">
                    {d.title}
                  </span>
                  <span className="font-mono text-body-md text-cloud-muted">
                    {d.description}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </LandingSection>

      <LandingSection labelledBy="docs-guides" index={2} name="Guides">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading id="docs-guides">
            Fix what a scan finds.
          </SectionHeading>
          <Link
            href="/guides"
            className={cn(
              'inline-flex min-h-11 items-center gap-2 rounded-full font-mono text-body-md text-cloud underline-offset-4 ui-hover:underline',
              focusRing
            )}
          >
            All guides
            <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {guides.map((g) => (
            <li key={g.slug}>
              <Link href={`/guides/${g.slug}`} className={card}>
                <BookOpen size={20} aria-hidden className="text-cloud" />
                <span className="font-display text-headline-md font-bold text-cloud">
                  {g.title}
                </span>
                <span className="font-mono text-body-md text-cloud-muted">
                  {g.description}
                </span>
                <span className="mt-auto font-lcd text-label-sm text-cloud-muted">
                  {g.steps} steps, {g.minutes} min read
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </LandingSection>

      <FinalCta index={3} />
    </>
  );
}
