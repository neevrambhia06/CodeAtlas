/**
 * Plans and prices: the one source for the landing pricing teaser and the
 * pricing page (cards, comparison table). Prices are in INR, before tax.
 *
 * Billing isn't built yet (flags.billing), so choosing a plan sends people
 * to sign up with ?plan=<id>; nothing is charged.
 */
export type PlanId = 'plus' | 'pro' | 'max';
export type BillingPeriod = 'monthly' | 'yearly';

export type Plan = {
  id: PlanId;
  name: string;
  /** Who it's for, under the name. */
  audience: string;
  /** Whole rupees per month on monthly billing. */
  priceInr: number;
  /** Card bullets, most important first. The landing teaser shows the first three. */
  highlights: string[];
  /** Button label on the pricing page. */
  cta: string;
  /** Marked "Most popular" and highlighted. One plan at most. */
  popular?: boolean;
};

/** Yearly billing takes 20% off. */
export const YEARLY_DISCOUNT = 0.2;

export const plans: Plan[] = [
  {
    id: 'plus',
    name: 'Plus',
    audience: 'For solo devs',
    priceInr: 399,
    highlights: [
      '5 private repos',
      '20 scans a month',
      'Capabilities and security flaws',
      'Health scores',
    ],
    cta: 'Start with Plus',
  },
  {
    id: 'pro',
    name: 'Pro',
    audience: 'For startups',
    priceInr: 999,
    highlights: [
      '25 private repos',
      'Unlimited scans',
      'Missing-logic checks',
      'Scan history',
      'PDF export',
      'Organization with 3 seats',
    ],
    cta: 'Go Pro',
    popular: true,
  },
  {
    id: 'max',
    name: 'Max',
    audience: 'For agencies',
    priceInr: 2499,
    highlights: [
      'Unlimited repos',
      'Priority scans',
      '10 seats',
      'Client-ready branded reports',
      'API access',
      'Priority support',
    ],
    cta: 'Get Max',
  },
];

/** A cell in the comparison table: included or not, or a value like "25". */
export type PlanValue = boolean | string;

export type ComparisonGroup = {
  group: string;
  rows: { feature: string; values: Record<PlanId, PlanValue> }[];
};

export const comparison: ComparisonGroup[] = [
  {
    group: 'Scanning',
    rows: [
      {
        feature: 'Public repositories',
        values: { plus: true, pro: true, max: true },
      },
      {
        feature: 'Private repositories',
        values: { plus: '5', pro: '25', max: 'Unlimited' },
      },
      {
        feature: 'Monthly scans',
        values: { plus: '20', pro: 'Unlimited', max: 'Unlimited, priority' },
      },
      {
        feature: 'Auto-scan on pull request',
        values: { plus: false, pro: true, max: true },
      },
    ],
  },
  {
    group: 'Reports',
    rows: [
      {
        feature: 'Capabilities and security flaws',
        values: { plus: true, pro: true, max: true },
      },
      {
        feature: '0–100 health scores',
        values: { plus: true, pro: true, max: true },
      },
      {
        feature: 'Missing-logic checks',
        values: { plus: false, pro: true, max: true },
      },
      {
        feature: 'Scan history and PDF export',
        values: { plus: false, pro: true, max: true },
      },
      {
        feature: 'Client-ready branded reports',
        values: { plus: false, pro: false, max: true },
      },
    ],
  },
  {
    group: 'Team',
    rows: [
      {
        feature: 'Organization seats',
        values: { plus: '1', pro: '3', max: '10' },
      },
      {
        feature: 'Role-based project access',
        values: { plus: false, pro: true, max: true },
      },
    ],
  },
  {
    group: 'Support',
    rows: [
      {
        feature: 'Email and docs support',
        values: { plus: true, pro: true, max: true },
      },
      { feature: 'API access', values: { plus: false, pro: false, max: true } },
      {
        feature: 'Priority support',
        values: { plus: false, pro: false, max: true },
      },
    ],
  },
];

// Indian digit grouping: 1,00,000 rather than 100,000.
const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** 2499 → "₹2,499"; 239880 → "₹2,39,880". */
export function formatInr(amount: number): string {
  return inr.format(amount);
}

/** Total charged once a year: 12 months less the yearly discount, in whole rupees. */
export function yearlyTotalInr(plan: Plan): number {
  return Math.round(plan.priceInr * 12 * (1 - YEARLY_DISCOUNT));
}

/** What the plan works out to per month on the given billing period. */
export function monthlyPriceInr(plan: Plan, period: BillingPeriod): number {
  return period === 'yearly'
    ? Math.round(yearlyTotalInr(plan) / 12)
    : plan.priceInr;
}

export function planSignUpHref(plan: Plan): string {
  return `/register?plan=${plan.id}`;
}
