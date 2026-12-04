import type { ReactNode } from 'react';
import { AppTopBar } from '@/components/ui/AppTopBar';
import { SectionNav } from '@/components/ui/SectionNav';
import { SkipLink } from './SkipLink';

/**
 * Everything behind login: AppTopBar, then the content area on navy with
 * the faint dot grid (strongest at the top, fading as the page scrolls).
 */
export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-navy-800 text-cloud">
      <SkipLink />
      <AppTopBar />
      <div className="relative isolate flex flex-1 flex-col">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 dot-grid [mask-image:linear-gradient(to_bottom,black_0,rgb(0_0_0/0.35)_720px)]"
        />
        <SectionNav />
        <main
          id="main"
          tabIndex={-1}
          className="flex flex-1 flex-col outline-none"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
