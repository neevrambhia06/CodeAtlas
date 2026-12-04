import type { Metadata } from 'next';
import { ContentHero } from '@/components/content/ContentPage';
import { ContourCover } from '@/components/content/ContourCover';
import { Badge } from '@/components/ui/Badge';
import {
  loadPost,
  postDate,
  postList,
  readingMinutes,
  readRaw,
} from '@/lib/content';
import { FinalCta } from '../../_components/FinalCta';

export const dynamicParams = false;

/** Published posts; drafts too in development, so a post can be previewed. */
export async function generateStaticParams() {
  const posts = await postList({
    drafts: process.env.NODE_ENV === 'development',
  });
  return posts.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { meta } = await loadPost(slug);
  return {
    title: `${meta.title} · Blog`,
    description: meta.description,
    alternates: { canonical: `/blog/${slug}` },
    robots: meta.draft ? { index: false } : undefined,
  };
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const [{ Content, meta }, raw] = await Promise.all([
    loadPost(slug),
    readRaw('blog', slug),
  ]);

  return (
    <>
      <ContentHero
        section="Blog"
        sectionHref="/blog"
        title={meta.title}
        lede={meta.description}
        facts={[postDate(meta.date), `${readingMinutes(raw)} min read`]}
      />

      <div className="container-page pt-8 pb-20">
        <article className="mx-auto max-w-[72ch]">
          <div className="overflow-hidden rounded-card border border-navy-500">
            <ContourCover seed={slug} />
          </div>
          <div className="mt-6 mb-10 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2.5 rounded-full border border-navy-500 bg-navy-700 py-1 pr-4 pl-1">
              <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-full bg-navy-900 font-lcd text-label-sm text-cloud"
              >
                {initials(meta.author.name)}
              </span>
              <span className="font-mono text-body-sm text-cloud">
                {meta.author.name}
                {meta.author.role && (
                  <span className="text-cloud-muted">, {meta.author.role}</span>
                )}
              </span>
            </span>
            {meta.draft && (
              <Badge tone="warning" variant="outline" size="sm">
                Draft, only visible in development
              </Badge>
            )}
          </div>
          <Content />
        </article>
      </div>

      <FinalCta index={1} />
    </>
  );
}
