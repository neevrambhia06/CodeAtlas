'use client';

import { useMemo, useState } from 'react';
import type { Severity } from '@/components/ui/SeverityBadge';
import { cn, focusRing } from '@/lib/cn';
import type { Flaw } from '@/lib/report';
import { RailPanel } from './RailPanel';

/** Files the tree shows before "Show all". */
const FILE_CAP = 8;
const RANK: Record<Severity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};
const LABEL: Record<Severity, string> = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};
/** Same tones as SeverityBadge. */
const dot: Record<Severity, string> = {
  CRITICAL: 'bg-critical',
  HIGH: 'bg-warning',
  MEDIUM: 'bg-info',
  LOW: 'border border-cloud-muted',
};
const bar: Record<Severity, string> = {
  CRITICAL: 'bg-critical',
  HIGH: 'bg-warning',
  MEDIUM: 'bg-info',
  LOW: 'bg-cloud-muted',
};

type FileNode = {
  kind: 'file';
  name: string;
  path: string;
  severities: Severity[];
};
type DirNode = { kind: 'dir'; name: string; children: Map<string, Node> };
type Node = FileNode | DirNode;

/** Every file a finding points at (its own file and its evidence), with each finding's severity once per file. */
export function filesWithFindings(flaws: Flaw[]) {
  const byFile = new Map<string, Severity[]>();
  for (const f of flaws) {
    const files = new Set(
      [f.file, ...f.evidence.map((e) => e.file)].filter(Boolean) as string[]
    );
    for (const path of files)
      byFile.set(path, [...(byFile.get(path) ?? []), f.severity]);
  }
  for (const list of byFile.values()) list.sort((a, b) => RANK[a] - RANK[b]);
  return byFile;
}

function buildTree(byFile: Map<string, Severity[]>): DirNode {
  const root: DirNode = { kind: 'dir', name: '', children: new Map() };
  for (const [path, severities] of byFile) {
    const parts = path.split('/');
    let dir = root;
    parts.slice(0, -1).forEach((part) => {
      let next = dir.children.get(part);
      if (!next || next.kind !== 'dir') {
        next = { kind: 'dir', name: part, children: new Map() };
        dir.children.set(part, next);
      }
      dir = next;
    });
    const name = parts[parts.length - 1];
    dir.children.set(name, { kind: 'file', name, path, severities });
  }
  // Fold single-folder chains ("src/" > "payments/") into one row, like an editor does.
  const fold = (d: DirNode): DirNode => {
    for (const [key, child] of d.children) {
      if (child.kind !== 'dir') continue;
      let c = child;
      while (c.children.size === 1) {
        const only = [...c.children.values()][0];
        if (only.kind !== 'dir') break;
        c = {
          kind: 'dir',
          name: `${c.name}/${only.name}`,
          children: only.children,
        };
      }
      d.children.set(key, fold(c));
    }
    return d;
  };
  return fold(root);
}

const sortNodes = (a: Node, b: Node) =>
  Number(a.kind === 'file') - Number(b.kind === 'file') ||
  a.name.localeCompare(b.name);

type Row = { node: Node; guide: string };

/** Flatten to rows with tree guides (│ ├ └), the way `tree` prints them. */
function rows(dir: DirNode, prefix = ''): Row[] {
  const kids = [...dir.children.values()].sort(sortNodes);
  return kids.flatMap((node, i) => {
    const last = i === kids.length - 1;
    const guide = prefix + (last ? '└ ' : '├ ');
    const row: Row = { node, guide };
    return node.kind === 'dir'
      ? [row, ...rows(node, prefix + (last ? '  ' : '│ '))]
      : [row];
  });
}

function summary(severities: Severity[]) {
  const counts = new Map<Severity, number>();
  for (const s of severities) counts.set(s, (counts.get(s) ?? 0) + 1);
  const parts = [...counts].map(([s, n]) => `${n} ${LABEL[s]}`);
  return `${severities.length} ${severities.length === 1 ? 'finding' : 'findings'}: ${parts.join(', ')}`;
}

/**
 * Where the flaws live: a tree of only the files findings point at, with a
 * dot per finding and a bar for how many it has against the busiest file.
 * Choosing a file filters the findings to it. Hidden when no finding names a file.
 */
