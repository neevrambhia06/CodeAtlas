import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import {
  beamDelay,
  compactFrom,
  pinLabel,
  pins,
  scanFile,
  sweep,
  tokenize,
  type TokenKind,
} from './data';

/** Stage units: 1u = 1% of the stage's width (the stage is an inline-size container). */
export const u = (n: number) => `${n}cqw`;

/** Wide-stage code panel geometry, in stage units. Pins line up with these. */
export const wide = {
  x: 0,
  y: 7,
  w: 70,
  h: 66,
  header: 6,
  padTop: 1.5,
  lineH: 4.4,
  font: 1.85,
  textX: 9,
} as const;

const wideBodyH = wide.h - wide.header;
const lineTop = (index: number) =>
  wide.y + wide.header + wide.padTop + index * wide.lineH;
/** How far down the wide code body the middle of line `index` sits (0–1). */
const wideLineY = (index: number) =>
  (wide.padTop + index * wide.lineH + wide.lineH / 2) / wideBodyH;

// The kind shows in the outline and fill; the text stays cloud so it reads on any row tint under the band's glow.
const tokenTone: Record<Exclude<TokenKind, 'plain'>, string> = {
  keyword: 'text-cloud outline-info/80 bg-info/20',
  string: 'text-cloud outline-good/75 bg-good/20',
  call: 'text-cloud outline-warning/80 bg-warning/20',
  name: 'text-cloud outline-cloud-muted/60 bg-navy-600',
};

/** One line as the X-ray sees it: every token outlined and classed. Outlines don't change the width, so it stays aligned. */
function XrayLine({ text }: { text: string }) {
  return (
    <>
      {tokenize(text).map((tok, i) =>
        tok.kind === 'plain' ? (
          <span key={i} className="text-cloud-muted">
            {tok.text}
          </span>
        ) : (
          <span
            key={i}
            className={cn(
              'rounded-xs outline-1 -outline-offset-1 outline-solid',
              tokenTone[tok.kind]
            )}
          >
            {tok.text}
          </span>
        )
      )}
    </>
  );
}

/**
 * The X-ray band. `plain` is the code as written and sets the height;
 * `xray` is the same code outlined, seen only through the band as it
 * sweeps (--animate-xray-band). `frozen` holds the beam that far down
 * (0–1), for the reduced-motion panels.
 */
function Xray({
  frozen,
  plain,
  xray,
}: {
  frozen?: number;
  plain: ReactNode;
  xray: ReactNode;
}) {
  const b = sweep.band;
  const at = frozen === undefined ? undefined : -b + frozen * (1 + b);
  return (
    <>
      {plain}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-x-0 top-0 overflow-hidden',
          at === undefined && 'animate-xray-band'
        )}
        style={
          {
            height: `${b * 100}%`,
            '--band': b,
            transform:
              at === undefined ? undefined : `translateY(${(at / b) * 100}%)`,
          } as CSSProperties
        }
      >
        <div
          className={cn(
            'absolute inset-x-0 top-0 bg-navy-900',
            at === undefined && 'animate-xray-band-inner'
          )}
          style={{
            height: `${100 / b}%`,
            transform:
              at === undefined ? undefined : `translateY(${-at * 100}%)`,
          }}
        >
          {xray}
        </div>
        <div className="absolute inset-0 border-t border-lime/30 bg-linear-to-b from-lime/0 to-lime/20" />
        <div className="absolute inset-x-0 bottom-0 h-0.75 bg-lime shadow-glow-lime" />
      </div>
    </>
  );
}

function PinnedCount({ phone, all }: { phone: number; all: number }) {
  if (phone === all) return <>{all}</>;
  return (
    <>
      <span className="md:hidden">{phone}</span>
      <span className="max-md:hidden">{all}</span>
    </>
  );
}

function Header({
  count,
  className,
  style,
}: {
  count: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 border-b border-navy-500 bg-navy-800',
        className
      )}
      style={style}
    >
      <span className="truncate text-cloud">{scanFile.path}</span>
      <span className="inline-flex shrink-0 items-center gap-[0.5em] font-lcd text-cloud">
        <span className="size-[0.55em] rounded-full bg-critical" />
        {count} pinned
      </span>
    </div>
  );
}

/** A pinned line's red band. In the plain code it appears when the first sweep reaches it, then stays. */
function PinnedMark({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden
      className={cn('absolute inset-0 bg-critical/15', className)}
      style={style}
    >
      <span className="absolute inset-y-0 left-0 w-0.5 bg-critical" />
    </span>
  );
}

