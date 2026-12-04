'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { fetchProjectScans, isDone, type JobSummary } from '@/lib/scans';
import { RailPanel } from './RailPanel';

const WEEKS = 12;
const DAYS = WEEKS * 7;
const level = ['bg-navy-600', 'bg-lime/30', 'bg-lime/60', 'bg-lime'];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const dateLabel = (d: Date) =>
  d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

/**
 * Scan activity: one square per day for the last 12 weeks (brighter = more
 * scans), then findings per scan for the scans that report a count. The
 * bars only appear once the backend returns `finding_count` (§7b), and the
 * panel hides if the history doesn't load.
 */
export function ScanActivity({ name, jobId }: { name: string; jobId: string }) {
  const [scans, setScans] = useState<JobSummary[] | null>(null);

  useEffect(() => {
    let live = true;
    fetchProjectScans(name)
      .then((list) => live && setScans(list))
      .catch(() => live && setScans([]));
    return () => {
      live = false;
    };
  }, [name]);

  if (!scans || scans.length === 0) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const first = new Date(today);
  first.setDate(today.getDate() - (DAYS - 1));

  const perDay = new Map<string, number>();
  let inRange = 0;
  for (const s of scans) {
    if (!s.created_at) continue;
    const d = new Date(s.created_at);
    if (d < first) continue;
    inRange += 1;
    perDay.set(dayKey(d), (perDay.get(dayKey(d)) ?? 0) + 1);
  }
  const days = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(first);
    d.setDate(first.getDate() + i);
    return { date: d, count: perDay.get(dayKey(d)) ?? 0 };
  });
  const activeDays = days.filter((d) => d.count > 0).length;

  const counted = scans
    .filter((s) => isDone(s.status) && typeof s.finding_count === 'number')
    .slice(0, 12)
    .reverse();
  const maxCount = Math.max(1, ...counted.map((s) => s.finding_count!));

  return (
    <RailPanel title="Scan activity" meta="Last 12 weeks">
      <div className="flex flex-col gap-4 px-4 py-4">
        <div
          role="img"
          aria-label={`${inRange} ${inRange === 1 ? 'scan' : 'scans'} on ${activeDays} ${activeDays === 1 ? 'day' : 'days'} in the last 12 weeks`}
          className="grid grid-flow-col grid-cols-12 grid-rows-7 gap-1"
        >
          {days.map(({ date, count }) => (
            <span
              key={date.toISOString()}
              title={`${dateLabel(date)}: ${count} ${count === 1 ? 'scan' : 'scans'}`}
              className={cn(
                'aspect-square rounded-[3px]',
                level[Math.min(count, 3)]
              )}
            />
          ))}
        </div>
        <p className="flex justify-between gap-3 font-mono text-body-sm text-cloud-muted">
          <span>{dateLabel(first)}</span>
          <span>
            <span className="text-cloud">{inRange}</span>{' '}
            {inRange === 1 ? 'scan' : 'scans'}
          </span>
          <span>Today</span>
        </p>

        {counted.length >= 2 && (
          <div className="flex flex-col gap-2 border-t border-navy-500 pt-4">
            <p className="flex justify-between gap-3 font-mono text-body-sm text-cloud-muted">
              <span>Findings per scan</span>
              <span>
                {counted[0].finding_count} →{' '}
                <span className="text-cloud">
                  {counted[counted.length - 1].finding_count}
                </span>
              </span>
            </p>
            <div
              role="img"
              aria-label={`Findings in the last ${counted.length} scans, oldest first: ${counted.map((s) => s.finding_count).join(', ')}`}
              className="flex h-14 items-end gap-1.5"
            >
              {counted.map((s) => (
                <span
                  key={s.job_id}
                  title={`${s.created_at ? dateLabel(new Date(s.created_at)) : 'Scan'}: ${s.finding_count} findings`}
                  className={cn(
                    'min-h-0.5 flex-1 rounded-t-[3px]',
                    s.job_id === jobId ? 'bg-lime' : 'bg-cloud-muted/40'
                  )}
                  style={{ height: `${(s.finding_count! / maxCount) * 100}%` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </RailPanel>
  );
}
