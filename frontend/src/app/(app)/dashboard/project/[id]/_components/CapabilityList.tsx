'use client';

import { useMemo, useState } from 'react';
import { Boxes, Search, TriangleAlert } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import {
  CapabilityTag,
  type CapabilityStatus,
} from '@/components/ui/CapabilityTag';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import type { Capability } from '@/lib/report';

type Sort = 'confidence' | 'name';
const RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const;
const confidenceText = {
  HIGH: 'High confidence',
  MEDIUM: 'Medium confidence',
  LOW: 'Low confidence',
} as const;

/** Every capability the scan identified, with the files that back it up. */
export function CapabilityList({
  capabilities,
  fileFilter,
  notChecked,
}: {
  capabilities: Capability[];
  fileFilter: string | null;
  /** The AI step didn't run, so an empty list means "not checked". */
  notChecked?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('confidence');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = capabilities.filter(
      (c) =>
        (!fileFilter ||
          c.files.some(
            (f) => f === fileFilter || f.endsWith(`/${fileFilter}`)
          )) &&
        (!q ||
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q))
    );
    return [...list].sort((a, b) =>
      sort === 'name'
        ? a.name.localeCompare(b.name)
        : RANK[a.confidence] - RANK[b.confidence] ||
          a.name.localeCompare(b.name)
    );
  }, [capabilities, query, sort, fileFilter]);

  if (capabilities.length === 0) {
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
        icon={Boxes}
        level={2}
        title="No capabilities identified"
        description="This scan didn’t identify product capabilities like sign-in or payments."
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Input
          label="Search capabilities"
          hideLabel
          type="search"
          placeholder="Search capabilities…"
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
            { value: 'confidence', label: 'Confidence' },
            { value: 'name', label: 'A–Z' },
          ]}
        />
      </div>
      <p className="font-mono text-body-sm text-cloud-muted" aria-live="polite">
        {visible.length === capabilities.length
          ? `${capabilities.length} capabilities`
          : `${visible.length} of ${capabilities.length}`}
      </p>
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {visible.map((c) => (
          <li key={c.id}>
            <Card padding="md" className="flex h-full flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CapabilityTag
                  name={c.name}
                  status={c.status as CapabilityStatus}
                  confidence={c.confidence}
                />
                <span className="font-mono text-code-sm text-cloud-muted">
                  {confidenceText[c.confidence]}
                </span>
              </div>
              {c.description && (
                <p className="font-mono text-body-sm text-cloud-muted">
                  {c.description}
                </p>
              )}
              {c.files.length > 0 && (
                <ul className="mt-auto flex flex-wrap gap-x-3 gap-y-1 font-mono text-code-sm text-cloud-muted/90">
                  {c.files.slice(0, 4).map((f) => (
                    <li key={f} className="max-w-full truncate" title={f}>
                      {f}
                    </li>
                  ))}
                  {c.files.length > 4 && <li>+{c.files.length - 4} more</li>}
                </ul>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
