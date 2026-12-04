'use client';

import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import {
  easeInOut,
  m,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from 'framer-motion';
import { Check } from 'lucide-react';
import { LogoMark } from '@/components/ui/Logo';
import { cn } from '@/lib/cn';
import { demoReport } from '@/lib/demo-report';
import { CompactCodePanel, u, WideCodePanel, WidePins } from './CodePanel';
import {
  checks,
  flawsFor,
  healthScore,
  nodes,
  routes,
  t,
  type NodeName,
} from './data';

type P = MotionValue<number>;
type Range = number[];

const nodeAt = (name: NodeName) => nodes.find((n) => n.name === name)!;

/** Splits `range` into `count` staggered, overlapping slots. */
function slot(range: Range, index: number, count: number): Range {
  const step = (range[1] - range[0]) / (count + 1);
  return [range[0] + step * index, range[0] + step * (index + 2)];
}

/* -------------------------------------------------------------- flights */

type Flight = {
  node: NodeName;
  text: string;
  left: number;
  top: number;
  height: number;
  fontSize: string;
  dx: number;
  dy: number;
  endScale: number;
  start: number;
  end: number;
};

const FLIGHT_STAGGER = 0.015;
const FLIGHT_TIME =
  t.carry[1] - t.carry[0] - FLIGHT_STAGGER * (nodes.length - 1);

/**
 * Measures where each node's code line sits and where the node sits, so
 * the line can fly from one to the other. Re-measures when the stage
 * resizes or the fonts arrive. A node whose lines are hidden at this width
 * (phones don't show the imports) gets no flight and just appears.
 */
function useFlights(stage: RefObject<HTMLDivElement | null>) {
  const [flights, setFlights] = useState<Flight[]>([]);

  useLayoutEffect(() => {
    const root = stage.current;
    if (!root) return;
    const measure = () => {
      const box = root.getBoundingClientRect();
      const found: Omit<Flight, 'start' | 'end'>[] = [];
      for (const node of nodes) {
        const source = node.lines
          .map((n) => root.querySelector<HTMLElement>(`[data-line="${n}"]`))
          .find((el) => el && el.offsetParent !== null);
        const target = root.querySelector<HTMLElement>(
          `[data-node="${node.name}"]`
        );
        if (!source || !target || target.offsetParent === null) continue;
        const a = source.getBoundingClientRect();
        const b = target.getBoundingClientRect();
        const endScale = Math.min(1, (b.width * 0.9) / a.width);
        found.push({
          node: node.name,
          text: source.textContent ?? '',
          left: a.left - box.left,
          top: a.top - box.top,
          height: a.height,
          fontSize: getComputedStyle(source).fontSize,
          // Scale runs from the left edge, so aim the scaled line's middle at the node's middle.
          dx: b.left + b.width / 2 - a.left - (a.width * endScale) / 2,
          dy: b.top + b.height / 2 - (a.top + a.height / 2),
          endScale,
        });
      }
      found.sort((x, y) => x.top - y.top);
      setFlights(
        found.map((f, i) => {
          const start = t.carry[0] + i * FLIGHT_STAGGER;
          return { ...f, start, end: start + FLIGHT_TIME };
        })
      );
    };
    measure();
    void document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, [stage]);

  return flights;
}

/** A code line lifting off the panel and flying into its node. */
function Carrier({ p, flight }: { p: P; flight: Flight }) {
  const { start, end } = flight;
  const opacity = useTransform(
    p,
    [start - 0.004, start, end - 0.004, end + 0.006],
    [0, 1, 1, 0]
  );
  const move = [start + 0.004, end];
  const x = useTransform(p, move, [0, flight.dx], { ease: easeInOut });
  const y = useTransform(p, move, [0, flight.dy], { ease: easeInOut });
  const scale = useTransform(p, move, [1, flight.endScale], {
    ease: easeInOut,
  });
  return (
    <m.div
      style={{
        opacity,
        x,
        y,
        scale,
        originX: 0,
        left: flight.left,
        top: flight.top,
        height: flight.height,
        lineHeight: `${flight.height}px`,
        fontSize: flight.fontSize,
      }}
      className="pointer-events-none absolute rounded-xs bg-navy-800 font-mono whitespace-pre text-cloud outline-1 outline-lime/60 outline-solid"
    >
      {flight.text}
    </m.div>
  );
}

/** When each node appears: as its line lands, or in a short stagger if nothing flies into it. */
function nodeRange(name: NodeName, index: number, flights: Flight[]): Range {
  const flight = flights.find((f) => f.node === name);
  return flight
    ? [flight.end - 0.008, flight.end + 0.002]
    : slot(t.nodesIn, index, nodes.length);
}

/* ------------------------------------------------------------------ map */

function NodeChip({
  p,
  name,
  hub,
  range,
  phoneFlaws,
  flaws,
  style,
  className,
}: {
  p: P;
  name: NodeName;
  hub: boolean;
  range: Range;
  /** Flaws to show on phones, where some pins aren't on screen. */
  phoneFlaws: number;
  flaws: number;
  style?: CSSProperties;
  className?: string;
}) {
  const opacity = useTransform(p, range, [0, 1]);
  const scale = useTransform(p, range, [0.7, 1]);
  const flawed = flaws > 0;
  // Phones can show fewer flaws than tablets, when one of the node's pins is off screen there.
  const phoneDiffers = phoneFlaws !== flaws;
  const ring = 'border-critical ring-2 ring-critical/35';
  return (
    <m.div
      data-node={name}
      style={{ ...style, opacity, scale }}
      className={cn(
        'absolute flex -translate-1/2 items-center gap-[0.5em] rounded-full border bg-navy-800 font-display font-bold whitespace-nowrap text-cloud shadow-raised',
        hub
          ? 'border-lime/60 bg-navy-700 px-[1em] py-[0.55em]'
          : 'border-navy-500 px-[0.8em] py-[0.4em]',
        flawed &&
          (!phoneDiffers || phoneFlaws > 0
            ? ring
            : 'md:border-critical md:ring-2 md:ring-critical/35'),
        className
      )}
    >
      <span
        className={cn(
          'shrink-0 rounded-full bg-lime',
          hub ? 'size-[0.65em]' : 'size-[0.5em]'
        )}
      />
      {name}
      {flawed && (
        <span
          className={cn(
            'rounded-full bg-critical/25 px-[0.55em] py-[0.05em] font-mono font-normal text-cloud',
            phoneDiffers && phoneFlaws === 0 && 'max-md:hidden'
          )}
        >
          {phoneDiffers && phoneFlaws > 0 ? (
            <>
              <span className="md:hidden">{phoneFlaws}</span>
              <span className="max-md:hidden">{flaws}</span>
            </>
          ) : (
            flaws
          )}{' '}
          {flaws === 1 ? 'flaw' : 'flaws'}
        </span>
      )}
    </m.div>
  );
}

/** A route drawn by scaling from its start: transform only. The wrapper holds the angle so the scale stays along the line. */
function WideRoute({
  p,
  from,
  to,
  range,
}: {
  p: P;
  from: NodeName;
  to: NodeName;
  range: Range;
}) {
  const a = nodeAt(from).wide;
  const b = nodeAt(to).wide;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const scaleX = useTransform(p, range, [0, 1]);
  return (
    <div
      className="absolute origin-left" // Rounded: the browser rounds long decimals in styles, which wouldn't match the server's HTML.
      style={{
        left: u(a[0]),
        top: u(a[1]),
        width: u(+len.toFixed(3)),
        transform: `rotate(${+angle.toFixed(3)}deg)`,
      }}
    >
      <m.div
        style={{ scaleX, originX: 0 }}
        className="h-0.5 -translate-y-1/2 rounded-full bg-lime/80"
      />
    </div>
  );
}

/** A folded paper map: three panels that open out from the middle. */
function WideMap({ p, flights }: { p: P; flights: Flight[] }) {
  const [u0, u1] = t.unfold;
  const fade = useTransform(p, [u0, u0 + (u1 - u0) * 0.4], [0, 1]);
  const left = useTransform(p, [u0, u1], [92, 0]);
  const right = useTransform(p, [u0, u1], [-92, 0]);
  const centre = useTransform(p, [u0, u1], [0.9, 1]);
  const out = useTransform(p, t.mapOut, [1, 0]);
  const shrink = useTransform(p, t.mapOut, [1, 0.3]);

  const strip = 'absolute inset-y-0 w-1/3 border border-navy-500 dot-grid';
  return (
    <m.div style={{ opacity: out, scale: shrink }} className="absolute inset-0">
      <div
        className="absolute perspective-distant"
        style={{ left: u(2), top: u(3), width: u(96), height: u(74) }}
      >
        <m.div
          style={{ opacity: fade, rotateY: left, originX: 1 }}
          className={cn(strip, 'left-0 rounded-l-card bg-navy-700')}
        />
        <m.div
          style={{ opacity: fade, scaleY: centre }}
          className={cn(strip, 'left-1/3 bg-navy-600/60')}
        />
        <m.div
          style={{ opacity: fade, rotateY: right, originX: 0 }}
          className={cn(strip, 'left-2/3 rounded-r-card bg-navy-700')}
        />
      </div>
      {routes.map(([a, b], i) => (
        <WideRoute
          key={`${a}-${b}`}
          p={p}
          from={a}
          to={b}
          range={slot(t.routes, i, routes.length)}
        />
      ))}
      {nodes.map((node, i) => {
        const range = nodeRange(node.name, i, flights);
        return (
          <NodeChip
            key={`${node.name}-${range.join()}`}
            p={p}
            name={node.name}
            hub={node.hub}
            range={range}
            flaws={flawsFor(node.name, false)}
            phoneFlaws={flawsFor(node.name, false)}
            style={{
              left: u(node.wide[0]),
              top: u(node.wide[1]),
              fontSize: `max(0.8125rem, ${u(2.1)})`,
            }}
          />
        );
      })}
    </m.div>
  );
}

function CompactRoute({
  p,
  from,
  to,
  range,
}: {
  p: P;
  from: NodeName;
  to: NodeName;
  range: Range;
}) {
  const a = nodeAt(from).compact;
  const b = nodeAt(to).compact;
  const opacity = useTransform(p, range, [0, 0.85]);
  return (
    <m.line
      style={{ opacity }}
      x1={a[0]}
      y1={a[1]}
      x2={b[0]}
      y2={b[1]}
      className="stroke-lime"
      strokeWidth={2}
      vectorEffect="non-scaling-stroke"
    />
  );
}

/** Phones and tablets: the map fills the code panel's box. Node labels stay at 13px or larger. */
function CompactMap({
  p,
  flights,
  still,
}: {
  p: P;
  flights: Flight[];
  still?: boolean;
}) {
  const opacity = useTransform(
    p,
    [0.3, 0.38, t.mapOut[0], t.mapOut[0] + 0.04],
    [0, 1, 1, 0]
  );
  return (
    <m.div
      style={still ? undefined : { opacity }}
      className="absolute inset-0 overflow-hidden rounded-card border border-navy-500 bg-navy-700 dot-grid"
    >
      <svg
        className="absolute inset-0 size-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        {routes.map(([a, b], i) => (
          <CompactRoute
            key={`${a}-${b}`}
            p={p}
            from={a}
            to={b}
            range={slot(t.routes, i, routes.length)}
          />
        ))}
      </svg>
      {nodes.map((node, i) => {
        const range = nodeRange(node.name, i, flights);
        return (
          <NodeChip
            key={`${node.name}-${range.join()}`}
            p={p}
            name={node.name}
            hub={node.hub}
            range={range}
            flaws={flawsFor(node.name, false)}
            phoneFlaws={flawsFor(node.name, true)}
            className="text-body-sm"
            style={{ left: `${node.compact[0]}%`, top: `${node.compact[1]}%` }}
          />
        );
      })}
    </m.div>
  );
}

