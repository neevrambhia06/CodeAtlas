import type { ReactNode } from 'react';
import {
  Boxes,
  Gauge,
  ListX,
  Route,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { PointerGlow } from '@/components/ui/PointerGlow';
import { ScoreRing } from '@/components/ui/ScoreRing';
import { cn } from '@/lib/cn';
import { demoReport } from '@/lib/demo-report';
import { flags } from '@/lib/flags';
import { LandingSection } from './LandingSection';
import {
  JourneyPanel,
  MiniMap,
  MissingLogicVisual,
  SecurityVisual,
} from './visuals';
import { SectionHeading } from './SectionHeading';

function FeatureCard({
  icon: Icon,
  title,
  description,
  glow = false,
  className,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  /** A soft light behind the card, for the lead card. */
  glow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('relative min-w-0', className)}>
      {glow && (
        <span
          aria-hidden
          className="pointer-events-none absolute -inset-10 -z-10 rounded-full bg-radial from-navy-600 to-transparent to-70%"
        />
      )}
      <Card
        padding="lg"
        className="group/glow relative flex h-full min-w-0 flex-col justify-between gap-7"
      >
        <PointerGlow />
        <CardHeader
          title={
            <span className="flex items-center gap-2.5">
              <Icon
                size={18}
                aria-hidden
                className="shrink-0 text-cloud-muted"
              />
              {title}
            </span>
          }
          description={
            <span className="block max-w-[52ch] font-mono">{description}</span>
          }
        />
        <div className="flex flex-1 flex-col justify-end gap-4">{children}</div>
      </Card>
    </div>
  );
}

export function Features() {
  return (
    <LandingSection
      id="features"
      labelledBy="features-title"
      index={2}
      name="Features"
      tone="deep"
    >
      <SectionHeading id="features-title">
        Everything your code isn’t telling you.
      </SectionHeading>

      <div className="mt-10 grid grid-cols-1 gap-4 md:mt-12 md:gap-5 lg:grid-cols-12">
        <FeatureCard
          icon={Boxes}
          title="Capabilities"
          description="See what your app actually does at a glance, across routes, background workers and third-party hooks."
          glow
          className="lg:col-span-7"
        >
          <MiniMap />
        </FeatureCard>

        <FeatureCard
          icon={ShieldAlert}
          title="Security flaws"
          description="Injection, broken auth and leaked secrets, each pinned to its file and line."
          className="lg:col-span-5"
        >
          <SecurityVisual />
        </FeatureCard>

        <FeatureCard
          icon={ListX}
          title="Missing logic"
          description="Flows that start but never finish, like a cancellation that never refunds."
          className="lg:col-span-5"
        >
          <MissingLogicVisual />
        </FeatureCard>

        {flags.scores ? (
          <FeatureCard
            icon={Gauge}
            title="Health scores"
            description="Security, completeness and maintainability, each scored from 0 to 100."
            className="lg:col-span-7"
          >
            <div className="flex flex-wrap gap-8">
              <ScoreRing
                value={demoReport.scores.security}
                label="Security"
                size="sm"
              />
              <ScoreRing
                value={demoReport.scores.completeness}
                label="Completeness"
                size="sm"
              />
              <ScoreRing
                value={demoReport.scores.maintainability}
                label="Maintainability"
                size="sm"
              />
            </div>
          </FeatureCard>
        ) : (
          <FeatureCard
            icon={Route}
            title="User journeys"
            description="Follow each user flow from start to finish and see the exact step where it breaks."
            className="lg:col-span-7"
          >
            <JourneyPanel className="flex-1" />
          </FeatureCard>
        )}
      </div>
    </LandingSection>
  );
}
