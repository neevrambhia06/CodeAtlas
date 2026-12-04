import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { cn, focusRing } from '@/lib/cn';
import { guideList } from '@/lib/content';
import { FinalCta } from '../_components/FinalCta';
import { LandingSection } from '../_components/LandingSection';
import { PageHero } from '../_components/PageHero';
import { SectionHeading } from '../_components/SectionHeading';

export const metadata: Metadata = {
  title: 'Guides',
  description:
    'Step-by-step fixes for the flaws CodeAtlas finds most, with before and after code for each step.',
  alternates: { canonical: '/guides' },
};

/** One step of the SQL guide: the removed line, then the added one. */
const heroFix = `def find_user(cur, uid):
    cur.execute(f"SELECT * FROM users WHERE id = {uid}")
    cur.execute("SELECT * FROM users WHERE id = %s", (uid,))
    return cur.fetchone()`;

export default async function GuidesIndex() {
  const guides = await guideList();

  return (
    <>
      <PageHero
        name="Guides"
        title="Fix it, step by step."
        lede="Each guide takes one flaw a scan finds and fixes it, with the code before and after every step."
        visual={
          <div className="md:ml-auto md:max-w-xl">
            <CodeBlock
              code={heroFix}
              filename="app/db.py"
              startLine={16}
              highlight={{ 17: 'critical', 18: 'good' }}
              wrap
              diff
              copyable={false}
            />
          </div>
        }
      />

      <LandingSection
        labelledBy="guides-list"
        index={1}
        name="Guides"
        tone="deep"
      >
        <SectionHeading id="guides-list">Pick a fix.</SectionHeading>
        <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {guides.map((g) => (
            <li key={g.slug}>
              <Link
                href={`/guides/${g.slug}`}
                className={cn(
                  'group flex h-full flex-col gap-4 rounded-card border border-navy-500 bg-navy-700 p-6',
                  'transition-colors duration-100 ease-out ui-hover:bg-navy-600',
                  focusRing
                )}
              >
                <span className="font-lcd text-label-md text-cloud-muted">
                  {g.stack}
                </span>
                <span className="font-display text-headline-lg font-bold text-balance text-cloud">
                  {g.title}
                </span>
                <span className="font-mono text-body-md text-cloud-muted">
                  {g.description}
                </span>
                <span className="mt-auto flex items-center justify-between gap-4 border-t border-navy-500 pt-4">
                  <span className="font-lcd text-label-md text-cloud">
                    {g.steps} steps, {g.minutes} min read
                  </span>
                  <span className="inline-flex items-center gap-2 font-mono text-body-md text-cloud">
                    Read guide
                    <ArrowRight
                      size={16}
                      aria-hidden
                      className="transition-transform duration-150 ease-out motion-safe:group-hover:translate-x-0.5"
                    />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 font-mono text-body-md text-cloud-muted">
          More guides are being written. Until then, every finding in a report
          says how to fix it.
        </p>
      </LandingSection>

      <FinalCta index={2} />
    </>
  );
}