/* --------------------------------------------------------------- ship */

/** The map folds shut into the Folded Atlas "A", then steps aside for the checks. */
function FoldMark({ p }: { p: P }) {
  const [f0, f1] = t.foldIn;
  const fade = useTransform(p, [f0, f0 + 0.03], [0, 1]);
  const left = useTransform(p, [f0, f1], [-95, 0]);
  const right = useTransform(p, [f0, f1], [95, 0]);
  const route = useTransform(p, t.markIn, [0, 1]);
  const routeScale = useTransform(p, t.markIn, [0.8, 1]);
  const y = useTransform(p, t.markUp, [u(0), u(-25)]);
  const scale = useTransform(p, t.markUp, [1, 0.4]);

  return (
    <m.div
      style={{ y, scale, left: u(35), top: u(25), width: u(30), height: u(30) }}
      className="absolute"
    >
      <div className="absolute inset-0 perspective-distant">
        <m.svg
          style={{ opacity: fade, rotateY: left }}
          viewBox="0 0 120 120"
          className="absolute inset-0 size-full"
          aria-hidden
        >
          <path d="M60 12 L16 104 H36 L60 46 Z" className="fill-cloud" />
        </m.svg>
        <m.svg
          style={{ opacity: fade, rotateY: right }}
          viewBox="0 0 120 120"
          className="absolute inset-0 size-full"
          aria-hidden
        >
          <path d="M60 12 L104 104 H84 L60 46 Z" className="fill-cloud/75" />
        </m.svg>
      </div>
      <m.svg
        style={{ opacity: route, scale: routeScale }}
        viewBox="0 0 120 120"
        className="absolute inset-0 size-full"
        aria-hidden
      >
        <path
          d="M50 104 L62 84 L56 72 L60 46"
          className="stroke-lime"
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="46" r="6" className="fill-lime" />
      </m.svg>
    </m.div>
  );
}

