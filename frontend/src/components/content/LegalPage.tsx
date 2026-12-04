import { TriangleAlert } from 'lucide-react';
import { ContentHero, Disclosure } from '@/components/content/ContentPage';
import { OnThisPage } from '@/components/content/OnThisPage';
import { FinalCta } from '@/app/(marketing)/_components/FinalCta';
import { headingsOf, loadLegal, readRaw } from '@/lib/content';

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

/**
 * A long-form legal page from content/legal: numbered sections, a sticky
 * table of contents, the date it was last updated, and a draft warning.
 */
export async function LegalPage({ slug }: { slug: 'privacy' | 'terms' }) {
  const [{ Content, meta }, raw] = await Promise.all([
    loadLegal(slug),
    readRaw('legal', slug),
  ]);
  const sections = headingsOf(raw).filter((h) => h.depth === 2);
  const updated = longDate(meta.updated);

  return (
    <>
      <ContentHero
        section="Legal"
        title={meta.title}
        lede={meta.description}
        facts={[
          <time key="u" dateTime={meta.updated}>
            Last updated {updated}
          </time>,
          `${sections.length} sections`,
        ]}
      />

      <div className="container-page grid grid-cols-1 gap-8 pt-8 pb-20 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
        <div className="hidden lg:block">
          <div className="sticky top-28">
            <OnThisPage headings={sections} title="Contents" numbered />
          </div>
        </div>

        <article className="legal-numbered min-w-0 max-w-[72ch]">
          <div
            role="note"
            className="mb-10 flex gap-3 rounded-card border border-warning/50 bg-warning/5 px-5 py-4"
          >
            <TriangleAlert
              size={18}
              aria-hidden
              className="mt-0.5 shrink-0 text-warning"
            />
            <div>
              <p className="font-mono text-body-md font-bold text-cloud">
                Draft – needs legal review
              </p>
              <p className="mt-1 font-mono text-body-md text-cloud-muted">
                This is a starting point written from what CodeAtlas does today.
                It hasn’t been checked by a lawyer. Text in [square brackets]
                still needs filling in.
              </p>
            </div>
          </div>
          <Disclosure summary="Contents" className="mb-10 lg:hidden">
            <OnThisPage
              headings={sections}
              title="Contents"
              showTitle={false}
              numbered
            />
          </Disclosure>
          <Content />
        </article>
      </div>

      <FinalCta index={1} />
    </>
  );
}
