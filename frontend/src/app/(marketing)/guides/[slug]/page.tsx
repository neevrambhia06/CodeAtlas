import type { Metadata } from 'next';
import {
  ContentHero,
  Disclosure,
  PrevNext,
} from '@/components/content/ContentPage';
import { OnThisPage } from '@/components/content/OnThisPage';
import {
  guideList,
  headingsOf,
  loadGuide,
  readingMinutes,
  readRaw,
} from '@/lib/content';
import { FinalCta } from '../../_components/FinalCta';

export const dynamicParams = false;

/** Published guides only: drafts get no page. */
export async function generateStaticParams() {
  return (await guideList()).map((g) => ({ slug: g.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { meta } = await loadGuide(slug);
  return {
    title: `${meta.title} · Guides`,
    description: meta.description,
    alternates: { canonical: `/guides/${slug}` },
  };
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const [{ Content, meta }, raw, guides] = await Promise.all([
    loadGuide(slug),
    readRaw('guides', slug),
    guideList(),
  ]);
  // A guide's steps are its ## headings.
  const steps = headingsOf(raw).filter((h) => h.depth === 2);
  const at = guides.findIndex((g) => g.slug === slug);
  const prev = guides[at - 1];
  const next = guides[at + 1];

  return (
    <>
      <ContentHero
        section="Guides"
        sectionHref="/guides"
        title={meta.title}
        lede={meta.description}
        facts={[
          meta.stack,
          `${steps.length} steps`,
          `${readingMinutes(raw)} min read`,
        ]}
      />

      <div className="container-page grid grid-cols-1 gap-8 pt-8 pb-20 xl:grid-cols-[minmax(0,1fr)_15rem] xl:gap-16">
        <article className="guide-steps min-w-0 max-w-[72ch]">
          <Disclosure summary="Steps" className="mb-10 xl:hidden">
            <OnThisPage headings={steps} title="Steps" showTitle={false} />
          </Disclosure>
          <Content />
          <PrevNext
            prev={prev && { href: `/guides/${prev.slug}`, title: prev.title }}
            next={next && { href: `/guides/${next.slug}`, title: next.title }}
          />
        </article>
        <div className="hidden xl:block">
          <div className="sticky top-28">
            <OnThisPage headings={steps} title="Steps" />
          </div>
        </div>
      </div>

      <FinalCta index={1} />
    </>
  );
}
