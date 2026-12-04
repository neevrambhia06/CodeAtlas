'use client';

import { useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { cn } from '@/lib/cn';
import { comparison, plans, type PlanId, type PlanValue } from '@/lib/plans';

function Value({ value }: { value: PlanValue }) {
  if (value === true)
    return (
      <>
        <Check size={16} aria-hidden className="inline text-good" />
        <span className="sr-only">Included</span>
      </>
    );
  if (value === false)
    return (
      <>
        <Minus size={16} aria-hidden className="inline text-cloud-muted/60" />
        <span className="sr-only">Not included</span>
      </>
    );
  return <span className="text-cloud">{value}</span>;
}

/**
 * Full plan comparison. A real table from 768px; on phones, where four
 * columns can't fit, pick a plan and read its column as a list.
 */
export function ComparisonTable() {
  const [mobilePlan, setMobilePlan] = useState<PlanId>('pro');

  return (
    <>
      <div className="hidden md:block">
        <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-card border border-navy-500 font-mono text-body-sm">
          <caption className="sr-only">Features included in each plan</caption>
          <thead>
            <tr className="bg-navy-900">
              <th
                scope="col"
                className="px-6 py-4 text-left font-lcd text-label-md font-normal text-cloud-muted"
              >
                Feature
              </th>
              {plans.map((plan) => (
                <th
                  key={plan.id}
                  scope="col"
                  className={cn(
                    'w-[18%] px-6 py-4 text-center font-lcd text-label-lg font-normal',
                    plan.popular ? 'bg-navy-700 text-lime' : 'text-cloud'
                  )}
                >
                  {plan.name}
                </th>
              ))}
            </tr>
          </thead>
          {comparison.map((group) => (
            <tbody key={group.group}>
              <tr>
                <th
                  scope="colgroup"
                  colSpan={plans.length + 1}
                  className="border-t border-navy-500 bg-navy-800 px-6 pt-6 pb-2 text-left font-lcd text-label-md font-normal text-cloud-muted"
                >
                  {group.group}
                </th>
              </tr>
              {group.rows.map((row) => (
                <tr key={row.feature} className="bg-navy-800">
                  <th
                    scope="row"
                    className="border-t border-navy-500/60 px-6 py-3.5 text-left font-normal text-cloud"
                  >
                    {row.feature}
                  </th>
                  {plans.map((plan) => (
                    <td
                      key={plan.id}
                      className={cn(
                        'border-t border-navy-500/60 px-6 py-3.5 text-center',
                        plan.popular && 'bg-navy-700'
                      )}
                    >
                      <Value value={row.values[plan.id]} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>

      <div className="md:hidden">
        <SegmentedControl
          label="Plan to show"
          size="sm"
          value={mobilePlan}
          onChange={setMobilePlan}
          options={plans.map((plan) => ({ value: plan.id, label: plan.name }))}
        />
        <div className="mt-6 flex flex-col gap-6">
          {comparison.map((group) => (
            <section key={group.group} aria-label={group.group}>
              <h3 className="font-lcd text-label-md text-cloud-muted">
                {group.group}
              </h3>
              <dl className="mt-2 divide-y divide-navy-500/60 rounded-card border border-navy-500 bg-navy-700">
                {group.rows.map((row) => (
                  <div
                    key={row.feature}
                    className="flex items-center justify-between gap-4 px-4 py-3"
                  >
                    <dt className="font-mono text-body-sm text-cloud">
                      {row.feature}
                    </dt>
                    <dd className="shrink-0 text-right font-mono text-body-sm">
                      <Value value={row.values[mobilePlan]} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
