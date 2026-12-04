'use client';

import { useCallback, useState } from 'react';
import { FileCode2, Search } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';
import { useJumpTarget, type JumpFile } from '@/lib/jump-to-file';
import {
  CommandPalette,
  modKLabel,
  useModK,
  type PaletteItem,
} from './CommandPalette';
import type { Severity } from './SeverityBadge';

const dot: Record<Severity, string> = {
  CRITICAL: 'bg-critical',
  HIGH: 'bg-warning',
  MEDIUM: 'bg-info',
  LOW: 'border border-cloud-muted',
};
const MAX_RESULTS = 60;

/** Subsequence match, scored so consecutive letters and file-name hits rank first. Null = no match. */
function score(path: string, query: string): number | null {
  if (!query) return 0;
  const p = path.toLowerCase();
  const nameStart = p.lastIndexOf('/') + 1;
  let s = 0;
  let at = -1;
  let run = 0;
  for (const ch of query.toLowerCase()) {
    const next = p.indexOf(ch, at + 1);
    if (next === -1) return null;
    run = next === at + 1 ? run + 1 : 0;
    s += 1 + run * 2 + (next >= nameStart ? 2 : 0);
    at = next;
  }
  return s;
}

function toItem(f: JumpFile): PaletteItem {
  const slash = f.path.lastIndexOf('/');
  return {
    key: f.path,
    icon: <FileCode2 size={14} aria-hidden />,
    prefix: slash > 0 ? f.path.slice(0, slash + 1) : undefined,
    label: f.path.slice(slash + 1),
    trailing: f.severities.length > 0 && (
      <span className="flex shrink-0 items-center gap-1.5">
        <span aria-hidden className="flex gap-1">
          {f.severities.slice(0, 4).map((s, j) => (
            <span key={j} className={cn('size-2 rounded-full', dot[s])} />
          ))}
        </span>
        <span className="text-cloud-muted">
          {f.severities.length}
          <span className="sr-only">
            {' '}
            {f.severities.length === 1 ? 'finding' : 'findings'}
          </span>
        </span>
      </span>
    ),
  };
}

/**
 * "Jump to file" in the top bar, with Ctrl/Cmd+K. Only there while a page
 * has files to offer (a report). Files with findings list first.
 */
export function JumpToFile() {
  const target = useJumpTarget();
  const [open, setOpen] = useState(false);
  const openPalette = useCallback(() => setOpen(true), []);
  useModK(Boolean(target), openPalette);

  const files = target?.files;
  const search = useCallback(
    (q: string) =>
      (files ?? [])
        .map((f) => ({ f, s: score(f.path, q) }))
        .filter((r): r is { f: JumpFile; s: number } => r.s !== null)
        .sort(
          (a, b) =>
            b.s - a.s ||
            b.f.severities.length - a.f.severities.length ||
            a.f.path.localeCompare(b.f.path)
        )
        .slice(0, MAX_RESULTS)
        .map((r) => toItem(r.f)),
    [files]
  );

  // Only rendered after a page registers files, so never on the server.
  if (!target || target.files.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        aria-keyshortcuts="Control+K Meta+K"
        aria-label="Jump to file"
        className={cn(
          'flex h-11 items-center gap-2.5 rounded-full border border-navy-500 bg-navy-700 text-cloud-muted',
          'transition-colors duration-100 ease-out ui-hover:bg-navy-600 ui-hover:text-cloud',
          'w-11 justify-center rail:w-auto rail:justify-start rail:pr-2 rail:pl-4',
          focusRing
        )}
      >
        <Search size={16} aria-hidden className="shrink-0" />
        <span aria-hidden className="hidden font-mono text-body-sm rail:inline">
          Jump to file
        </span>
        <kbd
          aria-hidden
          className="hidden rounded-chip border border-navy-500 bg-navy-900 px-2 py-0.5 font-mono text-code-sm text-cloud rail:inline"
        >
          {modKLabel()}
        </kbd>
      </button>
      <CommandPalette
        open={open}
        onClose={() => setOpen(false)}
        title="Jump to file"
        inputLabel="File name or path"
        placeholder="Type a file name or path"
        search={search}
        onChoose={(path) => {
          setOpen(false);
          target.onJump(path);
        }}
        noResults={(q) => `No file matches “${q}”.`}
      />
    </>
  );
}
