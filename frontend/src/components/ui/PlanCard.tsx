import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  formatInr,
  monthlyPriceInr,
  yearlyTotalInr,
  type BillingPeriod,
  type Plan,
} from '@/lib/plans';
import { Badge } from './Badge';

type PlanCardProps = {
  plan: Plan;
  period?: BillingPeriod;
  /** Show only the first N highlights (landing teaser). */
  maxHighlights?: number;
  /** Bottom slot, e.g. the plan's sign-up button. */
  action?: ReactNode;
  headingLevel?: 'h3' | 'h2';
  className?: string;
};

/**
 * One plan: name, who it's for, price per month in INR, highlights.
 * The popular plan gets a lime edge and glow.
 */
export function PlanCard({
  plan,
  period = 'monthly',
  maxHighlights,
  action,
  headingLevel = 'h3',
  className,
}: PlanCardProps) {
  const Heading = headingLevel;
  const highlights = maxHighlights
    ? plan.highlights.slice(0, maxHighlights)
    : plan.highlights;

  return (
    <article
      className={cn(
        'relative flex flex-col gap-6 rounded-card border bg-navy-700 p-6 md:p-7',
        plan.popular
          ? 'border-lime/45 shadow-glow-lime motion-reduce:border-lime'
          : 'border-navy-500 shadow-card',
        className
      )}
    >
      {plan.popular && (
        // A bright stretch of lime runs round the border. Static full lime edge under reduced motion.
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-px overflow-hidden rounded-[inherit] edge-mask motion-reduce:hidden"
        >
          <span className="absolute top-1/2 left-1/2 aspect-square w-[250%] -translate-1/2 bg-conic from-transparent from-55% via-lime via-75% to-transparent to-95% animate-edge-spin" />
        </span>
      )}
      <div className="flex items-start justify-between gap-4">
        <div>
          <Heading className="font-lcd text-label-lg text-cloud">
            {plan.name}
          </Heading>
          <p className="mt-1 font-mono text-body-sm text-cloud-muted">
            {plan.audience}
          </p>
        </div>
        {plan.popular && (
          <Badge tone="lime" variant="solid" size="sm">
            Most popular
          </Badge>
        )}
      </div>

      <div className="border-b border-navy-500 pb-6">
        <p className="flex items-baseline gap-1.5">
          <span
            className={cn(
              'font-lcd text-score-lg tabular-nums',
              plan.popular ? 'text-lime' : 'text-cloud'
            )}
          >
            {formatInr(monthlyPriceInr(plan, period))}
          </span>
          <span className="font-mono text-body-sm text-cloud-muted">
            /month
          </span>
        </p>
        <p className="mt-1 h-5 font-mono text-body-sm text-cloud-muted">
          {period === 'yearly'
            ? `${formatInr(yearlyTotalInr(plan))} billed yearly`
            : 'Billed monthly'}
        </p>
      </div>

      <ul className="flex flex-col gap-3">
        {highlights.map((item) => (
          <li
            key={item}
            className="flex items-start gap-2.5 font-mono text-body-sm text-cloud"
          >
            <Check
              size={16}
              aria-hidden
              className="mt-0.5 shrink-0 text-good"
            />
            {item}
          </li>
        ))}
      </ul>

      {action && <div className="mt-auto pt-2">{action}</div>}
    </article>
  );
}
