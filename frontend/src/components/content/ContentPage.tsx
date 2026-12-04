import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { Contours } from '@/components/ui/Contours';
import { cn, focusRing } from '@/lib/cn';
import {
  LandingSection,
  Waypoint,
} from '@/app/(marketing)/_components/LandingSection';

/**
 * The top band of a doc or guide page: breadcrumb, H1, one-line lede and
 * a row of facts in VT323 (source file, reading time). Shorter than the
 * marketing PageHero so reference text starts above the fold.
 */
export function ContentHero({
  section,
  sectionHref,
  title,
  lede,
  facts,
  aside,
}: {
  section: string;
  /** Omit when the section has no index page. */
  sectionHref?: string;
  title: string;
  lede: string;
  facts: ReactNode[];
  /** Right-hand slot, e.g. search. */
  aside?: ReactNode;
}) {
  return (
    <LandingSection
      labelledBy="page-title"
      index={0}
      name={section}
      className="pt-20 md:pt-24"
      backdrop={
        <Contours className="[mask-image:linear-gradient(to_bottom,transparent_30%,black_90%)] md:[mask-image:linear-gradient(to_right,transparent_45%,black_85%)]" />
      }
    >
      <div className="grid grid-cols-1 items-end gap-8 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 font-mono text-body-sm text-cloud-muted">
              <li>
                {sectionHref ? (
                  <Link
                    href={sectionHref}
                    className={cn(
                      'rounded-sm underline-offset-4 ui-hover:text-cloud ui-hover:underline',
                      focusRing
                    )}
                  >
                    {section}
                  </Link>
                ) : (
                  section
                )}
              </li>
              <li aria-hidden>
                <ChevronRight size={14} />
              </li>
              <li aria-current="page" className="truncate text-cloud">
                {title}
              </li>
            </ol>
          </nav>
          <h1
            id="page-title"
            className="relative mt-4 max-w-[22ch] font-display text-headline-lg font-bold text-balance text-cloud md:text-display-md"
          >
            <Waypoint />
            {title}
          </h1>
          <p className="mt-4 max-w-[60ch] font-mono text-body-lg text-cloud-muted">
            {lede}
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 font-lcd text-label-md text-cloud-muted">
            {facts.map((f, i) => (
              <li key={i} className="flex items-center gap-2">
                <svg
                  aria-hidden
                  viewBox="0 0 10 10"
                  className="size-2.5 stroke-cloud-muted"
                  strokeWidth="1.5"
                >
                  <path d="M5 0v10M0 5h10" />
                </svg>
                {f}
              </li>
            ))}
          </ul>
        </div>
        {aside && <div className="min-w-0">{aside}</div>}
      </div>
    </LandingSection>
  );
}

/** Previous and next pages, at the end of an article. */
export function PrevNext({
  prev,
  next,
}: {
  prev?: { href: string; title: string };
  next?: { href: string; title: string };
}) {
  if (!prev && !next) return null;
  const card = cn(
    'flex min-h-20 flex-col justify-center gap-1 rounded-card border border-navy-500 bg-navy-700 px-5 py-4',
    'transition-colors duration-100 ease-out ui-hover:bg-navy-600',
    focusRing
  );
  return (
    <nav
      aria-label="More pages"
      className="mt-16 grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {prev ? (
        <Link href={prev.href} className={card}>
          <span className="font-lcd text-label-sm text-cloud-muted">
            Previous
          </span>
          <span className="font-mono text-body-md text-cloud">
            {prev.title}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={next.href} className={cn(card, 'sm:text-right')}>
          <span className="font-lcd text-label-sm text-cloud-muted">Next</span>
          <span className="font-mono text-body-md text-cloud">
            {next.title}
          </span>
        </Link>
      )}
    </nav>
  );
}

/** A collapsible block for phones and tablets (the sidebar and contents on desktop). */
export function Disclosure({
  summary,
  children,
  className,
}: {
  summary: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <details
      className={cn(
        'group rounded-card border border-navy-500 bg-navy-700',
        className
      )}
    >
      <summary
        className={cn(
          'flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-card px-4 font-mono text-body-md text-cloud [&::-webkit-details-marker]:hidden',
          focusRing
        )}
      >
        {summary}
        <ChevronRight
          size={16}
          aria-hidden
          className="shrink-0 text-cloud-muted transition-transform duration-150 ease-out group-open:rotate-90"
        />
      </summary>
      <div className="border-t border-navy-500 px-4 py-4">{children}</div>
    </details>
  );
}
