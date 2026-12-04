import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Waypoint } from './LandingSection';

/** The one heading style for landing sections: large, left-aligned, ends in a full stop, with its waypoint on the route. */
export function SectionHeading({
  id,
  children,
  className,
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <h2
      id={id}
      className={cn(
        'relative max-w-[20ch] font-display text-display-md font-bold text-balance text-cloud md:text-display-lg',
        className
      )}
    >
      <Waypoint />
      {children}
    </h2>
  );
}
