import Link from 'next/link';
import type { MDXComponents } from 'mdx/types';
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  Callout,
  ComingSoon,
  Fix,
  Kbd,
  MdxPre,
} from '@/components/content/MdxBlocks';
import { cn, focusRing } from '@/lib/cn';
import { slugify } from '@/lib/slug';

/** The plain text of a heading, for its id (matches lib/content headingsOf). */
function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((n) =>
      typeof n === 'string' || typeof n === 'number'
        ? String(n)
        : isValidElement(n)
          ? textOf((n as ReactElement<{ children?: ReactNode }>).props.children)
          : ''
    )
    .join('');
}

const link = cn(
  'rounded-sm text-cloud underline decoration-lime/60 underline-offset-4 ui-hover:decoration-lime',
  focusRing
);

/**
 * How MDX in /content renders: the site's type scale and tokens, headings
 * with ids for the table of contents, fenced code as CodeBlock with copy.
 * Also available in every MDX file: <Callout>, <ComingSoon />, <Fix>, <Kbd>.
 */
const components: MDXComponents = {
  h2: ({ children }) => (
    <h2
      id={slugify(textOf(children))}
      className="mt-14 mb-4 scroll-mt-28 font-display text-headline-lg font-bold text-balance text-cloud first:mt-0"
    >
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3
      id={slugify(textOf(children))}
      className="mt-10 mb-3 scroll-mt-28 font-display text-headline-md font-bold text-cloud"
    >
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="my-4 font-mono text-body-lg text-cloud-muted">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="font-bold text-cloud">{children}</strong>
  ),
  em: ({ children }) => <em className="text-cloud">{children}</em>,
  a: ({ href = '', children }) =>
    href.startsWith('/') || href.startsWith('#') ? (
      <Link href={href} className={link}>
        {children}
      </Link>
    ) : (
      <a href={href} className={link} target="_blank" rel="noreferrer">
        {children}
      </a>
    ),
  ul: ({ children }) => (
    <ul className="my-4 flex list-disc flex-col gap-2 pl-5 font-mono text-body-lg text-cloud-muted marker:text-cloud-muted">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="my-4 flex list-decimal flex-col gap-2 pl-5 font-mono text-body-lg text-cloud-muted marker:font-lcd marker:text-cloud">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-1 [&>p]:my-0">{children}</li>,
  code: ({ children }) => (
    <code className="rounded-chip border border-navy-500 bg-navy-900 px-1.5 py-0.5 font-mono text-code-sm text-cloud">
      {children}
    </code>
  ),
  pre: MdxPre,
  blockquote: ({ children }) => <Callout>{children}</Callout>,
  hr: () => <hr className="my-12 border-navy-500" />,
  table: ({ children }) => (
    <div
      role="region"
      aria-label="Table"
      tabIndex={0}
      className={cn(
        'my-6 overflow-x-auto rounded-card border border-navy-500',
        focusRing
      )}
    >
      <table className="w-full min-w-[32rem] border-collapse font-mono text-body-md">
        {children}
      </table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border-b border-navy-500 bg-navy-700 px-4 py-3 text-left font-lcd text-label-sm font-normal text-cloud">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border-b border-navy-500 px-4 py-3 align-top text-cloud-muted">
      {children}
    </td>
  ),
  Callout,
  ComingSoon,
  Fix,
  Kbd,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
