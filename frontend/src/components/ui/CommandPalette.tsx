'use client';

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Search } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';
import { Modal } from './Modal';

export type PaletteItem = {
  key: string;
  icon?: ReactNode;
  /** Muted text before the main label, e.g. a folder path or a page name. */
  prefix?: ReactNode;
  label: ReactNode;
  /** A second line, e.g. a matching sentence. */
  detail?: ReactNode;
  trailing?: ReactNode;
};

/** Opens on Ctrl+K / Cmd+K while `enabled`. */
export function useModK(enabled: boolean, onOpen: () => void) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        e.key.toLowerCase() === 'k'
      ) {
        e.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, onOpen]);
}

/** "⌘ K" on Apple devices, "Ctrl K" elsewhere. Client only (call after mount). */
export const modKLabel = () =>
  /mac|iphone|ipad/i.test(navigator.userAgent) ? '⌘ K' : 'Ctrl K';

/**
 * A search palette in a dialog: type, move with the arrow keys, Enter to
 * choose. The caller decides what matches (`search`) and what choosing does.
 */
export function CommandPalette({
  open,
  onClose,
  title,
  inputLabel,
  placeholder,
  search,
  onChoose,
  noResults,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  inputLabel: string;
  placeholder: string;
  search: (query: string) => PaletteItem[];
  onChoose: (key: string) => void;
  noResults: (query: string) => ReactNode;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {open && (
        <Palette
          inputLabel={inputLabel}
          placeholder={placeholder}
          search={search}
          onChoose={onChoose}
          noResults={noResults}
        />
      )}
    </Modal>
  );
}

function Palette({
  inputLabel,
  placeholder,
  search,
  onChoose,
  noResults,
}: Pick<
  Parameters<typeof CommandPalette>[0],
  'inputLabel' | 'placeholder' | 'search' | 'onChoose' | 'noResults'
>) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => search(query.trim()), [search, query]);

  // The dialog focuses its first button as it opens; move focus to the search box after that.
  useEffect(() => {
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const optionId = (i: number) => `${listId}-opt-${i}`;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <Search
          size={16}
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-cloud-muted"
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={inputLabel}
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results.length ? optionId(active) : undefined}
          aria-autocomplete="list"
          spellCheck={false}
          autoComplete="off"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((i) => Math.min(results.length - 1, i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter' && results[active]) {
              e.preventDefault();
              onChoose(results[active].key);
            }
          }}
          className={cn(
            'h-12 w-full rounded-input border border-navy-500 bg-navy-900 pr-3 pl-10 font-mono text-body-md text-cloud placeholder:text-cloud-muted',
            focusRing
          )}
        />
      </div>
      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Results"
        className="max-h-[min(24rem,55dvh)] overflow-y-auto rounded-input"
      >
        {results.map((item, i) => (
          <li
            key={item.key}
            id={optionId(i)}
            data-index={i}
            role="option"
            aria-selected={i === active}
            onMouseMove={() => setActive(i)}
            onClick={() => onChoose(item.key)}
            className={cn(
              'flex min-h-11 cursor-pointer items-center gap-3 rounded-input px-3 py-1.5 font-mono text-code-sm text-cloud',
              i === active && 'bg-navy-600'
            )}
          >
            {item.icon && (
              <span className="shrink-0 text-cloud-muted">{item.icon}</span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate">
                {item.prefix && (
                  <span className="text-cloud-muted">{item.prefix}</span>
                )}
                {item.label}
              </span>
              {item.detail && (
                <span className="block truncate text-cloud-muted">
                  {item.detail}
                </span>
              )}
            </span>
            {item.trailing}
          </li>
        ))}
        {results.length === 0 && (
          <li
            role="presentation"
            className="px-3 py-4 font-mono text-body-sm text-cloud-muted"
          >
            {noResults(query.trim())}
          </li>
        )}
      </ul>
      <p aria-live="polite" className="sr-only">
        {results.length} {results.length === 1 ? 'result' : 'results'}
      </p>
      <p className="hidden font-mono text-body-sm text-cloud-muted sm:block">
        ↑ ↓ to move, Enter to open, Esc to close
      </p>
    </div>
  );
}
