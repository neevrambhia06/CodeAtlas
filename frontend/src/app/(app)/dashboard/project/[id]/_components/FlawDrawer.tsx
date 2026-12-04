'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { SeverityBadge } from '@/components/ui/SeverityBadge';
import { flags } from '@/lib/flags';
import { cn, focusRing } from '@/lib/cn';
import {
  githubLineHref,
  sendFindingFeedback,
  type FeedbackKind,
  type Flaw,
  type Report,
} from '@/lib/report';
import type { FeedbackState } from './FindingList';

const confidenceText = {
  HIGH: 'High confidence',
  MEDIUM: 'Medium confidence',
  LOW: 'Low confidence',
} as const;

type FlawDrawerProps = {
  report: Report;
  flaw: Flaw | null;
  /** The id from ?flaw= didn't match a finding in this report. */
  notFound: boolean;
  onClose: () => void;
  feedback: FeedbackState;
  onFeedback: (id: string, next: FeedbackState[string]) => void;
};

/**
 * One finding in full. A modal <dialog>: the browser traps focus, makes
 * the page behind inert, closes on Esc and returns focus to the row that
 * opened it. Slides in from the right; full screen below 640px.
 */
export function FlawDrawer({
  report,
  flaw,
  notFound,
  onClose,
  feedback,
  onFeedback,
}: FlawDrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = flaw !== null || notFound;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.style.overflow = 'hidden';
    } else if (!open && dialog.open) {
      dialog.close();
    }
    if (!open) document.documentElement.style.overflow = '';
  }, [open]);

  useEffect(
    () => () => void (document.documentElement.style.overflow = ''),
    []
  );

  return (
    <dialog
      ref={ref}
      aria-labelledby="flaw-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        'fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-none p-0 sm:w-[min(38rem,100vw)]',
        'border-0 bg-navy-700 text-cloud outline-none sm:border-l sm:border-navy-500',
        // Scrollable, so Chrome makes it a Tab stop on small screens: show the ring inside.
        'focus-visible:outline-solid focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime',
        'translate-x-0 transition-transform duration-200 ease-out starting:translate-x-full motion-reduce:transition-none',
        'backdrop:bg-navy-900/70 backdrop:backdrop-blur-xs'
      )}
    >
      {open && (
        <div className="flex h-full flex-col">
          {flaw ? (
            <FlawBody
              report={report}
              flaw={flaw}
              onClose={onClose}
              feedback={feedback}
              onFeedback={onFeedback}
            />
          ) : (
            <div className="flex flex-1 flex-col gap-4 p-6">
              <div className="flex justify-end">
                <CloseButton onClose={onClose} />
              </div>
              <h2
                id="flaw-title"
                className="font-display text-headline-lg font-bold"
              >
                Finding not found
              </h2>
              <p className="font-mono text-body-md text-cloud-muted">
                This link points to a finding that isn’t in this report. It may
                come from a different scan of the repo.
              </p>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close"
      className={cn(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-input border border-navy-500 text-cloud-muted',
        'transition-colors duration-100 ease-out ui-hover:bg-navy-600 ui-hover:text-cloud',
        focusRing
      )}
    >
      <X size={18} aria-hidden />
    </button>
  );
}

function FlawBody({
  report,
  flaw,
  onClose,
  feedback,
  onFeedback,
}: {
  report: Report;
  flaw: Flaw;
  onClose: () => void;
  feedback: FeedbackState;
  onFeedback: FlawDrawerProps['onFeedback'];
}) {
  const missing = flaw.group === 'missing';
  const href = githubLineHref(report, flaw.file, flaw.line);
  const location = flaw.file
    ? `${flaw.file}${flaw.line ? `:${flaw.line}` : ''}`
    : null;
  const otherEvidence = flaw.evidence.filter(
    (e) => e.note && (e.file !== flaw.file || e.note !== flaw.whatsWrong)
  );

  return (
    <>
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pt-5 pb-8 sm:px-7 sm:pt-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
            <SeverityBadge severity={flaw.severity} />
            {href && (
              <Button
                variant="link"
                size="sm"
                href={href}
                target="_blank"
                rel="noreferrer"
              >
                View on GitHub
              </Button>
            )}
          </div>
          <CloseButton onClose={onClose} />
        </div>

        <h2
          id="flaw-title"
          className="mt-4 font-display text-headline-lg font-bold text-balance text-cloud"
        >
          {flaw.title}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-body-sm text-cloud-muted">
          {location && (
            <code className="break-all text-code-md">{location}</code>
          )}
          <Badge size="sm">{flaw.category}</Badge>
          <Badge size="sm">{confidenceText[flaw.confidence]}</Badge>
        </div>

        <Snippet flaw={flaw} />

        <Section title={missing ? 'What we found' : 'What’s wrong'}>
          <Prose
            text={flaw.whatsWrong}
            fallback="The scan didn’t describe this finding."
          />
        </Section>

        {missing && flaw.expected && (
          <Section title="What we looked for">
            <Prose text={flaw.expected} />
          </Section>
        )}

        {missing && flaw.checkedAreas.length > 0 && (
          <Section title="Where we looked">
            <ul className="flex flex-col gap-1.5 font-mono text-code-md text-cloud-muted">
              {flaw.checkedAreas.map((area) => (
                <li key={area} className="break-all">
                  {area}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="How to fix it">
          <Prose
            text={flaw.howToFix}
            fallback="The scan didn’t suggest a fix for this one."
          />
          {flaw.fixSnippet && (
            <CodeBlock
              wrap
              code={flaw.fixSnippet}
              highlight={Object.fromEntries(
                flaw.fixSnippet
                  .split('\n')
                  .map((_, i) => [i + 1, 'good' as const])
              )}
              filename="Suggested fix"
              className="mt-4"
            />
          )}
        </Section>

        {flaw.whyItMatters && (
          <Section title="Why it matters">
            <Prose text={flaw.whyItMatters} muted />
          </Section>
        )}

        {otherEvidence.length > 0 && (
          <Section title="Evidence">
            <ul className="flex flex-col gap-3">
              {otherEvidence.map((e, i) => (
                <li
                  key={i}
                  className="rounded-input border border-navy-500 bg-navy-800 px-4 py-3"
                >
                  {e.file && (
                    <code className="block break-all font-mono text-code-sm text-cloud">
                      {e.file}
                      {e.line ? `:${e.line}` : ''}
                      {e.symbol ? `, ${e.symbol}` : ''}
                    </code>
                  )}
                  <p className="mt-1 font-mono text-body-sm text-cloud-muted">
                    {e.note}
                  </p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {flaw.components.length > 0 && (
          <Section title="Affects">
            <ul className="flex flex-wrap gap-2">
              {flaw.components.map((c) => (
                <li key={c}>
                  <Badge size="sm">{c}</Badge>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      {flags.findingFeedback && (
        <Feedback
          jobId={report.jobId}
          flaw={flaw}
          state={feedback[flaw.id] ?? {}}
          onFeedback={onFeedback}
        />
      )}
    </>
  );
}

/**
 * The code behind the finding. Exact lines when the backend sent them;
 * otherwise the signature of the function or class the finding names,
 * found through the code graph, with a note saying so.
 */
function Snippet({ flaw }: { flaw: Flaw }) {
  if (flaw.code) {
    return (
      <CodeBlock
        wrap
        code={flaw.code.text}
        startLine={flaw.code.startLine}
        highlight={Object.fromEntries(
          flaw.code.flagged.map((n) => [n, 'critical' as const])
        )}
        filename={flaw.file}
        className="mt-6"
      />
    );
  }
  if (flaw.symbolLine) {
    return (
      <div className="mt-6">
        <CodeBlock
          wrap
          code={flaw.symbolLine.text}
          startLine={flaw.symbolLine.startLine}
          filename={flaw.file}
        />
        <p className="mt-2 font-mono text-body-sm text-cloud-muted">
          Where <code className="text-cloud">{flaw.symbolLine.symbol}</code>{' '}
          starts. This scan didn’t record the exact lines.
        </p>
      </div>
    );
  }
  return null;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <h3 className="mb-3 font-lcd text-label-md text-cloud-muted">{title}</h3>
      {children}
    </section>
  );
}

/** Plain text with paragraph breaks and `inline code`, never HTML. */
function Prose({
  text,
  fallback,
  muted,
}: {
  text: string;
  fallback?: string;
  muted?: boolean;
}) {
  const value = text.trim() || fallback;
  if (!value) return null;
  return (
    <div
      className={cn(
        'flex flex-col gap-3 font-mono text-body-md',
        muted || !text.trim() ? 'text-cloud-muted' : 'text-cloud'
      )}
    >
      {value.split(/\n{2,}/).map((para, i) => (
        <p key={i} className="whitespace-pre-line">
          {para.split(/(`[^`]+`)/).map((part, j) =>
            part.startsWith('`') && part.endsWith('`') && part.length > 2 ? (
              <code
                key={j}
                className="rounded-xs bg-navy-800 px-1 text-code-md text-cloud"
              >
                {part.slice(1, -1)}
              </code>
            ) : (
              part
            )
          )}
        </p>
      ))}
    </div>
  );
}

function Feedback({
  jobId,
  flaw,
  state,
  onFeedback,
}: {
  jobId: string;
  flaw: Flaw;
  state: FeedbackState[string];
  onFeedback: FlawDrawerProps['onFeedback'];
}) {
  const [busy, setBusy] = useState<FeedbackKind | null>(null);
  const [message, setMessage] = useState<{
    tone: 'good' | 'critical';
    text: string;
  } | null>(null);

  const send = async (kind: FeedbackKind) => {
    const prev = state;
    const next: FeedbackState[string] =
      kind === 'fixed' || kind === 'not_an_issue'
        ? { ...state, status: state.status === kind ? undefined : kind }
        : { ...state, vote: kind === 'helpful' ? 'up' : 'down' };
    setBusy(kind);
    setMessage(null);
    onFeedback(flaw.id, next);
    try {
      await sendFindingFeedback(
        jobId,
        flaw.id,
        kind,
        kind === 'fixed' || kind === 'not_an_issue'
          ? next.status === kind
          : true
      );
      setMessage({
        tone: 'good',
        text:
          kind === 'fixed'
            ? next.status
              ? 'Marked as fixed.'
              : 'No longer marked as fixed.'
            : kind === 'not_an_issue'
              ? next.status
                ? 'Marked as not a real issue.'
                : 'No longer marked as not a real issue.'
              : 'Thanks for the feedback.',
      });
    } catch {
      onFeedback(flaw.id, prev);
      setMessage({
        tone: 'critical',
        text: 'Couldn’t save that. Check your connection and try again.',
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="border-t border-navy-500 bg-navy-700 px-5 py-4 sm:px-7 sm:py-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          variant={state.status === 'fixed' ? 'secondary' : 'primary'}
          size="lg"
          className="sm:flex-1"
          loading={busy === 'fixed'}
          disabled={busy !== null}
          leadingIcon={
            state.status === 'fixed' ? (
              <Check size={16} aria-hidden />
            ) : undefined
          }
          aria-pressed={state.status === 'fixed'}
          onClick={() => send('fixed')}
        >
          {state.status === 'fixed' ? 'Marked as fixed' : 'Mark as fixed'}
        </Button>
        <Button
          variant="ghost"
          size="lg"
          loading={busy === 'not_an_issue'}
          disabled={busy !== null}
          aria-pressed={state.status === 'not_an_issue'}
          onClick={() => send('not_an_issue')}
        >
          {state.status === 'not_an_issue'
            ? 'Marked not an issue'
            : 'Not a real issue'}
        </Button>
      </div>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="min-w-0 font-mono text-body-sm" aria-live="polite">
          {message ? (
            <span
              className={
                message.tone === 'good' ? 'text-good' : 'text-critical'
              }
            >
              {message.text}
            </span>
          ) : (
            <span className="text-cloud-muted">Was this finding useful?</span>
          )}
        </p>
        <div
          className="flex shrink-0 gap-2"
          role="group"
          aria-label="Rate this finding"
        >
          {(
            [
              ['helpful', 'up', ThumbsUp, 'Useful'],
              ['not_helpful', 'down', ThumbsDown, 'Not useful'],
            ] as const
          ).map(([kind, vote, Icon, label]) => (
            <button
              key={kind}
              type="button"
              aria-label={label}
              aria-pressed={state.vote === vote}
              disabled={busy !== null}
              onClick={() => send(kind)}
              className={cn(
                'inline-flex size-11 items-center justify-center rounded-input border transition-colors duration-100 ease-out disabled:opacity-50',
                state.vote === vote
                  ? 'border-cloud bg-cloud text-navy-800'
                  : 'border-navy-500 text-cloud-muted ui-hover:bg-navy-600 ui-hover:text-cloud',
                focusRing
              )}
            >
              <Icon size={16} aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
