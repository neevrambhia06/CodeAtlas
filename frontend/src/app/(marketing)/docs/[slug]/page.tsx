import type { Metadata } from 'next';
import {
  ContentHero,
  Disclosure,
  PrevNext,
} from '@/components/content/ContentPage';
import { ContentSearch } from '@/components/content/ContentSearch';
import { OnThisPage } from '@/components/content/OnThisPage';
import {
  DOC_SLUGS,
  docList,
  headingsOf,
  loadDoc,
  readingMinutes,
  readRaw,
  searchIndex,
} from '@/lib/content';
import { FinalCta } from '../../_components/FinalCta';
import { DocsNav } from '../_components/DocsNav';

export const dynamicParams = false;

export function generateStaticParams() {
  return DOC_SLUGS.map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { meta } = await loadDoc(slug);
  return {
    title: `${meta.title} · Docs`,
    description: meta.description,
    alternates: { canonical: `/docs/${slug}` },
  };
}

export default async function DocPage({ params }: Props) {
  const { slug } = await params;
  const [{ Content, meta }, raw, docs, index] = await Promise.all([
    loadDoc(slug),
    readRaw('docs', slug),
    docList(),
    searchIndex(),
  ]);
  const headings = headingsOf(raw);
  const at = docs.findIndex((d) => d.slug === slug);
  const prev = docs[at - 1];
  const next = docs[at + 1];

  return (
    <>
      <ContentHero
        section="Docs"
        sectionHref="/docs"
        title={meta.title}
        lede={meta.description}
        facts={[`docs/${slug}.mdx`, `${readingMinutes(raw)} min read`]}
        aside={<ContentSearch entries={index} />}
      />

      <div className="container-page grid grid-cols-1 gap-8 pt-8 pb-20 rail:grid-cols-[14rem_minmax(0,1fr)] rail:gap-12 xl:grid-cols-[14rem_minmax(0,1fr)_13rem]">
        <div className="hidden rail:block">
          <div className="sticky top-28">
            <DocsNav docs={docs} current={slug} />
          </div>
        </div>

        <Disclosure summary="All docs" className="rail:hidden">
          <DocsNav docs={docs} current={slug} />
        </Disclosure>

        <article className="min-w-0 max-w-[72ch]">
          {headings.length > 1 && (
            <Disclosure summary="On this page" className="mb-10 xl:hidden">
              <OnThisPage headings={headings} showTitle={false} />
            </Disclosure>
          )}
          <Content />
          <PrevNext
            prev={prev && { href: `/docs/${prev.slug}`, title: prev.title }}
            next={next && { href: `/docs/${next.slug}`, title: next.title }}
          />
        </article>

        <div className="hidden xl:block">
          <div className="sticky top-28">
            <OnThisPage headings={headings} />
          </div>
        </div>
      </div>

      <FinalCta index={1} />
    </>
  );
}
