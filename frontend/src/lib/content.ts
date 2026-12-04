import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { MDXContent } from 'mdx/types';
import { slugify } from './slug';

/*
 * Docs and guides live as MDX in /content (edit them there). Each file
 * exports `meta`; the order of the docs sidebar and the guides list is set
 * here. A guide with `draft: true` builds nowhere and isn't listed.
 * Server only: it reads the files with node:fs.
 */

export type DocMeta = { title: string; description: string };
export type GuideMeta = {
  title: string;
  description: string;
  /** The stack it applies to, e.g. "Node.js · Express". */
  stack: string;
  draft?: boolean;
};

export const DOC_SLUGS = [
  'getting-started',
  'connecting-github',
  'reading-a-report',
  'severity-levels',
  'finding-evidence',
  're-scanning',
  'organizations-and-roles',
  'faq',
] as const;
export type DocSlug = (typeof DOC_SLUGS)[number];

export const GUIDE_SLUGS = [
  'fix-an-unsigned-stripe-webhook',
  'stop-sql-injection-in-python',
  'add-auth-to-an-express-route',
  'read-your-first-report',
] as const;

const root = path.join(process.cwd(), 'content');

export type Heading = { depth: 2 | 3; text: string; id: string };

/** Raw MDX text, for headings, reading time and search. */
export function readRaw(
  kind: 'docs' | 'guides' | 'blog' | 'legal',
  slug: string
) {
  return readFile(path.join(root, kind, `${slug}.mdx`), 'utf8');
}

/** Everything outside code fences, imports/exports and JSX tags. */
function prose(raw: string) {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^export const \w+ = \{[\s\S]*?^\};?$/gm, ' ')
    .replace(/^(import|export)\s.*$/gm, ' ')
    .replace(/<[^>]+>/g, ' ');
}

/** ## and ### headings, in order, with the ids the MDX headings get. */
export function headingsOf(raw: string): Heading[] {
  return [...prose(raw).matchAll(/^(#{2,3})\s+(.+)$/gm)].map((m) => {
    const text = m[2].replace(/[`*_]/g, '').trim();
    return { depth: m[1].length as 2 | 3, text, id: slugify(text) };
  });
}

/** Words in the prose and code, at 220 words a minute (code reads slower, so it counts in full). */
export function readingMinutes(raw: string) {
  const words = raw
    .replace(/^export const meta[\s\S]*?^\};?$/m, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** Plain text for search: prose only, markdown stripped. */
export function plainText(raw: string) {
  return prose(raw)
    .replace(/^#+\s+/gm, '')
    .replace(/[`*_>|\[\]()#-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function loadDoc(slug: string) {
  const mod = (await import(`@content/docs/${slug}.mdx`)) as {
    default: MDXContent;
    meta: DocMeta;
  };
  return { Content: mod.default, meta: mod.meta };
}

export async function loadGuide(slug: string) {
  const mod = (await import(`@content/guides/${slug}.mdx`)) as {
    default: MDXContent;
    meta: GuideMeta;
  };
  return { Content: mod.default, meta: mod.meta };
}

export async function docList() {
  return Promise.all(
    DOC_SLUGS.map(async (slug) => ({ slug, ...(await loadDoc(slug)).meta }))
  );
}

/** Published guides only, in list order. */
export async function guideList() {
  const all = await Promise.all(
    GUIDE_SLUGS.map(async (slug) => {
      const [{ meta }, raw] = await Promise.all([
        loadGuide(slug),
        readRaw('guides', slug),
      ]);
      return {
        slug,
        ...meta,
        minutes: readingMinutes(raw),
        steps: headingsOf(raw).filter((h) => h.depth === 2).length,
      };
    })
  );
  return all.filter((g) => !g.draft);
}

export type SearchEntry = {
  /** Where it goes, with the section's anchor. */
  href: string;
  /** "Docs" or "Guides". */
  kind: string;
  page: string;
  /** The section heading, or null for the page's intro. */
  section: string | null;
  text: string;
};

/** One search entry per page section, from the raw MDX (docs and published guides). */
export async function searchIndex(): Promise<SearchEntry[]> {
  const pages = [
    ...(await docList()).map((d) => ({
      kind: 'docs' as const,
      slug: d.slug,
      title: d.title,
    })),
    ...(await guideList()).map((g) => ({
      kind: 'guides' as const,
      slug: g.slug,
      title: g.title,
    })),
  ];
  const entries = await Promise.all(
    pages.map(async ({ kind, slug, title }) => {
      const raw = await readRaw(kind, slug);
      // Split before each ## or ### heading (outside code, which prose() blanks out).
      const parts = prose(raw).split(/^(?=#{2,3}\s)/m);
      return parts.map((part) => {
        const heading =
          part
            .match(/^#{2,3}\s+(.+)$/m)?.[1]
            ?.replace(/[`*_]/g, '')
            .trim() ?? null;
        const body = heading ? part.replace(/^#{2,3}\s+.+$/m, '') : part;
        return {
          href: `/${kind}/${slug}${heading ? `#${slugify(heading)}` : ''}`,
          kind: kind === 'docs' ? 'Docs' : 'Guides',
          page: title,
          section: heading,
          text: plainText(body),
        };
      });
    })
  );
  return entries.flat().filter((e) => e.section || e.text);
}

// ── Blog ────────────────────────────────────────────────────────────────

export type PostMeta = {
  title: string;
  description: string;
  /** ISO date, e.g. "2027-01-15". */
  date: string;
  author: { name: string; role?: string };
  /** Never listed. In development a draft's own URL works, to preview it. */
  draft?: boolean;
};

export async function loadPost(slug: string) {
  const mod = (await import(`@content/blog/${slug}.mdx`)) as {
    default: MDXContent;
    meta: PostMeta;
  };
  return { Content: mod.default, meta: mod.meta };
}

/** Posts, newest first. Every .mdx in content/blog is a post; the file name is its URL. */
export async function postList({ drafts = false }: { drafts?: boolean } = {}) {
  const files = (await readdir(path.join(root, 'blog'))).filter((f) =>
    f.endsWith('.mdx')
  );
  const posts = await Promise.all(
    files.map(async (f) => {
      const slug = f.replace(/\.mdx$/, '');
      const [{ meta }, raw] = await Promise.all([
        loadPost(slug),
        readRaw('blog', slug),
      ]);
      return { slug, ...meta, minutes: readingMinutes(raw) };
    })
  );
  return posts
    .filter((p) => drafts || !p.draft)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export const postDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

// ── Legal ───────────────────────────────────────────────────────────────

export type LegalMeta = { title: string; description: string; updated: string };

export async function loadLegal(slug: 'privacy' | 'terms') {
  const mod = (await import(`@content/legal/${slug}.mdx`)) as {
    default: MDXContent;
    meta: LegalMeta;
  };
  return { Content: mod.default, meta: mod.meta };
}
