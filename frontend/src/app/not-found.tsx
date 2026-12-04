import type { Metadata } from 'next';
import { MarketingLayout } from '@/components/layouts/MarketingLayout';
import { Button } from '@/components/ui/Button';
import {
  LandingSection,
  Waypoint,
} from './(marketing)/_components/LandingSection';
import { Contours } from '@/components/ui/Contours';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'This route isn’t on the map.',
  robots: { index: false },
};

/** A route that starts at a known pin and runs off the edge of the map. */
function LostRoute() {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 320 220"
      fill="none"
      className="w-full max-w-md"
    >
      <path
        d="M40 180 C 90 170, 100 120, 150 112 S 230 70, 262 44"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="stroke-lime/80"
      />
      <path
        d="M262 44 C 275 34, 290 28, 312 26"
        strokeWidth="2"
        strokeDasharray="4 7"
        strokeLinecap="round"
        className="stroke-cloud-muted/60"
      />
      <circle cx="40" cy="180" r="7" className="fill-cloud" />
      <circle
        cx="150"
        cy="112"
        r="4"
        className="fill-navy-800 stroke-lime"
        strokeWidth="2"
      />
      <circle
        cx="262"
        cy="44"
        r="20"
        strokeWidth="1.5"
        strokeDasharray="3 5"
        className="stroke-cloud-muted"
      />
      <text
        x="262"
        y="50"
        textAnchor="middle"
        className="fill-cloud font-lcd"
        style={{ fontSize: 18 }}
      >
        ?
      </text>
    </svg>
  );
}

export default function NotFound() {
  return (
    <MarketingLayout>
      <LandingSection
        labelledBy="nf-title"
        index={404}
        name="Off the map"
        className="flex flex-1 flex-col justify-center pt-20 md:pt-24"
        backdrop={
          <Contours className="[mask-image:radial-gradient(ellipse_at_70%_50%,black_25%,transparent_75%)]" />
        }
      >
        <div className="grid min-h-[60svh] grid-cols-1 items-center gap-10 md:grid-cols-2">
          <div>
            <p className="font-lcd text-score-xl text-cloud-muted">404</p>
            <h1
              id="nf-title"
              className="relative mt-2 max-w-[16ch] font-display text-display-md font-bold text-balance text-cloud lg:text-display-lg"
            >
              <Waypoint />
              This route isn’t on the map.
            </h1>
            <p className="mt-4 max-w-[48ch] font-mono text-body-lg text-cloud-muted">
              The link may be old, or the report it pointed to was deleted.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/">Back to the homepage</Button>
              <Button href="/dashboard" variant="secondary">
                Go to projects
              </Button>
              <Button href="/docs" variant="ghost">
                Read the docs
              </Button>
            </div>
          </div>
          <div className="flex justify-center md:justify-end">
            <LostRoute />
          </div>
        </div>
      </LandingSection>
    </MarketingLayout>
  );
}
