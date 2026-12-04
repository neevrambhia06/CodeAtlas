'use client';

import { useEffect, useState } from 'react';
import { parseApiDate } from '@/lib/time';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** Deterministic "2 Dec 2026" (UTC) so server and client render the same text. */
function absolute(date: Date) {
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function relative(date: Date, now: number) {
  const seconds = Math.round((now - date.getTime()) / 1000);
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return absolute(date);
}

/**
 * "2h ago", rendered after mount. The server (and first client paint)
 * shows the absolute date, which avoids hydration mismatches.
 */
export function RelativeTime({
  date,
  className,
}: {
  date: string | Date;
  className?: string;
}) {
  const parsed = parseApiDate(date) ?? new Date(NaN);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  if (Number.isNaN(parsed.getTime())) return null;

  return (
    <time
      dateTime={parsed.toISOString()}
      title={absolute(parsed)}
      className={className}
    >
      {now === null ? absolute(parsed) : relative(parsed, now)}
    </time>
  );
}
