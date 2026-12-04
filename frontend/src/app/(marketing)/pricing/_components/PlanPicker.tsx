'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { PlanCard } from '@/components/ui/PlanCard';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import {
  planSignUpHref,
  plans,
  YEARLY_DISCOUNT,
  type BillingPeriod,
} from '@/lib/plans';

const savePercent = Math.round(YEARLY_DISCOUNT * 100);

/** Billing toggle + the three plan cards. Pro is highlighted and holds the one lime button. */
export function PlanPicker() {
  const [period, setPeriod] = useState<BillingPeriod>('monthly');

  return (
    <div className="flex flex-col items-center gap-10 md:gap-12">
      <SegmentedControl
        label="Billing period"
        value={period}
        onChange={setPeriod}
        options={[
          { value: 'monthly', label: 'Monthly' },
          {
            value: 'yearly',
            label: (
              <>
                Yearly
                <span
                  className={
                    period === 'yearly' ? 'text-navy-800' : 'text-lime'
                  }
                >
                  save {savePercent}%
                </span>
              </>
            ),
          },
        ]}
      />

      <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3 md:items-stretch md:gap-5">
        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            period={period}
            headingLevel="h2"
            className={plan.popular ? 'md:-my-3' : undefined}
            action={
              <Button
                href={planSignUpHref(plan)}
                variant={plan.popular ? 'primary' : 'secondary'}
                fullWidth
              >
                {plan.cta}
              </Button>
            }
          />
        ))}
      </div>
    </div>
  );
}
