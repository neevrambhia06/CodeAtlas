'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ClipboardList } from 'lucide-react';
import { CopyButton } from '@/components/ui/CodeBlock';
import { SeverityBadge } from '@/components/ui/SeverityBadge';
import { cn, focusRing } from '@/lib/cn';
import type { Flaw } from '@/lib/report';
import { ReportSection } from './ReportSection';

const SHOWN = 5;

/** "Stripe webhook accepts unsigned events" → "stripe-webhook-accepts-unsigned-events", at most ~40 chars on a word boundary. */
export function branchSlug(title: string) {
  const words = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  let slug = '';
  for (const w of words) {
    const next = slug ? `${slug}-${w}` : w;
    if (next.length > 40 && slug) break;
    slug = next;
  }
  return slug.slice(0, 48) || 'finding';
}

const where = (f: Flaw) =>
  f.file ? `${f.file}${f.line ? `:${f.line}` : ''}` : null;

/**
 * Fix plan: every finding in severity order, each with a branch command to
 * start the fix. No time estimates: we don't compute any.
 */
export function FixPlan({
  flaws,
  onOpen,
}: {
  flaws: Flaw[];
  onOpen: (id: string) => void;
}) {
  const [all, setAll] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Branch names stay unique when two findings share a title.
  const steps = useMemo(() => {
    const seen = new Map<string, number>();
    return flaws.map((flaw) => {
      const base = branchSlug(flaw.title);
      const n = (seen.get(base) ?? 0) + 1;
      seen.set(base, n);
      return {
        flaw,
        command: `git checkout -b fix/${n > 1 ? `${base}-${n}` : base}`,
      };
    });
  }, [flaws]);

  const copyChecklist = async () => {
    const text = steps
      .map(({ flaw, command }) => {
        const loc = where(flaw);
        return `- [ ] ${flaw.title}${loc ? ` (${loc})` : ''}\n      ${command}`;
      })
      .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked: nothing to undo.
    }
  };

  const visible = all ? steps : steps.slice(0, SHOWN);

  return (
    <ReportSection
      title="Fix plan"
      action={
        <button
          type="button"
          onClick={copyChecklist}
          className={cn(
            'inline-flex min-h-11 items-center gap-2 rounded-sm font-mono text-body-sm text-cloud-muted ui-hover:text-cloud print:hidden lg:min-h-0',
            focusRing
          )}
        >
          {copied ? (
            <Check size={14} aria-hidden className="text-good" />
          ) : (
            <ClipboardList size={14} aria-hidden />
          )}
          {copied ? 'Copied' : 'Copy as checklist'}
          <span aria-live="polite" className="sr-only">
            {copied ? 'Checklist copied to clipboard' : ''}
          </span>
        </button>
      }
    >
      <ol className="flex flex-col gap-3">
        {visible.map(({ flaw, command }, i) => {
          const loc = where(flaw);
          return (
            <li
              key={flaw.id}
              className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-card border border-navy-500 bg-navy-700 p-4 sm:p-5"
            >
              <span
                aria-hidden
                className="row-span-2 w-8 text-center font-lcd text-[2.75rem] leading-[0.8] text-transparent [-webkit-text-stroke:1px_var(--color-cloud-muted)]"
              >
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                <SeverityBadge severity={flaw.severity} size="sm" />
                <button
                  type="button"
                  onClick={() => onOpen(flaw.id)}
                  className={cn(
                    'min-w-0 rounded-sm text-left font-mono text-body-md text-cloud underline-offset-4 ui-hover:underline',
                    focusRing
                  )}
                >
                  {flaw.title}
                </button>
                {loc && (
                  <span className="min-w-0 truncate font-mono text-code-sm text-cloud-muted">
                    {loc}
                  </span>
                )}
              </div>
              <div className="col-start-2 flex min-w-0 items-center gap-1 rounded-input border border-navy-500 bg-navy-900 pl-3">
                <code className="min-w-0 flex-1 py-2 font-mono text-code-sm text-cloud [overflow-wrap:anywhere]">
                  <span aria-hidden className="text-cloud-muted select-none">
                    ${' '}
                  </span>
                  {command}
                </code>
                <CopyButton
                  text={command}
                  label={`Copy branch command for ${flaw.title}`}
                />
              </div>
            </li>
          );
        })}
      </ol>
      {steps.length > SHOWN && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          aria-expanded={all}
          className={cn(
            'self-start rounded-sm font-mono text-body-sm text-cloud-muted underline-offset-4 ui-hover:text-cloud ui-hover:underline min-h-11 lg:min-h-0',
            focusRing
          )}
        >
          {all ? 'Show fewer' : `Show all ${steps.length} steps`}
        </button>
      )}
    </ReportSection>
  );
}
