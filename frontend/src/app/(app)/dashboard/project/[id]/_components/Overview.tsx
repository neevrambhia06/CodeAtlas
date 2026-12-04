'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Check, Route, Network, TriangleAlert } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import {
  CapabilityTag,
  type CapabilityStatus,
} from '@/components/ui/CapabilityTag';
import { cn, focusRing } from '@/lib/cn';
import type { Report } from '@/lib/report';
import { FixPlan } from './FixPlan';
import { FlawRow, type FeedbackState } from './FindingList';
import { ReportSection } from './ReportSection';

export type ReportTab =
  'overview' | 'capabilities' | 'security' | 'missing' | 'hygiene';

type OverviewProps = {
  report: Report;
  onOpen: (id: string) => void;
  onTab: (tab: ReportTab) => void;
  feedback: FeedbackState;
};

/** The report at a glance, in the design's order; each section links to its full tab. */
export function Overview({ report, onOpen, onTab, feedback }: OverviewProps) {
  const { capabilities, groups } = report;
  // The AI step didn't run: say so instead of reading as "all clear".
  const nc = Boolean(report.reasoningUnavailable);
  const notChecked = 'Not checked in this scan.';

  return (
    <div className="flex flex-col gap-10">
      <ReportSection
        title="Capabilities"
        count={capabilities.length}
        onAll={() => onTab('capabilities')}
      >
        {capabilities.length === 0 ? (
          <Empty>
            {nc ? notChecked : 'No capabilities identified in this scan.'}
          </Empty>
        ) : (
          <ul className="flex flex-wrap gap-2.5">
            {capabilities.slice(0, 10).map((c) => (
              <li key={c.id}>
                <CapabilityTag
                  name={c.name}
                  status={c.status as CapabilityStatus}
                  confidence={c.confidence}
                />
              </li>
            ))}
          </ul>
        )}
      </ReportSection>

      <ReportSection
        title="Top security flaws"
        count={groups.security.length}
        onAll={() => onTab('security')}
      >
        {groups.security.length === 0 ? (
          <Empty>{nc ? notChecked : 'No security flaws found.'}</Empty>
        ) : (
          <Card padding="none" className="overflow-hidden">
            <ul className="divide-y divide-navy-500">
              {groups.security.slice(0, 3).map((f) => (
                <li key={f.id}>
                  <FlawRow flaw={f} onOpen={onOpen} feedback={feedback} />
                </li>
              ))}
            </ul>
          </Card>
        )}
      </ReportSection>

      <ReportSection
        title="Missing logic"
        count={groups.missing.length}
        onAll={() => onTab('missing')}
      >
        {groups.missing.length === 0 ? (
          <Empty>
            {nc
              ? notChecked
              : 'Every flow we checked showed evidence of the handling we looked for.'}
          </Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {groups.missing.slice(0, 4).map((f) => (
              <li key={f.id}>
                <button
                  type="button"
                  onClick={() => onOpen(f.id)}
                  className={cn(
                    'flex h-full w-full items-start gap-3 rounded-card border border-dashed border-navy-500 bg-navy-700/60 p-5 text-left',
                    'transition-colors duration-100 ease-out ui-hover:border-warning/60 ui-hover:bg-navy-700',
                    focusRing
                  )}
                >
                  <TriangleAlert
                    size={16}
                    aria-hidden
                    className="mt-0.5 shrink-0 text-warning"
                  />
                  <span className="min-w-0">
                    <span className="block font-mono text-body-sm text-cloud">
                      {f.title}
                    </span>
                    {f.file && (
                      <span className="mt-1.5 block truncate font-mono text-code-sm text-cloud-muted">
                        {f.file}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </ReportSection>

      <ReportSection
        title="Hygiene"
        count={groups.hygiene.length}
        onAll={() => onTab('hygiene')}
      >
        {groups.hygiene.length === 0 ? (
          nc ? (
            <Empty>{notChecked}</Empty>
          ) : (
            <HygieneClean />
          )
        ) : (
          <Card padding="none" className="overflow-hidden">
            <ul className="divide-y divide-navy-500">
              {groups.hygiene.slice(0, 3).map((f) => (
                <li key={f.id}>
                  <FlawRow flaw={f} onOpen={onOpen} feedback={feedback} />
                </li>
              ))}
            </ul>
          </Card>
        )}
      </ReportSection>

      {!nc && report.flaws.length > 0 && (
        <FixPlan flaws={report.flaws} onOpen={onOpen} />
      )}

      {/* The rest of the existing report, so nothing from the old page is lost. */}
      <div className="flex flex-wrap gap-3">
        <MoreLink
          href="/dashboard/journeys"
          icon={<Route size={16} aria-hidden />}
        >
          User journeys ({report.journeyCount})
        </MoreLink>
        <MoreLink
          href="/dashboard/graph"
          icon={<Network size={16} aria-hidden />}
        >
          Architecture map
        </MoreLink>
      </div>
    </div>
  );
}

/** Hygiene with nothing to report: said plainly, so it reads as checked and clean. */
function HygieneClean() {
  return (
    <div className="flex items-center gap-4 rounded-card border border-dashed border-good/45 bg-good/5 p-5">
      <span
        aria-hidden
        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-good/50 text-good"
      >
        <Check size={20} />
      </span>
      <p className="font-mono text-body-sm text-cloud-muted">
        <span className="text-cloud">Clean: 0 hygiene notes.</span> Nothing came
        up in this scan’s architecture, performance or maintainability checks.
      </p>
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="font-mono text-body-sm text-cloud-muted">{children}</p>;
}

function MoreLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex min-h-11 items-center gap-2.5 rounded-full border border-navy-500 px-4 py-2 font-mono text-body-sm text-cloud-muted',
        'transition-colors duration-100 ease-out ui-hover:border-cloud-muted ui-hover:text-cloud print:hidden',
        focusRing
      )}
    >
      {icon}
      {children}
      <ArrowRight size={14} aria-hidden />
    </Link>
  );
}
