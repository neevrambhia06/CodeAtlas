import { Button } from '@/components/ui/Button';
import { Contours } from '@/components/ui/Contours';
import { PlanCard } from '@/components/ui/PlanCard';
import { plans } from '@/lib/plans';
import { LandingSection } from './LandingSection';
import { RupeeWatermark } from './RupeeWatermark';
import { SectionHeading } from './SectionHeading';

export function PricingTeaser() {
  return (
    <LandingSection
      id="pricing"
      labelledBy="pricing-title"
      index={5}
      name="Pricing"
      backdrop={
        // Contours fade out toward the heading and the note under the cards.
        <Contours className="[mask-image:radial-gradient(ellipse_70%_55%_at_60%_60%,black_30%,transparent_75%)]" />
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading id="pricing-title">Pricing.</SectionHeading>
        <Button href="/pricing" variant="link" size="lg">
          Compare plans
        </Button>
      </div>

      <div className="relative mt-10 md:mt-12">
        <RupeeWatermark />
        {/* Soft light behind the popular plan. */}
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 hidden size-[30rem] -translate-1/2 rounded-full bg-radial from-lime/10 to-transparent to-70% md:block"
        />
        <div className="relative grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} maxHighlights={3} />
          ))}
        </div>
      </div>
      <p className="relative mt-5 font-mono text-body-sm text-cloud-muted">
        Prices in INR, billed monthly.
      </p>
    </LandingSection>
  );
}
