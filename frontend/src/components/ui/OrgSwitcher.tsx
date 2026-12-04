import { cn } from '@/lib/cn';

type OrgSwitcherProps = {
  /** Workspace name. The backend has no organization names yet. */
  name: string;
  className?: string;
};

/**
 * The active organization, in the top bar. Every account belongs to exactly
 * one workspace today, so this is a label, not a menu: a dropdown with one
 * entry would promise a choice that doesn't exist. When organizations ship
 * (flags.orgs) it becomes a Dropdown listing them, with the same chip as
 * its trigger.
 */
export function OrgSwitcher({ name, className }: OrgSwitcherProps) {
  return (
    <div
      className={cn(
        'flex h-9 min-w-0 items-center gap-2 rounded-input border border-navy-500 bg-navy-700 pr-3 pl-1.5',
        className
      )}
    >
      <span
        aria-hidden
        className="flex size-6 shrink-0 items-center justify-center rounded-chip bg-cloud font-lcd text-label-md text-navy-800"
      >
        {name.trim().charAt(0).toUpperCase() || 'W'}
      </span>
      <span className="truncate font-lcd text-label-md text-cloud">
        <span className="sr-only">Organization: </span>
        {name}
      </span>
    </div>
  );
}
