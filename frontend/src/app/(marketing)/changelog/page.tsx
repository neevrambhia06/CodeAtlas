import type { Metadata } from 'next';
import changelog from '@content/changelog.json';
import { Badge } from '@/components/ui/Badge';
import { TerminalCard } from '@/components/ui/TerminalCard';
import { cn, focusRing } from '@/lib/cn';
import { socialLinks } from '@/lib/site-links';
import { FinalCta } from '../_components/FinalCta';
import { LandingSection } from '../_components/LandingSection';
import { PageHero } from '../_components/PageHero';
import { SectionHeading } from '../_components/SectionHeading';

export const metadata: Metadata = {
  title: 'Changelog',
  description:
    'Every change to CodeAtlas, straight from the git history, grouped by week.',
  alternates: { canonical: '/changelog' },
};

type Commit = (typeof changelog.commits)[number];

const repoUrl = socialLinks[0].href;
const tags: Record<string, string> = changelog.tags;

const labelTone = { Added: 'good', Fixed: 'info', Changed: 'neutral' } as const;

/** Monday of the commit's week, in the commit's own calendar date. */
function weekOf(iso: string) {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const day = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    ...opts,
  });

function byWeek(commits: Commit[]) {
  const weeks = new Map<string, Commit[]>();
  for (const c of commits)
    weeks.set(weekOf(c.date), [...(weeks.get(weekOf(c.date)) ?? []), c]);
  return [...weeks];
}

export default function ChangelogPage() {
  const commits = changelog.commits;
  const weeks = byWeek(commits);
  const counts = commits.reduce<Record<string, number>>(
    (n, c) => ({ ...n, [c.label]: (n[c.label] ?? 0) + 1 }),
    {}
  );

  return (
    <>
      <PageHero
        name="Changelog"
        title="Changelog"
        lede="Every change, straight from the git history and grouped by week. Nothing here is written after the fact."
        visual={
          <TerminalCard
            title="git log --oneline"
            className="md:ml-auto md:max-w-lg"
            lines={[
              { text: '$ git log --oneline -5', tone: 'prompt' },
              ...commits.slice(0, 5).map((c) => ({
                text: `${c.hash.slice(0, 7)} ${c.type ? `${c.type}${c.scope ? `(${c.scope})` : ''}: ` : ''}${c.message}`,
                tone: 'muted' as const,
              })),
            ]}
          />
        }
      />

      <LandingSection labelledBy="log-title" index={1} name="Log" tone="deep">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading id="log-title">
            {commits.length} commits in {weeks.length}{' '}
            {weeks.length === 1 ? 'week' : 'weeks'}.
          </SectionHeading>
          <p className="font-lcd text-label-md text-cloud-muted">
            {Object.entries(counts)
              .map(([l, n]) => `${n} ${l.toLowerCase()}`)
              .join(', ')}
            {Object.keys(tags).length === 0 && '. No releases tagged yet.'}
          </p>
        </div>

        <ol className="mt-10 flex flex-col gap-12">
          {weeks.map(([week, list]) => (
            <li key={week} aria-labelledby={`week-${week}`}>
              <h3
                id={`week-${week}`}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1"
              >
                <span className="font-display text-headline-md font-bold text-cloud">
                  Week of{' '}
                  {day(week, {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
                <span className="font-lcd text-label-md text-cloud-muted">
                  {list.length} {list.length === 1 ? 'commit' : 'commits'}
                </span>
              </h3>
              {/* git log --graph: a rail with a node per commit. */}
              <ol className="relative mt-5 flex flex-col border-l border-dashed border-navy-500 pl-6 md:ml-2 md:pl-8">
                {list.map((c) => (
                  <li key={c.hash} className="relative py-3">
                    <span
                      aria-hidden
                      className={cn(
                        'absolute top-[1.375rem] -left-6 size-2.5 -translate-x-1/2 rounded-full border-2 border-navy-900 md:-left-8',
                        c.label === 'Fixed'
                          ? 'bg-info'
                          : c.label === 'Added'
                            ? 'bg-good'
                            : 'bg-cloud-muted'
                      )}
                    />
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <a
                        href={`${repoUrl}/commit/${c.hash}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Commit ${c.hash.slice(0, 7)} on GitHub`}
                        className={cn(
                          'rounded-chip border border-navy-500 bg-navy-900 px-2 py-0.5 font-mono text-code-sm text-cloud',
                          'transition-colors duration-100 ease-out ui-hover:border-cloud-muted/60',
                          focusRing
                        )}
                      >
                        {c.hash.slice(0, 7)}
                      </a>
                      <time
                        dateTime={c.date}
                        className="font-lcd text-label-md text-cloud-muted"
                      >
                        {day(c.date, {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short',
                        })}
                      </time>
                      {tags[c.hash] && (
                        <Badge tone="lime" variant="solid" size="sm">
                          {tags[c.hash]}
                        </Badge>
                      )}
                      <Badge
                        tone={labelTone[c.label as keyof typeof labelTone]}
                        variant="outline"
                        size="sm"
                      >
                        {c.label}
                      </Badge>
                      {c.scope && (
                        <span className="font-mono text-code-sm text-cloud-muted">
                          {c.scope}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 font-mono text-body-lg text-cloud first-letter:uppercase">
                      {c.message}
                    </p>
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>
      </LandingSection>

      <FinalCta index={2} />
    </>
  );
}
