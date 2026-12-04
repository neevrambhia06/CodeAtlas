import Link from 'next/link';
import { cn, focusRing } from '@/lib/cn';

/** The docs sidebar: every page, in reading order, with the current one marked. */
export function DocsNav({
  docs,
  current,
}: {
  docs: { slug: string; title: string }[];
  current?: string;
}) {
  return (
    <nav aria-label="Docs">
      <p className="font-lcd text-label-md text-cloud">Docs</p>
      <ul className="mt-3 flex flex-col gap-0.5">
        {docs.map((d) => {
          const on = d.slug === current;
          return (
            <li key={d.slug}>
              <Link
                href={`/docs/${d.slug}`}
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'flex min-h-10 items-center gap-2.5 rounded-input px-3 font-mono text-body-md transition-colors duration-100 ease-out',
                  on
                    ? 'bg-navy-600 text-cloud'
                    : 'text-cloud-muted ui-hover:bg-navy-600/60 ui-hover:text-cloud',
                  focusRing
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    on ? 'bg-lime' : 'bg-navy-500'
                  )}
                />
                {d.title}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 font-lcd text-label-md text-cloud">More</p>
      <ul className="mt-3 flex flex-col gap-0.5">
        {[{ href: '/guides', label: 'Guides' }].map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className={cn(
                'flex min-h-10 items-center rounded-input px-3 pl-7 font-mono text-body-md text-cloud-muted transition-colors duration-100 ease-out ui-hover:bg-navy-600/60 ui-hover:text-cloud',
                focusRing
              )}
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
