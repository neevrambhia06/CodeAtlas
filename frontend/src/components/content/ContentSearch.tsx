'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Hash, Search } from 'lucide-react';
import {
  CommandPalette,
  modKLabel,
  useModK,
  type PaletteItem,
} from '@/components/ui/CommandPalette';
import { cn, focusRing } from '@/lib/cn';
import type { SearchEntry } from '@/lib/content';

const MAX_RESULTS = 30;
const noSubscribe = () => () => {};

/** A sentence around the first hit, so you can see why it matched. */
function excerpt(text: string, word: string) {
  const at = text.toLowerCase().indexOf(word);
  if (at === -1) return text.slice(0, 110);
  let start = Math.max(0, at - 40);
  // Start on a whole word.
  if (start > 0) start = text.indexOf(' ', start) + 1 || start;
  return `${start > 0 ? '…' : ''}${text.slice(start, start + 110)}`;
}

/** Every word must appear; titles and headings outrank body text. */
function find(entries: SearchEntry[], query: string): PaletteItem[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const pick = words.length
    ? entries
        .map((e) => {
          const head = `${e.page} ${e.section ?? ''}`.toLowerCase();
          const body = e.text.toLowerCase();
          let score = 0;
          for (const w of words) {
            if (head.includes(w)) score += 3;
            else if (body.includes(w)) score += 1;
            else return null;
          }
          return { e, score };
        })
        .filter((r): r is { e: SearchEntry; score: number } => r !== null)
        .sort((a, b) => b.score - a.score)
        .map((r) => r.e)
    : entries.filter((e) => !e.section);
  return pick.slice(0, MAX_RESULTS).map((e) => ({
    key: e.href,
    icon: e.section ? (
      <Hash size={14} aria-hidden />
    ) : (
      <BookOpen size={14} aria-hidden />
    ),
    prefix: e.section ? `${e.page} › ` : `${e.kind} › `,
    label: e.section ?? e.page,
    detail: words.length ? excerpt(e.text, words[0]) : undefined,
  }));
}

/**
 * Search the docs and guides: a box that opens a palette, also on Ctrl/Cmd+K.
 * Mount once per page.
 */
export function ContentSearch({
  entries,
  className,
}: {
  entries: SearchEntry[];
  className?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const openPalette = useCallback(() => setOpen(true), []);
  useModK(true, openPalette);
  // The shortcut label depends on the device, so the server renders none.
  const keys = useSyncExternalStore(noSubscribe, modKLabel, () => null);
  const search = useCallback((q: string) => find(entries, q), [entries]);

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        aria-keyshortcuts="Control+K Meta+K"
        className={cn(
          'flex h-11 w-full items-center gap-2.5 rounded-input border border-navy-500 bg-navy-900 pr-2 pl-3.5 text-left text-cloud-muted',
          'transition-colors duration-100 ease-out ui-hover:border-cloud-muted/50 ui-hover:text-cloud',
          focusRing,
          className
        )}
      >
        <Search size={16} aria-hidden className="shrink-0" />
        <span className="flex-1 truncate font-mono text-body-sm">
          Search docs and guides
        </span>
        {keys && (
          <kbd
            aria-hidden
            className="rounded-chip border border-navy-500 bg-navy-700 px-2 py-0.5 font-mono text-code-sm text-cloud"
          >
            {keys}
          </kbd>
        )}
      </button>
      <CommandPalette
        open={open}
        onClose={() => setOpen(false)}
        title="Search docs and guides"
        inputLabel="Search docs and guides"
        placeholder="Try “webhook” or “severity”"
        search={search}
        onChoose={(href) => {
          setOpen(false);
          router.push(href);
        }}
        noResults={(q) => `Nothing matches “${q}”. Try fewer words.`}
      />
    </>
  );
}
