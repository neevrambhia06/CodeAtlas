import type { Metadata } from 'next';
import { Ticker } from '@/components/ui/Ticker';
import { demoTicker } from '@/lib/demo-report';
import { Faq } from './_components/Faq';
import { Features } from './_components/Features';
import { FinalCta } from './_components/FinalCta';
import { Hero } from './_components/Hero';
import { AFTER_STORY_ID } from './_components/hero-story/HeroStory';
import { HowItWorks } from './_components/HowItWorks';
import { PricingTeaser } from './_components/PricingTeaser';
import { ReportPreview } from './_components/ReportPreview';
import { TrustRow } from './_components/TrustRow';

const description =
  'Connect GitHub and get a map of what your code does: capabilities, security flaws and missing logic, each pinned to the file and line.';

// The Open Graph image comes from ./opengraph-image.tsx.
export const metadata: Metadata = {
  title: { absolute: 'CodeAtlas: Scan. Understand. Ship.' },
  description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'CodeAtlas',
    title: 'CodeAtlas: Scan. Understand. Ship.',
    description,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CodeAtlas: Scan. Understand. Ship.',
    description,
  },
};

export default function LandingPage() {
  return (
    <>
      <Hero />
      {/* The hero's "Skip intro" link lands here. */}
      <div id={AFTER_STORY_ID} tabIndex={-1} className="outline-none">
        <Ticker
          items={demoTicker}
          label="Example findings from the sample report"
        />
      </div>
      <TrustRow />
      <Features />
      <HowItWorks />
      <ReportPreview />
      <PricingTeaser />
      <Faq />
      <FinalCta />
    </>
  );
}
