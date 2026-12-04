'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';

export type LineTone = 'critical' | 'good';

type CodeBlockProps = {
  code: string;
  /** Number of the first line (evidence.line_start). Default 1. */
  startLine?: number;
  /**
   * Lines to highlight, by their displayed line number.
   * critical = the flagged line (red); good = the fixed line (green).
   */
  highlight?: Partial<Record<number, LineTone>>;
  /** Show +/− markers on highlighted lines, for before/after fixes. */
  diff?: boolean;
  /** Header text, usually "path/to/file.py:42". */
  filename?: string;
  /** Header slot on the right, e.g. a SeverityBadge. */
  meta?: ReactNode;
  /** Show a copy button. Default true. */
  copyable?: boolean;
  /** Wrap long lines instead of scrolling sideways (narrow panels, where a cut-off flagged line hides the problem). */
  wrap?: boolean;
  /** Language label for screen readers and the code element's data attribute. */
  language?: string;
  className?: string;
};

const lineTone: Record<
  LineTone,
  { row: string; number: string; marker: string; srLabel: string }
> = {
  critical: {
    row: 'bg-critical-tint border-critical text-cloud',
    number: 'text-critical',
    marker: '−',
    srLabel: 'Flagged line',
  },
  good: {
    row: 'bg-good-tint border-good text-cloud',
    number: 'text-good',
    marker: '+',
    srLabel: 'Fixed line',
  },
};

/** Icon button that copies `text`; `label` names what it copies. */
export function CopyButton({
  text,
  label = 'Copy code',
}: {
  text: string;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard can be blocked (insecure context, permissions); fail quietly.
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={copied ? 'Copied' : label}
      className={cn(
        'flex size-11 items-center justify-center rounded-full text-cloud-muted transition-colors duration-100 lg:size-8',
        'ui-hover:bg-navy-600 ui-hover:text-cloud',
        focusRing
      )}
    >
      {copied ? (
        <Check size={15} aria-hidden className="text-good" />
      ) : (
        <Copy size={15} aria-hidden />
      )}
      <span aria-live="polite" className="sr-only">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </button>
  );
}

export function CodeBlock({
  code,
  startLine = 1,
  highlight = {},
  diff = false,
  filename,
  meta,
  copyable = true,
  language,
  wrap = false,
  className,
}: CodeBlockProps) {
  const lines = code.replace(/\n$/, '').split('\n');
  const lastNumber = startLine + lines.length - 1;
  const gutterCh = String(lastNumber).length;
  const hasHeader = Boolean(filename || meta || copyable);

  return (
    <figure
      className={cn(
        'overflow-hidden rounded-card border border-navy-500 bg-navy-700',
        className
      )}
    >
      {hasHeader && (
        <figcaption className="flex min-h-12 items-center justify-between gap-3 border-b border-navy-500 py-1.5 pr-2 pl-4">
          <span className="min-w-0 truncate font-mono text-code-sm text-cloud">
            {filename}
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {meta}
            {copyable && <CopyButton text={code} />}
          </span>
        </figcaption>
      )}
      <pre
        tabIndex={0}
        aria-label={filename ? `Code from ${filename}` : 'Code sample'}
        className={cn(
          'overflow-x-auto bg-navy-900 py-3 font-mono text-code-md',
          focusRing,
          'ui-focus:-outline-offset-2'
        )}
      >
        <code
          data-language={language}
          className={cn('block', !wrap && 'min-w-max')}
        >
          {lines.map((line, index) => {
            const number = startLine + index;
            const tone = highlight[number];
            const style = tone ? lineTone[tone] : null;
            return (
              <span
                key={number}
                className={cn(
                  'flex border-l-2 pr-4',
                  style ? style.row : 'border-transparent text-cloud-muted'
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'shrink-0 select-none pr-4 pl-3 text-right tabular-nums',
                    style ? style.number : 'text-cloud-muted/80'
                  )}
                  style={{ width: `calc(${gutterCh}ch + 1.75rem)` }}
                >
                  {number}
                </span>
                {diff && (
                  <span
                    aria-hidden
                    className={cn('w-4 shrink-0 select-none', style?.number)}
                  >
                    {style?.marker ?? ' '}
                  </span>
                )}
                {style && <span className="sr-only">{style.srLabel}: </span>}
                <span
                  className={cn(
                    wrap
                      ? 'min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]'
                      : 'whitespace-pre'
                  )}
                >
                  {line || ' '}
                </span>
              </span>
            );
          })}
        </code>
      </pre>
    </figure>
  );
}