function CheckRow({
  p,
  index,
  label,
  value,
}: {
  p: P;
  index: number;
  label: string;
  value: string;
}) {
  const at = t.ticks[index];
  const tick = [at - 0.012, at];
  const done = useTransform(p, tick, [0, 1]);
  const pending = useTransform(p, tick, [1, 0]);
  const checkScale = useTransform(p, tick, [0.6, 1]);
  const text = useTransform(p, tick, [0.6, 1]);
  const final = value === 'final';

  return (
    <li className="flex min-h-0 flex-1 items-center gap-[0.8em] border-t border-navy-500 px-[1.1em]">
      <span className="relative size-[1.25em] shrink-0">
        <m.span
          style={{ opacity: pending }}
          className="absolute inset-0 rounded-full border border-cloud-muted/60"
        />
        <m.span
          style={{ opacity: done, scale: checkScale }}
          className="absolute inset-0 flex items-center justify-center rounded-full bg-good text-navy-800"
        >
          <Check className="size-[0.8em]" strokeWidth={3} aria-hidden />
        </m.span>
      </span>
      <m.span
        style={{ opacity: text }}
        className={cn(
          'min-w-0 flex-1 truncate text-cloud',
          final && 'font-display font-bold'
        )}
      >
        {label}
      </m.span>
      {value === 'score' ? (
        <Score p={p} />
      ) : final ? (
        <m.span
          style={{ opacity: done, scale: checkScale }}
          className="inline-flex shrink-0 items-center rounded-full bg-lime px-[0.8em] py-[0.25em] font-lcd text-on-lime"
        >
          All checks passed
        </m.span>
      ) : (
        <m.span
          style={{ opacity: done }}
          className="font-lcd text-[1.25em] text-cloud tabular-nums"
        >
          {value}
        </m.span>
      )}
    </li>
  );
}

