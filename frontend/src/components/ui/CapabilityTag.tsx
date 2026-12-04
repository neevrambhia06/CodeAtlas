import { createElement } from 'react';
import {
  Bell,
  Boxes,
  CalendarDays,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Search,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';

/** CapabilityFinding.implementationStatus from the backend. */
export type CapabilityStatus =
  | 'CONFIRMED'
  | 'PARTIALLY_IMPLEMENTED'
  | 'INFERRED'
  | 'INSUFFICIENT_EVIDENCE'
  | 'NOT_DETECTED';

/** CapabilityFinding.confidence from the backend. */
export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';

const iconRules: Array<[RegExp, LucideIcon]> = [
  [/auth|login|session|sign.?in|account/i, KeyRound],
  [/pay|billing|checkout|stripe|invoice|refund/i, CreditCard],
  [/book|calendar|schedul|reserv/i, CalendarDays],
  [/admin|dashboard|backoffice/i, LayoutDashboard],
  [/mail|email|newsletter/i, Mail],
  [/upload|file|storage|media/i, Upload],
  [/chat|messag|comment/i, MessageSquare],
  [/search|filter/i, Search],
  [/notif|alert|push/i, Bell],
];

function iconFor(name: string): LucideIcon {
  return iconRules.find(([re]) => re.test(name))?.[1] ?? Boxes;
}

function capabilityIcon(name: string) {
  return createElement(iconFor(name), {
    size: 14,
    'aria-hidden': true,
    className: 'text-cloud-muted',
  });
}

const statusText: Record<CapabilityStatus, string | null> = {
  CONFIRMED: null,
  PARTIALLY_IMPLEMENTED: 'Partial',
  INFERRED: 'Inferred',
  INSUFFICIENT_EVIDENCE: 'Unclear',
  // We can only say nothing was found, not that it's absent.
  NOT_DETECTED: 'No evidence',
};

const confidenceBars: Record<Confidence, number> = {
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

type CapabilityTagProps = {
  name: string;
  status?: CapabilityStatus;
  /** Shows a 3-step meter. */
  confidence?: Confidence;
  /** Hide the auto-picked icon. */
  plain?: boolean;
  className?: string;
};

/**
 * A detected app capability (Auth, Payments, Bookings...). Missing or
 * unclear capabilities get a dashed outline so the gap is visible at a glance.
 */
export function CapabilityTag({
  name,
  status = 'CONFIRMED',
  confidence,
  plain,
  className,
}: CapabilityTagProps) {
  const absent =
    status === 'NOT_DETECTED' || status === 'INSUFFICIENT_EVIDENCE';
  const note = statusText[status];

  return (
    <span
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 font-lcd text-label-md',
        absent
          ? 'border-dashed border-cloud-muted/50 bg-transparent text-cloud-muted'
          : 'border-navy-500 bg-navy-800 text-cloud',
        className
      )}
    >
      {!plain && capabilityIcon(name)}
      <span>{name}</span>
      {note && (
        <span
          className={cn(
            'text-label-sm',
            status === 'PARTIALLY_IMPLEMENTED'
              ? 'text-warning'
              : 'text-cloud-muted'
          )}
        >
          {note}
        </span>
      )}
      {confidence && !absent && (
        <span
          role="img"
          aria-label={`${confidence.toLowerCase()} confidence`}
          className="ml-0.5 flex items-end gap-0.5"
        >
          {[1, 2, 3].map((step) => (
            <span
              key={step}
              className={cn(
                'w-0.75 rounded-xs',
                step === 1 ? 'h-1.5' : step === 2 ? 'h-2' : 'h-2.5',
                step <= confidenceBars[confidence] ? 'bg-good' : 'bg-navy-500'
              )}
            />
          ))}
        </span>
      )}
    </span>
  );
}
