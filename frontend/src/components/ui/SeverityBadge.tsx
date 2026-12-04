import { CircleAlert, Info, OctagonAlert, TriangleAlert } from 'lucide-react';
import { Badge, type BadgeTone, type BadgeVariant } from './Badge';

/** Matches GapFinding.severity from the backend (any case accepted). */
export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

const config: Record<
  Severity,
  { label: string; tone: BadgeTone; Icon: typeof Info }
> = {
  CRITICAL: { label: 'Critical', tone: 'critical', Icon: OctagonAlert },
  HIGH: { label: 'High', tone: 'warning', Icon: TriangleAlert },
  MEDIUM: { label: 'Medium', tone: 'info', Icon: CircleAlert },
  LOW: { label: 'Low', tone: 'neutral', Icon: Info },
};

export function normalizeSeverity(value: string | null | undefined): Severity {
  const upper = (value ?? '').toUpperCase();
  return upper in config ? (upper as Severity) : 'MEDIUM';
}

type SeverityBadgeProps = {
  severity: Severity | Lowercase<Severity> | string;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  /** Show the severity icon. On by default so meaning never rests on colour alone. */
  icon?: boolean;
  className?: string;
};

export function SeverityBadge({
  severity,
  variant = 'soft',
  size = 'md',
  icon = true,
  className,
}: SeverityBadgeProps) {
  const { label, tone, Icon } = config[normalizeSeverity(severity)];
  return (
    <Badge
      tone={tone}
      variant={variant}
      size={size}
      icon={icon ? <Icon /> : undefined}
      className={className}
    >
      {label}
    </Badge>
  );
}
