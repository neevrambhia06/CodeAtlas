'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn, focusRing } from '@/lib/cn';
import { activeSection, isActivePage } from '@/lib/site-links';

/**
 * Interim: links to the pages inside the current section (the old sidebar's
 * job). Goes away as those pages merge into Projects and the Report tabs
 * (docs/ui-redesign-plan.md §3.4).
 */
export function SectionNav() {
  const pathname = usePathname() ?? '';
  const section = activeSection(pathname);
  if (!section || section.pages.length < 2) return null;

  return (
    <nav
      aria-label={`${section.label} pages`}
      className="container-page pt-6 print:hidden"
    >
      <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
        {section.pages.map((page) => {
          const active = isActivePage(pathname, page.href);
          return (
            <li key={page.href} className="shrink-0">
              <Link
                href={page.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-11 items-center rounded-full border px-4 lg:h-9 font-lcd text-label-sm transition-colors duration-100 ease-out',
                  active
                    ? 'border-navy-500 bg-navy-600 text-cloud'
                    : 'border-transparent text-cloud-muted ui-hover:bg-navy-700 ui-hover:text-cloud',
                  focusRing
                )}
              >
                {page.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
