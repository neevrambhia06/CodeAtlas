import type { ReactNode } from 'react';
import { ContoursDefs } from '@/components/ui/Contours';
import { Footer } from '@/components/ui/Footer';
import { Navbar } from '@/components/ui/Navbar';
import { SkipLink } from './SkipLink';

/**
 * Public pages: floating glass navbar over the page, footer at the end.
 * The navbar is fixed and overlaps the top ~88px, so the first section of
 * a page either runs full-bleed under it (the hero photo) or starts with
 * top padding of its own (pt-32).
 */
export function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col bg-navy-800 text-cloud">
      {/* The page surface: a faint dot grid and film grain under everything. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 dot-grid opacity-40"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 grain opacity-[0.05]"
      />
      <ContoursDefs />
      <SkipLink />
      <Navbar />
      <main
        id="main"
        tabIndex={-1}
        className="flex flex-1 flex-col outline-none"
      >
        {children}
      </main>
      <Footer />
    </div>
  );
}
