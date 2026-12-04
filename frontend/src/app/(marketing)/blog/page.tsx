import type { Metadata } from 'next';
import Link from 'next/link';
import { ContourCover } from '@/components/content/ContourCover';
import { SignupPlaceholder } from '@/components/content/SignupPlaceholder';
import { cn, focusRing } from '@/lib/cn';
import { postDate, postList } from '@/lib/content';
import { FinalCta } from '../_components/FinalCta';
import { LandingSection } from '../_components/LandingSection';
import { PageHero } from '../_components/PageHero';
import { SectionHeading } from '../_components/SectionHeading';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Notes from building CodeAtlas: how scans work, what they find, and how to fix it.',
  alternates: { canonical: '/blog' },
};

export default async function BlogIndex() {
  const posts = await postList();

  return (
    <>
      <PageHero
        name="Blog"
        title="Blog"
        lede="Notes from building CodeAtlas: how scans work, what they find, and how to fix it."
        visual={
          <div className="overflow-hidden rounded-card border border-navy-500 md:ml-auto md:max-w-lg">
            <ContourCover seed="codeatlas-blog" />
          </div>
        }
      />

      <LandingSection
        labelledBy="posts-title"
        index={1}
        name="Posts"
        tone="deep"
      >
        {posts.length === 0 ? (
          <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2">
            <div>
              <p className="font-lcd text-label-md text-cloud-muted">0 posts</p>
              <SectionHeading id="posts-title" className="mt-3">
                First posts coming soon.
              </SectionHeading>
              <p className="mt-4 max-w-[52ch] font-mono text-body-lg text-cloud-muted">
                We’re writing up how CodeAtlas reads a codebase and checks its
                own findings. Until then, the{' '}
                <Link
                  href="/guides"
                  className={cn(
                    'rounded-sm text-cloud underline decoration-lime/60 underline-offset-4 ui-hover:decoration-lime',
                    focusRing
                  )}
                >
                  guides
                </Link>{' '}
                show how to fix what a scan finds.
              </p>
              <div className="mt-8">
                <SignupPlaceholder />
              </div>
            </div>
            {/* An empty map: no route drawn yet. */}
            <div
              aria-hidden
              className="relative overflow-hidden rounded-card border border-dashed border-navy-500"
            >
              <ContourCover seed="first-post" className="opacity-60" />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="rounded-full border border-navy-500 bg-navy-900/90 px-4 py-2 font-lcd text-label-md text-cloud-muted">
                  Nothing mapped here yet
                </span>
              </span>
            </div>
          </div>
        ) : (
          <>
            <SectionHeading id="posts-title">Latest posts.</SectionHeading>
            <ul className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/blog/${p.slug}`}
                    className={cn(
                      'flex h-full flex-col overflow-hidden rounded-card border border-navy-500 bg-navy-700',
                      'transition-colors duration-100 ease-out ui-hover:bg-navy-600',
                      focusRing
                    )}
                  >
                    <ContourCover seed={p.slug} />
                    <span className="flex flex-1 flex-col gap-3 p-5">
                      <span className="flex flex-wrap items-center gap-2 font-lcd text-label-sm text-cloud-muted">
                        <time dateTime={p.date}>{postDate(p.date)}</time>,{' '}
                        {p.minutes} min read
                      </span>
                      <span className="font-display text-headline-md font-bold text-cloud">
                        {p.title}
                      </span>
                      <span className="font-mono text-body-md text-cloud-muted">
                        {p.description}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </LandingSection>

      <FinalCta index={2} />
    </>
  );
}