/** The wide-stage panel: all twelve lines, sized in stage units. Pins sit outside it (WidePins). */
export function WideCodePanel() {
  const renderLines = (xray: boolean) => (
    <div style={{ paddingTop: u(wide.padTop) }}>
      {scanFile.lines.map((text, i) => {
        const n = scanFile.firstLine + i;
        const pinned = pins.some((p) => p.line === n);
        return (
          <div
            key={n}
            className="relative flex whitespace-pre"
            style={{ height: u(wide.lineH), lineHeight: u(wide.lineH) }}
          >
            {pinned &&
              (xray ? (
                <PinnedMark />
              ) : (
                <PinnedMark
                  className="animate-pin-in"
                  style={{ animationDelay: beamDelay(wideLineY(i)) }}
                />
              ))}
            <span
              className="relative shrink-0 text-right text-cloud-muted"
              style={{ width: u(wide.textX - 2.5), marginRight: u(2.5) }}
            >
              {n}
            </span>
            {xray ? (
              <span className="relative">
                <XrayLine text={text} />
              </span>
            ) : (
              <span data-line={n} className="relative text-cloud/85">
                {text}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      className="absolute overflow-hidden rounded-card border border-navy-500 bg-navy-900 font-mono shadow-raised"
      style={{
        left: u(wide.x),
        top: u(wide.y),
        width: u(wide.w),
        height: u(wide.h),
        fontSize: `max(0.8125rem, ${u(wide.font)})`,
      }}
    >
      <Header
        count={pins.length}
        className="absolute inset-x-0 top-0"
        style={{ height: u(wide.header), paddingInline: u(2.5) }}
      />
      <div
        className="absolute inset-x-0 bottom-0 overflow-hidden"
        style={{ top: u(wide.header) }}
      >
        <Xray plain={renderLines(false)} xray={renderLines(true)} />
      </div>
    </div>
  );
}

/** Pin labels to the right of the panel, each shown as the beam first crosses its line. */
export function WidePins() {
  return (
    <>
      {pins.map((pin) => {
        const index = pin.line - scanFile.firstLine;
        return (
          <div
            key={pin.line}
            className="absolute flex -translate-y-1/2 items-center gap-[0.6em] rounded-full border border-critical/60 bg-navy-800 py-[0.4em] pr-[0.9em] pl-[0.6em] font-mono whitespace-nowrap text-cloud shadow-raised animate-pin-in"
            style={{
              left: u(57),
              top: u(lineTop(index) + wide.lineH / 2),
              fontSize: `max(0.8125rem, ${u(1.8)})`,
              animationDelay: beamDelay(wideLineY(index)),
            }}
          >
            <span className="size-[0.7em] shrink-0 rounded-full bg-critical" />
            {pinLabel(pin)}
          </div>
        );
      })}
    </>
  );
}

/* Compact panel rows, in rem: a code line is 1.125rem (text-code-sm), a pin row 2rem, 0.5rem padding top and bottom. */
const LINE_REM = 1.125;
const PIN_REM = 2;
const PAD_REM = 0.5;

/** Where each line's and pin's middle sits (0–1) in the compact panel, for phones or for tablets and up. */
function compactCentres(phone: boolean) {
  const from = phone ? compactFrom : scanFile.firstLine;
  const line = new Map<number, number>();
  const pin = new Map<number, number>();
  let y = PAD_REM;
  for (let n = from; n < scanFile.firstLine + scanFile.lines.length; n++) {
    line.set(n, y + LINE_REM / 2);
    y += LINE_REM;
    if (pins.some((p) => p.line === n)) {
      pin.set(n, y + PIN_REM / 2);
      y += PIN_REM;
    }
  }
  const total = y + PAD_REM;
  const frac = (m: Map<number, number>) =>
    new Map([...m].map(([k, v]) => [k, v / total]));
  return { line: frac(line), pin: frac(pin) };
}

const phoneAt = compactCentres(true);
const tabletAt = compactCentres(false);

/** Delay for a compact element: phones and tablets lay the rows out differently, so each gets its own. */
function compactDelay(kind: 'line' | 'pin', n: number): CSSProperties {
  const phone = phoneAt[kind].get(n);
  return {
    '--d': beamDelay(phone ?? 0),
    '--d-md': beamDelay(tabletAt[kind].get(n) ?? 0),
  } as CSSProperties;
}
const delayClasses =
  '[animation-delay:var(--d)] md:[animation-delay:var(--d-md)]';

/**
 * The phone and tablet panel, sized to its content. Phones show lines
 * 41–47; tablets and up show the whole file. Each pin has its own row
 * under its line, always there (empty until the beam first reaches it), so
 * nothing shifts when a pin appears.
 */
export function CompactCodePanel({ frozen }: { frozen?: number }) {
  const still = frozen !== undefined;
  const renderRows = (xray: boolean) => (
    <div className="px-3 py-2">
      {scanFile.lines.map((text, i) => {
        const n = scanFile.firstLine + i;
        const pin = pins.find((p) => p.line === n);
        const tabletOnly = n < compactFrom && 'max-md:hidden';
        return (
          <div key={n} className={cn(tabletOnly || undefined)}>
            <div className="relative -mx-3 flex px-3 whitespace-pre">
              {pin &&
                (xray || still ? (
                  <PinnedMark />
                ) : (
                  <PinnedMark
                    className={cn('animate-pin-in', delayClasses)}
                    style={compactDelay('line', n)}
                  />
                ))}
              <span className="relative mr-3 w-5 shrink-0 text-right text-cloud-muted">
                {n}
              </span>
              {xray ? (
                <span className="relative">
                  <XrayLine text={text} />
                </span>
              ) : (
                <span data-line={n} className="relative text-cloud/85">
                  {text}
                </span>
              )}
            </div>
            {pin && (
              <div className="flex h-8 items-center pl-4 md:pl-8">
                {/* The band only covers code the beam has passed, so its copy shows the pin outright. */}
                <span
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border border-critical/60 bg-navy-800 px-2.5 py-0.5 text-body-sm whitespace-nowrap text-cloud',
                    !xray && !still && cn('animate-pin-in', delayClasses)
                  )}
                  style={xray || still ? undefined : compactDelay('pin', n)}
                >
                  <span className="size-2 shrink-0 rounded-full bg-critical" />
                  {pinLabel(pin)}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  const phonePins = pins.filter((p) => p.line >= compactFrom).length;
  return (
    <div className="overflow-hidden rounded-card border border-navy-500 bg-navy-900 font-mono text-code-sm">
      <Header
        count={<PinnedCount phone={phonePins} all={pins.length} />}
        className="h-9 px-3"
      />
      <div className="relative overflow-hidden">
        <Xray
          frozen={frozen}
          plain={renderRows(false)}
          xray={renderRows(true)}
        />
      </div>
    </div>
  );
}
