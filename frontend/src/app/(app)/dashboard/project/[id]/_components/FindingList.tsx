'use client';

import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FindingRow } from '@/components/ui/FindingRow';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { Severity } from '@/components/ui/SeverityBadge';
import { cn, focusRing } from '@/lib/cn';
import { bySeverity, type Flaw, type FindingGroup } from '@/lib/report';
import { CheckCircle2, TriangleAlert } from 'lucide-react';

const SEVERITIES: Severity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const severityLabel: Record<Severity, string> = {
  CRITICAL: 'Critical',
  HIGH: 'High',
  MEDIUM: 'Medium',
  LOW: 'Low',
};
type Sort = 'severity' | 'file' | 'title';

const emptyCopy: Record<FindingGroup, { title: string; body: string }> = {
  security: {
    title: 'No security flaws found',
    body: 'Nothing in this scan points to an exploitable flaw.',
  },
  missing: {
    title: 'Nothing flagged',
    body: 'Every flow we checked showed evidence of the handling we looked for.',
  },
  hygiene: {
    title: 'No hygiene notes',
    body: 'No structure or upkeep issues came up in this scan.',
  },
};

export type FeedbackState = Record<
  string,
  { status?: 'fixed' | 'not_an_issue'; vote?: 'up' | 'down' }
>;

type FindingListProps = {
  group: FindingGroup;
  flaws: Flaw[];
  fileFilter: string | null;
  onClearFile: () => void;
  onOpen: (id: string) => void;
  feedback: FeedbackState;
  /** The AI step didn't run, so an empty list means \"not checked\". */
  notChecked?: boolean;
};

/** A tab's full list: search, severity filter, sort. Rows open the flaw drawer. */
export function FindingList({
  group,
  flaws,
  fileFilter,
  onClearFile,
  onOpen,
  feedback,
  notChecked,
}: FindingListProps) {
  const [query, setQuery] = useState('');
  const [severities, setSeverities] = useState<Set<Severity>>(new Set());
  const [sort, setSort] = useState<Sort>('severity');

  const counts = useMemo(() => {
    const c: Record<Severity, number> = {
      CRITICAL: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
    };
    for (const f of flaws) c[f.severity]++;
    return c;
  }, [flaws]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = flaws.filter(
      (f) =>
        (severities.size === 0 || severities.has(f.severity)) &&
        (!fileFilter ||
          f.file === fileFilter ||
          f.evidence.some((e) => e.file === fileFilter)) &&
        (!q ||
          f.title.toLowerCase().includes(q) ||
          (f.file ?? '').toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q))
    );
    if (sort === 'file')
      return [...list].sort(
        (a, b) =>
          (a.file ?? '~').localeCompare(b.file ?? '~') ||
          (a.line ?? 0) - (b.line ?? 0)
      );
    if (sort === 'title')
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    return [...list].sort(bySeverity);
  }, [flaws, query, severities, sort, fileFilter]);

  const toggle = (s: Severity) =>
    setSeverities((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });

  const filtered =
    query.trim() !== '' || severities.size > 0 || fileFilter !== null;

  if (flaws.length === 0) {
    if (notChecked) {
      return (
        <EmptyState
          icon={TriangleAlert}
          level={2}
          title="Not checked in this scan"
          description="The AI step didn’t run, so this list is empty, not clear. Re-scan to try again."
        />
      );
    }
    return (
      <EmptyState
        icon={CheckCircle2}
        level={2}
        title={emptyCopy[group].title}
        description={emptyCopy[group].body}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Input
          label="Search findings"
          hideLabel
          type="search"
          placeholder="Search by title, file or category…"
          leadingIcon={<Search size={16} aria-hidden />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-w-0 flex-1"
        />
        <SegmentedControl<Sort>
          label="Sort by"
          size="sm"
          value={sort}
          onChange={setSort}
          options={[
            { value: 'severity', label: 'Severity' },
            { value: 'file', label: 'File' },
            { value: 'title', label: 'A–Z' },
          ]}
        />
      </div>

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter by severity"
      >
        {SEVERITIES.filter((s) => counts[s] > 0).map((s) => {
          const on = severities.has(s);
          return (
            <button
              key={s}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(s)}
              className={cn(
                'inline-flex h-8 items-center gap-2 rounded-full border px-3 font-lcd text-label-sm transition-colors duration-100 ease-out',
                on
                  ? 'border-cloud bg-cloud text-navy-800'
                  : 'border-navy-500 text-cloud-muted ui-hover:border-cloud-muted ui-hover:text-cloud',
                focusRing
              )}
            >
              {severityLabel[s]}
              <span className="tabular-nums opacity-80">{counts[s]}</span>
            </button>
          );
        })}
        {fileFilter && (
          <button
            type="button"
            onClick={onClearFile}
            className={cn(
              'inline-flex h-8 max-w-full items-center gap-2 rounded-full border border-cloud/60 px-3 font-mono text-code-sm text-cloud ui-hover:bg-navy-600',
              focusRing
            )}
          >
            <span className="truncate">In {fileFilter}</span>
            <X size={14} aria-hidden className="shrink-0" />
            <span className="sr-only">Clear file filter</span>
          </button>
        )}
        <p
          className="ml-auto font-mono text-body-sm text-cloud-muted"
          aria-live="polite"
        >
          {filtered
            ? `${visible.length} of ${flaws.length}`
            : `${flaws.length} ${flaws.length === 1 ? 'finding' : 'findings'}`}
        </p>
      </div>

      {visible.length === 0 ? (
        <Card padding="lg" className="flex flex-col items-start gap-3">
          <p className="font-mono text-body-md text-cloud-muted">
            Nothing matches these filters.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setQuery('');
              setSeverities(new Set());
              onClearFile();
            }}
          >
            Clear filters
          </Button>
        </Card>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <ul className="divide-y divide-navy-500">
            {visible.map((f) => (
              <li key={f.id}>
                <FlawRow flaw={f} onOpen={onOpen} feedback={feedback} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

export function FlawRow({
  flaw,
  onOpen,
  feedback,
}: {
  flaw: Flaw;
  onOpen: (id: string) => void;
  feedback: FeedbackState;
}) {
  const status = feedback[flaw.id]?.status;
  return (
    <FindingRow
      bare
      kind="flaw"
      severity={flaw.severity}
      title={flaw.title}
      file={flaw.file}
      line={flaw.line}
      onSelect={() => onOpen(flaw.id)}
      className={status ? 'opacity-60' : undefined}
      meta={
        status ? (
          <Badge tone={status === 'fixed' ? 'good' : 'neutral'} size="sm">
            {status === 'fixed' ? 'Marked fixed' : 'Not an issue'}
          </Badge>
        ) : undefined
      }
    />
  );
}
