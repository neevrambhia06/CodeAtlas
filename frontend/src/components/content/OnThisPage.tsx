'use client';

import { useEffect, useState } from 'react';
import { cn, focusRing } from '@/lib/cn';
import type { Heading } from '@/lib/content';

/**
 * "On this page": the page's ## and ### headings, with the one you're
 * reading marked (the last heading above the top third of the screen).
 */
export function OnThisPage({
  headings,
  title = 'On this page',
  showTitle = true,
  numbered = false,
}: {
  headings: Heading[];
  title?: string;
  /** Off inside a disclosure that already says it. */
  showTitle?: boolean;
  /** Number the ## headings 1, 2, 3… (legal pages, whose sections are numbered). */
  numbered?: boolean;
}) {
  const [active, setActive] = useState<string | null>(headings[0]?.id ?? null);

  useEffect(() => {
    const els = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;
    const update = () => {
      const line = window.innerHeight / 3;
      let current = els[0].id;
      for (const el of els)
        if (el.getBoundingClientRect().top <= line) current = el.id;
      setActive(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <nav aria-label={title}>
      {showTitle && (
        <p className="mb-3 font-lcd text-label-md text-cloud">{title}</p>
      )}
      <ul className="flex flex-col border-l border-navy-500">
        {headings.map((h, i) => {
          const on = h.id === active;
          const n = headings
            .slice(0, i + 1)
            .filter((x) => x.depth === 2).length;
          return (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                aria-current={on ? 'location' : undefined}
                className={cn(
                  '-ml-px flex min-h-9 items-center border-l-2 py-1 pr-2 font-mono text-body-sm transition-colors duration-100 ease-out',
                  h.depth === 3 ? 'pl-7' : 'pl-4',
                  on
                    ? 'border-lime text-cloud'
                    : 'border-transparent text-cloud-muted ui-hover:text-cloud',
                  focusRing
                )}
              >
                {numbered && h.depth === 2 && (
                  <span className="mr-2 font-lcd text-label-sm">{n}.</span>
                )}
                {h.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