export function FlawFiles({
  flaws,
  selected,
  onSelect,
}: {
  flaws: Flaw[];
  selected: string | null;
  onSelect: (path: string | null) => void;
}) {
  const byFile = useMemo(() => filesWithFindings(flaws), [flaws]);
  const [all, setAll] = useState(false);
  // Collapsed: the FILE_CAP files with the worst findings (and the chosen file, if it's not among them).
  const shown = useMemo(() => {
    if (all || byFile.size <= FILE_CAP) return byFile;
    const ranked = [...byFile].sort(
      ([pa, a], [pb, b]) =>
        RANK[a[0]] - RANK[b[0]] || b.length - a.length || pa.localeCompare(pb)
    );
    const keep = ranked.slice(0, FILE_CAP);
    if (selected && byFile.has(selected) && !keep.some(([p]) => p === selected))
      keep.push([selected, byFile.get(selected)!]);
    return new Map(keep);
  }, [byFile, all, selected]);
  const tree = useMemo(() => rows(buildTree(shown)), [shown]);
  if (byFile.size === 0) return null;

  const max = Math.max(...[...byFile.values()].map((s) => s.length));
  const unplaced = flaws.filter(
    (f) => !f.file && !f.evidence.some((e) => e.file)
  ).length;

  return (
    <RailPanel
      title="Where the flaws live"
      meta={`${byFile.size} ${byFile.size === 1 ? 'file' : 'files'}`}
    >
      <ul
        aria-label="Files with findings"
        className="px-2 py-2 font-mono text-code-sm"
      >
        {tree.map(({ node, guide }) => {
          if (node.kind === 'dir') {
            return (
              <li
                key={`d:${guide}${node.name}`}
                className="flex min-h-8 items-center px-2 text-cloud-muted"
              >
                <span aria-hidden className="whitespace-pre text-navy-500">
                  {guide}
                </span>
                <span className="truncate">{node.name}/</span>
              </li>
            );
          }
          const active = selected === node.path;
          const top = node.severities[0];
          return (
            <li key={node.path}>
              <button
                type="button"
                onClick={() => onSelect(active ? null : node.path)}
                aria-pressed={active}
                title={node.path}
                className={cn(
                  'flex min-h-11 w-full items-center gap-2 rounded-input px-2 text-left rail:min-h-8',
                  'transition-colors duration-100 ease-out',
                  active
                    ? 'bg-navy-600 text-cloud'
                    : 'text-cloud ui-hover:bg-navy-600/60',
                  focusRing
                )}
              >
                <span aria-hidden className="whitespace-pre text-navy-500">
                  {guide}
                </span>
                <span className="min-w-0 flex-1 truncate">{node.name}</span>
                <span className="sr-only">, {summary(node.severities)}</span>
                <span aria-hidden className="flex shrink-0 items-center gap-1">
                  {node.severities.slice(0, 4).map((s, i) => (
                    <span
                      key={i}
                      className={cn('size-2 rounded-full', dot[s])}
                    />
                  ))}
                  {node.severities.length > 4 && (
                    <span className="text-cloud-muted">
                      +{node.severities.length - 4}
                    </span>
                  )}
                </span>
                <span
                  aria-hidden
                  className="h-1.5 w-12 shrink-0 overflow-hidden rounded-full bg-navy-900"
                >
                  <span
                    className={cn('block h-full rounded-full', bar[top])}
                    style={{
                      width: `${(node.severities.length / max) * 100}%`,
                    }}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {byFile.size > FILE_CAP && (
        <div className="border-t border-navy-500 px-2 py-1">
          <button
            type="button"
            onClick={() => setAll((v) => !v)}
            aria-expanded={all}
            className={cn(
              'min-h-11 rounded-full px-2 font-mono text-body-sm text-cloud-muted underline-offset-4',
              'ui-hover:text-cloud ui-hover:underline rail:min-h-8',
              focusRing
            )}
          >
            {all
              ? `Show the worst ${FILE_CAP}`
              : `Show all ${byFile.size} files`}
          </button>
        </div>
      )}
      {unplaced > 0 && (
        <p className="border-t border-navy-500 px-4 py-3 font-mono text-body-sm text-cloud-muted">
          {unplaced} {unplaced === 1 ? 'finding doesn’t' : 'findings don’t'}{' '}
          point at a file.
        </p>
      )}
    </RailPanel>
  );
}
