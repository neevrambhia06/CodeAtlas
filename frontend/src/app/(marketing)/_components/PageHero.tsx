import type { ReactNode } from 'react';
import { Contours } from '@/components/ui/Contours';
import { LandingSection, Waypoint } from './LandingSection';

/**
 * The hero band every marketing subpage opens with: H1 and a one-line
 * lede on the left, one visual on the right, contours behind the visual
 * side, the route line starting at the H1 (SEC 00). Leaves room for the
 * floating navbar.
 */
export function PageHero({
  name,
  title,
  lede,
  visual,
  children,
}: {
  /** For the SEC label, e.g. "Features". */
  name: string;
  title: ReactNode;
  lede: ReactNode;
  visual?: ReactNode;
  /** Actions under the lede. */
  children?: ReactNode;
}) {
  return (
    <LandingSection
      labelledBy="page-title"
      index={0}
      name={name}
      className="pt-20 md:pt-24"
      backdrop={
        <Contours className="[mask-image:linear-gradient(to_bottom,transparent_35%,black_85%)] md:[mask-image:linear-gradient(to_right,transparent_40%,black_80%)]" />
      }
    >
      <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2 md:gap-12">
        <div className="min-w-0">
          <h1
            id="page-title"
            className="relative max-w-[18ch] font-display text-display-md font-bold text-balance text-cloud lg:text-display-lg"
          >
            <Waypoint />
            {title}
          </h1>
          <p className="mt-4 max-w-[52ch] font-mono text-body-lg text-cloud-muted">
            {lede}
          </p>
          {children && (
            <div className="mt-8 flex flex-wrap gap-3">{children}</div>
          )}
        </div>
        {visual && <div className="min-w-0">{visual}</div>}
      </div>
    </LandingSection>
  );
}
