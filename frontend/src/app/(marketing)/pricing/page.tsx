import type { Metadata } from 'next';
import { GitHubIcon } from '@/components/ui/BrandIcons';
import { Button } from '@/components/ui/Button';
import { FaqList, type FaqItem } from '@/components/ui/FaqList';
import { formatInr, plans, YEARLY_DISCOUNT } from '@/lib/plans';
import { githubSignInHref } from '@/lib/site-links';
import { RupeeWatermark } from '../_components/RupeeWatermark';
import { ComparisonTable } from './_components/ComparisonTable';
import { PlanPicker } from './_components/PlanPicker';

const priceList = plans
  .map((p) => `${p.name} ${formatInr(p.priceInr)}`)
  .join(', ');

export const metadata: Metadata = {
  title: 'Pricing',
  description: `CodeAtlas plans in INR: ${priceList} per month, or ${Math.round(YEARLY_DISCOUNT * 100)}% off billed yearly.`,
  alternates: { canonical: '/pricing' },
};

// DRAFT answers: billing isn't live, so these say only what's true today.
// The cancellation, refund and student policies need the owner's wording.
const billingFaq: FaqItem[] = [
  {
    q: 'How does billing work?',
    a: `Plans are billed in INR, monthly or yearly at ${Math.round(YEARLY_DISCOUNT * 100)}% off. Paid plans aren’t switched on yet: choosing one today creates your account and nothing is charged.`,
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Billing isn’t live yet. When it is, you’ll manage your plan from Settings, and the cancellation terms will be published here first.',
  },
  {
    q: 'Do you offer refunds?',
    a: 'Nothing is charged yet. The refund policy will be published here before paid plans open.',
  },
  {
    q: 'Is there a student discount?',
    a: 'Not at the moment. Every plan includes unlimited public repository scans.',
  },
];

export default function PricingPage() {
  return (
    <div className="container-page flex flex-col gap-24 pt-32 pb-24 md:gap-32 md:pt-40 md:pb-32">
      <section
        aria-labelledby="pricing-title"
        className="flex flex-col items-center"
      >
        <h1
          id="pricing-title"
          className="text-center font-display text-display-lg font-bold text-cloud"
        >
          Pick your plan
        </h1>
        <p className="mt-4 mb-10 max-w-[48ch] text-center font-mono text-body-lg text-cloud-muted">
          Start free on public repos. Upgrade when you need more.
        </p>
        <div className="relative w-full">
          <RupeeWatermark />
          <PlanPicker />
        </div>
      </section>

      <section aria-labelledby="compare-title">
        <h2
          id="compare-title"
          className="font-display text-display-md font-bold text-cloud"
        >
          Compare plans
        </h2>
        <p className="mt-3 mb-8 font-mono text-body-md text-cloud-muted">
          Every plan includes unlimited public repository scans.
        </p>
        <ComparisonTable />
      </section>

      <section
        aria-labelledby="billing-faq-title"
        className="grid grid-cols-1 gap-10 md:grid-cols-[1fr_2fr] md:gap-12"
      >
        <div>
          <h2
            id="billing-faq-title"
            className="font-display text-display-md font-bold text-cloud"
          >
            Billing FAQ
          </h2>
          <p className="mt-3 max-w-[32ch] font-mono text-body-md text-cloud-muted">
            Answers on plans, seats and renewals.
          </p>
        </div>
        <FaqList items={billingFaq} name="billing-faq" />
      </section>

      <section
        aria-labelledby="free-scan-title"
        className="relative isolate flex flex-col gap-6 overflow-hidden rounded-card border border-navy-500 bg-navy-700 p-6 shadow-card md:flex-row md:items-center md:justify-between md:p-10"
      >
        <div
          aria-hidden
          className="absolute inset-0 -z-10 dot-grid opacity-50 [mask-image:linear-gradient(to_left,black,transparent_70%)]"
        />
        <div>
          <h2
            id="free-scan-title"
            className="font-display text-headline-lg font-bold text-cloud"
          >
            Not sure? Scan a public repo free.
          </h2>
          <p className="mt-2 max-w-[52ch] font-mono text-body-md text-cloud-muted">
            Get a capability map and every flaw pinned to its file and line.
          </p>
        </div>
        <Button
          href={githubSignInHref}
          size="lg"
          leadingIcon={<GitHubIcon size={18} />}
        >
          Connect GitHub
        </Button>
      </section>
    </div>
  );
}
