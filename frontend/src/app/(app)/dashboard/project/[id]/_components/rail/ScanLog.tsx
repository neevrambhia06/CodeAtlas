'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';
import type { ScanEvent } from '@/lib/scans';
import { RESCAN_EVENT } from '../ReportHeader';
import { RailPanel } from './RailPanel';

type Tone = 'prompt' | 'muted' | 'good' | 'cloud' | 'warning' | 'critical';
type Line = { text: string; tone: Tone };

const toneClass: Record<Tone, string> = {
  prompt: 'text-lime',
  muted: 'text-cloud-muted',
  good: 'text-good',
  cloud: 'text-cloud',
  warning: 'text-warning',
  critical: 'text-critical',
};

const seconds = (ms: number) => `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)}s`;
const where = (e: ScanEvent) =>
  e.file ? `${e.file.split('/').pop()}${e.line ? `:${e.line}` : ''}  ` : '';

/** The stored events as terminal lines. Only what the backend recorded; nothing is added. */
export function logLines(events: ScanEvent[], target: string): Line[] {
  const sorted = [...events].sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0));
  // A stage's start line only shows when the stage never ended (it broke there).
  const ended = new Set(
    sorted
      .filter((e) => e.kind === 'step' && e.duration_ms !== undefined)
      .map((e) => e.stage)
  );
  const lines: Line[] = [
    { text: `$ codeatlas scan ${target}`, tone: 'prompt' },
  ];
  for (const e of sorted) {
    switch (e.kind) {
      case 'step':
        if (e.duration_ms !== undefined)
          lines.push({
            text: `✓ ${e.message}  ${seconds(e.duration_ms)}`,
            tone: 'good',
          });
        else if (!ended.has(e.stage))
          lines.push({ text: `› ${e.message}`, tone: 'muted' });
        break;
      case 'capability':
        lines.push({ text: `+ ${e.message}`, tone: 'cloud' });
        break;
      case 'flaw':
        lines.push({
          text: `✗ ${where(e)}${e.message}`,
          tone:
            e.severity?.toUpperCase() === 'CRITICAL' ? 'critical' : 'warning',
        });
        break;
      case 'gap':
        lines.push({ text: `? ${where(e)}${e.message}`, tone: 'warning' });
        break;
      case 'error':
        lines.push({ text: `✗ ${e.message}`, tone: 'critical' });
        break;
      default:
        lines.push({ text: `· ${e.message}`, tone: 'muted' });
    }
  }
  return lines;
}

type Cursor = { line: number; char: number };

/** Lines the log shows before "Show all". */
const LINE_CAP = 10;

/**
 * Scan log: types out this scan's stored steps and findings, like the
 * terminal it ran in. Starts when it scrolls into view; Replay and Re-scan
 * run it again. Under reduced motion it shows the whole log at once.
 * It shows the last 10 lines (Show all for the rest), and keeps the space
 * of the finished log, so nothing below moves while it types.
 */
export function ScanLog({
  events,
  target,
}: {
  events: ScanEvent[];
  target: string;
}) {
  const lines = useMemo(() => logLines(events, target), [events, target]);
  const done: Cursor = useMemo(
    () => ({ line: lines.length, char: 0 }),
    [lines]
  );
  const [cursor, setCursor] = useState<Cursor>({ line: 0, char: 0 });
  const timer = useRef<number | undefined>(undefined);
  const box = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  const [expanded, setExpanded] = useState(false);

  const play = useCallback(() => {
    window.clearTimeout(timer.current);
    started.current = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCursor(done);
      return;
    }
    let line = 0;
    let char = 0;
    const tick = () => {
      if (line >= lines.length) {
        setCursor(done);
        return;
      }
      // The command types a key at a time; output lines arrive in bursts.
      char += line === 0 ? 1 : 5;
      if (char >= lines[line].text.length) {
        line += 1;
        char = 0;
        setCursor({ line, char });
        timer.current = window.setTimeout(tick, line === 1 ? 420 : 140);
      } else {
        setCursor({ line, char });
        timer.current = window.setTimeout(tick, line === 0 ? 42 : 18);
      }
    };
    setCursor({ line: 0, char: 0 });
    timer.current = window.setTimeout(tick, 200);
  }, [lines, done]);

  // First run when the panel is on screen, so phones see it type too.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          play();
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [play]);

  useEffect(() => {
    window.addEventListener(RESCAN_EVENT, play);
    return () => {
      window.removeEventListener(RESCAN_EVENT, play);
      window.clearTimeout(timer.current);
    };
  }, [play]);

  const typing = cursor.line < lines.length;
  // Lines typed so far, plus the one being typed. Collapsed, only the last
  // LINE_CAP of them show, the way a terminal scrolls.
  const end = typing ? cursor.line + 1 : lines.length;
  const first = expanded ? 0 : Math.max(0, end - LINE_CAP);
  const visible = Array.from({ length: end - first }, (_, k) => first + k);

  return (
    <RailPanel
      title="Scan log"
      action={
        <button
          type="button"
          onClick={play}
          className={cn(
            'inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 font-mono text-body-sm text-cloud-muted',
            'transition-colors duration-100 ease-out ui-hover:text-cloud rail:min-h-8',
            focusRing
          )}
        >
          <RotateCcw size={14} aria-hidden />
          Replay
        </button>
      }
    >
      <div
        ref={box}
        className="grid bg-navy-900 px-4 py-3.5 font-lcd text-label-md leading-[1.3]"
      >
        {/* Holds the box at the finished height, so lines appearing never push the rail. */}
        <div aria-hidden className="invisible col-start-1 row-start-1">
          {(expanded ? lines : lines.slice(-LINE_CAP)).map((l, i) => (
            <div key={i} className="break-words whitespace-pre-wrap">
              {l.text}
              {i ===
                (expanded ? lines.length : Math.min(LINE_CAP, lines.length)) -
                  1 && <Caret />}
            </div>
          ))}
        </div>
        <ol
          aria-label="Steps and findings from this scan"
          aria-busy={typing}
          className="col-start-1 row-start-1"
        >
          {visible.map((i) => {
            const l = lines[i];
            const current = i === cursor.line;
            return (
              <li
                key={i}
                className={cn(
                  'break-words whitespace-pre-wrap',
                  toneClass[l.tone]
                )}
              >
                {current ? (
                  <>
                    <span aria-hidden>{l.text.slice(0, cursor.char)}</span>
                    <Caret />
                  </>
                ) : (
                  l.text
                )}
                {!typing && i === lines.length - 1 && <Caret />}
              </li>
            );
          })}
        </ol>
      </div>
      {lines.length > LINE_CAP && (
        <div className="border-t border-navy-500 px-2 py-1">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className={cn(
              'min-h-11 rounded-full px-2 font-mono text-body-sm text-cloud-muted underline-offset-4',
              'ui-hover:text-cloud ui-hover:underline rail:min-h-8',
              focusRing
            )}
          >
            {expanded
              ? `Show the last ${LINE_CAP} lines`
              : `Show all ${lines.length} lines`}
          </button>
        </div>
      )}
    </RailPanel>
  );
}

function Caret() {
  return (
    <span
      aria-hidden
      className="ml-1 inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-lime motion-safe:animate-caret"
    />
  );
}