function Score({ p }: { p: P }) {
  const count = useTransform(p, t.score, [0, healthScore]);
  const shown = useTransform(count, (v) => Math.round(v));
  const fill = useTransform(p, t.score, [0, healthScore / 100]);
  return (
    <span className="flex items-center gap-[0.7em]">
      <span className="h-[0.4em] w-[5em] overflow-hidden rounded-full bg-navy-500">
        <m.span
          style={{ scaleX: fill, originX: 0 }}
          className="block size-full rounded-full bg-good"
        />
      </span>
      <m.span className="w-[1.6em] text-right font-lcd text-[1.25em] text-good tabular-nums">
        {shown}
      </m.span>
    </span>
  );
}

function Pipeline({
  p,
  mark,
  className,
  style,
}: {
  p: P;
  mark?: boolean;
  className?: string;
  style?: MotionStyle;
}) {
  return (
    <m.div
      style={style}
      className={cn(
        'flex flex-col overflow-hidden rounded-card border border-navy-500 bg-navy-700 shadow-raised',
        className
      )}
    >
      <div className="flex items-center gap-[0.7em] px-[1.1em] py-[0.7em]">
        {mark && <LogoMark size={18} />}
        <span className="min-w-0 flex-1 truncate font-mono text-cloud">
          {demoReport.repo}
        </span>
        <span className="shrink-0 font-lcd text-cloud-muted">
          Re-scan, sample
        </span>
      </div>
      <ol className="flex min-h-0 flex-1 flex-col">
        {checks.map((c, i) => (
          <CheckRow
            key={c.label}
            p={p}
            index={i}
            label={c.label}
            value={c.value}
          />
        ))}
      </ol>
    </m.div>
  );
}

/* -------------------------------------------------------------- stages */

/** Wide desktops: one 5:4 stage, every piece placed in stage units. */
export function WideStage({ p }: { p: P }) {
  const ref = useRef<HTMLDivElement>(null);
  const flights = useFlights(ref);
  const codeOut = useTransform(p, t.codeOut, [1, 0]);
  const codeScale = useTransform(p, t.codeOut, [1, 0.98]);
  const pinsOut = useTransform(
    p,
    [t.codeOut[0] - 0.04, t.codeOut[0] + 0.01],
    [1, 0]
  );
  const pipeIn = useTransform(p, t.pipelineIn, [0, 1]);
  const pipeY = useTransform(p, t.pipelineIn, [u(3), u(0)]);

  return (
    <div
      ref={ref}
      aria-hidden
      className="@container relative aspect-5/4 w-full select-none"
    >
      <WideMap p={p} flights={flights} />
      <m.div
        style={{ opacity: codeOut, scale: codeScale, originX: 0, originY: 0 }}
        className="absolute inset-0"
      >
        <WideCodePanel />
      </m.div>
      <m.div style={{ opacity: pinsOut }} className="absolute inset-0">
        <WidePins />
      </m.div>
      {flights.map((f) => (
        <Carrier key={`${f.node}-${f.left}-${f.top}`} p={p} flight={f} />
      ))}
      <FoldMark p={p} />
      <Pipeline
        p={p}
        className="absolute"
        style={{
          opacity: pipeIn,
          y: pipeY,
          left: u(12),
          top: u(25),
          width: u(76),
          height: u(52),
          fontSize: `max(0.8125rem, ${u(2)})`,
        }}
      />
    </div>
  );
}

/**
 * Phones and tablets: three panels in one box sized by the code. The lines
 * still fly into their nodes; the map cross-fades into the checks (no fold).
 */
export function CompactStage({ p }: { p: P }) {
  const ref = useRef<HTMLDivElement>(null);
  const flights = useFlights(ref);
  const codeOut = useTransform(p, t.codeOut, [1, 0]);
  const pipeIn = useTransform(
    p,
    [t.mapOut[0] + 0.05, t.mapOut[0] + 0.1],
    [0, 1]
  );
  return (
    <div ref={ref} aria-hidden className="relative select-none">
      <CompactMap p={p} flights={flights} />
      <m.div style={{ opacity: codeOut }} className="relative">
        <CompactCodePanel />
      </m.div>
      <Pipeline
        p={p}
        mark
        className="absolute inset-0 text-body-sm"
        style={{ opacity: pipeIn }}
      />
      {flights.map((f) => (
        <Carrier key={`${f.node}-${f.left}-${f.top}`} p={p} flight={f} />
      ))}
    </div>
  );
}

/** Reduced motion: each scene's final frame, as a still panel. */
export function StillScene({ scene, p }: { scene: 0 | 1 | 2; p: P }) {
  if (scene === 0) return <CompactCodePanel frozen={0.62} />;
  if (scene === 1)
    return (
      <div className="relative size-full min-h-72">
        <CompactMap p={p} flights={[]} still />
      </div>
    );
  return <Pipeline p={p} mark className="size-full min-h-72 text-body-sm" />;
}
