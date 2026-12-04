'use client';

import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import {
  domMin,
  LazyMotion,
  m,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { GitHubIcon } from '@/components/ui/BrandIcons';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Contours } from '@/components/ui/Contours';
import { cn, focusRing } from '@/lib/cn';
import { githubSignInHref } from '@/lib/site-links';
import { scenes, storySummary, t } from './data';
import { CompactStage, StillScene, WideStage } from './Scenes';

/* ---------- Tuning ---------- */

/** How tall the pinned section is: more height = more scrolling per scene. */
export const STORY_HEIGHT = { mobile: '500svh', desktop: '700svh' } as const;

/**
 * Where each scene holds still and where it hands over, as shares of the
 * section's scroll (0–1). During a scene's own range it stays fully built;
 * everything that moves between two scenes plays in the transition after it.
 */
export const STORY_RANGES = {
  scan: [0, 0.3],
  toUnderstand: [0.3, 0.4],
  understand: [0.4, 0.62],
  toShip: [0.62, 0.72],
  ship: [0.72, 1],
} as const;

/** Scroll smoothing: the scenes follow the scrollbar on this spring instead of jumping with it. */
export const STORY_SPRING = {
  stiffness: 60,
  damping: 20,
  restDelta: 0.0005,
} as const;

/* ---------------------------- */

/*
 * The scenes are choreographed on their own timeline (`t` in data.ts). These
 * are the points on it where each scene is complete and still: scene 1
 * until it starts to leave, scene 2 from its last route until it leaves,
 * scene 3 from its last check mark. The holds map onto those still stretches.
 */
const BUILT = {
  scanLeaves: t.sceneTwo - 0.01,
  understandBuilt: t.routes[1],
  understandLeaves: t.sceneThree - 0.01,
  shipBuilt: t.ticks[t.ticks.length - 1],
};
const SCROLL_STOPS = [
  STORY_RANGES.scan[0],
  STORY_RANGES.scan[1],
  STORY_RANGES.understand[0],
  STORY_RANGES.understand[1],
  STORY_RANGES.ship[0],
  STORY_RANGES.ship[1],
];
const STORY_STOPS = [
  0,
  BUILT.scanLeaves,
  BUILT.understandBuilt,
  BUILT.understandLeaves,
  BUILT.shipBuilt,
  1,
];

/** The section after the story; the skip link lands here. */
export const AFTER_STORY_ID = 'after-intro';

type P = MotionValue<number>;

/**
 * 0 when the section's top reaches the top of the window, 1 when its end
 * reaches the bottom. Derived from plain scrollY on purpose: given a
 * `target`, framer-motion 13 moves scrollYProgress onto a native
 * ViewTimeline animation, which throws on this story's keyframe ranges
 * ("Offsets must be monotonically non-decreasing").
 */
function useStoryProgress(ref: React.RefObject<HTMLElement | null>) {
  const { scrollY } = useScroll();
  const box = useRef({ top: 0, distance: 1 });
  const p = useTransform(scrollY, (y) =>
    Math.min(1, Math.max(0, (y - box.current.top) / box.current.distance))
  );

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      box.current = {
        top: el.getBoundingClientRect().top + window.scrollY,
        distance: Math.max(1, el.offsetHeight - window.innerHeight),
      };
      // Re-run the transform with the new box.
      scrollY.set(window.scrollY);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref, scrollY]);

  return p;
}

/** Scroll progress, smoothed by a spring, then mapped onto the scenes' timeline with a hold on each scene. */
function useStoryTime(ref: React.RefObject<HTMLElement | null>) {
  const raw = useStoryProgress(ref);
  const smooth = useSpring(raw, STORY_SPRING);
  return useTransform(smooth, SCROLL_STOPS, STORY_STOPS);
}

/** Opacity for scene `i`: in when it starts, out when the next starts (the last one stays). */
function useSceneOpacity(p: P, i: number) {
  const starts = [0, t.sceneTwo, t.sceneThree];
  const fadeIn = i === 0 ? [-1, 0] : [starts[i], starts[i] + 0.05];
  const fadeOut =
    i === 2 ? [2, 3] : [starts[i + 1] - 0.01, starts[i + 1] + 0.03];
  return useTransform(p, [...fadeIn, ...fadeOut], [i === 0 ? 1 : 0, 1, 1, 0]);
}

/** Swaps in place: one word or caption at a time, with a short lift. */
function SceneSwap({
  p,
  i,
  className,
  children,
}: {
  p: P;
  i: number;
  className?: string;
  children: React.ReactNode;
}) {
  const opacity = useSceneOpacity(p, i);
  const y = useTransform(opacity, [0, 1], [6, 0]);
  return (
    <m.span
      style={{ opacity, y }}
      className={cn('col-start-1 row-start-1', className)}
    >
      {children}
    </m.span>
  );
}

/** Tablets and up: the words stack up as you go, ending on the full line. */
function StackedWord({
  p,
  i,
  className,
  children,
  ref,
}: {
  p: P;
  i: number;
  className?: string;
  children: React.ReactNode;
  ref?: React.Ref<HTMLSpanElement>;
}) {
  // After the caption below has made room (CopyColumn), so the word never lands on it.
  const start = [0, t.sceneTwo, t.sceneThree][i] + 0.025;
  const opacity = useTransform(p, [start, start + 0.035], [i === 0 ? 1 : 0, 1]);
  const y = useTransform(opacity, [0, 1], [10, 0]);
  return (
    <m.span ref={ref} style={{ opacity, y }} className={cn('block', className)}>
      {children}
    </m.span>
  );
}

/**
 * The words, caption and buttons. On tablets and up the words stack, and
 * the lines not shown yet would leave a gap above the caption; instead the
 * caption and buttons ride up under the last word shown, and the whole
 * group shifts down by half as much so it stays centred. Transforms only.
 * On phones one word swaps in place, so the stacked line height reads 0.
 */
function CopyColumn({ p }: { p: P }) {
  const lineRef = useRef<HTMLSpanElement>(null);
  const lineH = useMotionValue(0);
  // The caption drops first; the next word fades in once there's room (StackedWord).
  const shown = useTransform(
    p,
    [t.sceneTwo, t.sceneTwo + 0.03, t.sceneThree, t.sceneThree + 0.03],
    [0, 1, 1, 2]
  );
  const missing = useTransform(
    [shown, lineH],
    ([s, l]: number[]) => (2 - s) * l
  );
  const centre = useTransform(missing, (h) => h / 2);
  const lift = useTransform(missing, (h) => -h);

  // Declared after the transforms: effects run in order, and they must be
  // subscribed to lineH before the first measurement is set.
  useLayoutEffect(() => {
    const el = lineRef.current;
    if (!el) return;
    const measure = () => lineH.set(el.offsetHeight);
    measure();
    void document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [lineH]);

  return (
    <m.div
      style={{ y: centre }}
      className="flex flex-col gap-4 md:col-span-5 md:gap-5"
    >
      <div aria-hidden className="font-display font-bold">
        <span className="grid text-hero-word md:hidden">
          {scenes.map((s, i) => (
            <SceneSwap
              key={s.word}
              p={p}
              i={i}
              className={i === 1 ? 'text-lime' : 'text-cloud'}
            >
              {s.word}
            </SceneSwap>
          ))}
        </span>
        <span className="hidden text-story-word md:block">
          {scenes.map((s, i) => (
            <StackedWord
              key={s.word}
              ref={i === 0 ? lineRef : undefined}
              p={p}
              i={i}
              className={i === 1 ? 'text-lime' : 'text-cloud'}
            >
              {s.word}
            </StackedWord>
          ))}
        </span>
      </div>

      <m.div style={{ y: lift }} className="flex flex-col gap-4 md:gap-5">
        <p className="grid max-w-[36ch] font-mono text-body-md text-cloud-muted md:text-body-lg">
          {scenes.map((s, i) => (
            <SceneSwap key={s.word} p={p} i={i}>
              {s.caption}
            </SceneSwap>
          ))}
        </p>
        <Ctas className="xl:mt-2" />
      </m.div>
    </m.div>
  );
}

function SkipStory() {
  return (
    <a
      href={`#${AFTER_STORY_ID}`}
      onClick={(e) => {
        const el = document.getElementById(AFTER_STORY_ID);
        if (!el) return;
        e.preventDefault();
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: 'start' });
      }}
      className={cn(
        'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 font-lcd text-label-sm text-cloud-muted',
        'transition-colors duration-100 ease-out ui-hover:bg-navy-600 ui-hover:text-cloud',
        focusRing
      )}
    >
      Skip intro
      <ArrowDown size={16} aria-hidden />
    </a>
  );
}

function Ctas({ className }: { className?: string }) {
  return (
    <div
      className={cn('flex flex-wrap items-center gap-2.5 sm:gap-3', className)}
    >
      <Button
        href={githubSignInHref}
        leadingIcon={<GitHubIcon size={16} />}
        className="max-sm:px-4"
      >
        Connect GitHub
      </Button>
      <Button href="/demo" variant="secondary" className="max-sm:px-4">
        <span className="max-sm:hidden">See a sample report</span>
        <span className="sm:hidden">Sample report</span>
      </Button>
    </div>
  );
}

/**
 * Landing hero: "Scan. Understand. Ship." told as you scroll. A tall
 * section (STORY_HEIGHT) holds a pinned frame; native scrolling drives
 * every scene, each holding still for its range (STORY_RANGES), so nothing
 * hijacks the wheel and the skip link jumps past it. Only transform and
 * opacity animate. With reduced motion the section is replaced by three
 * still panels.
 */
export function HeroStory() {
  const ref = useRef<HTMLElement>(null);
  const p = useStoryTime(ref);

  // m.* components only render motion values under LazyMotion; domMin is the renderer alone.
  return (
    <LazyMotion features={domMin} strict>
      <section
        ref={ref}
        aria-labelledby="hero-title"
        className="relative h-(--story-h) md:h-(--story-h-md) motion-reduce:hidden"
        style={
          {
            '--story-h': STORY_HEIGHT.mobile,
            '--story-h-md': STORY_HEIGHT.desktop,
          } as CSSProperties
        }
      >
        <h1 id="hero-title" className="sr-only">
          Scan. Understand. Ship.
        </h1>
        <p className="sr-only">{storySummary}</p>

        <div className="sticky top-0 flex h-svh flex-col overflow-hidden">
          {/* Contours on the stage side only, away from the words and caption. */}
          <Contours className="[mask-image:linear-gradient(to_bottom,transparent_40%,black_70%)] md:[mask-image:linear-gradient(to_right,transparent_30%,black_60%)]" />

          <div className="container-page relative flex min-h-0 w-full flex-1 flex-col gap-5 pt-24 md:grid md:grid-cols-12 md:items-center md:gap-6 xl:gap-10">
            <CopyColumn p={p} />
            {/* Phones and tablets: the compact stage. Wide desktops: the full stage. */}
            <div className="md:col-span-7 xl:hidden">
              <CompactStage p={p} />
            </div>
            <div className="mx-auto hidden w-full max-w-[calc((100svh-10rem)*1.25)] xl:col-span-7 xl:block">
              <WideStage p={p} />
            </div>
          </div>

          <div className="container-page relative flex w-full justify-end pt-3 pb-3 md:pb-5">
            <SkipStory />
          </div>
        </div>
      </section>

      <StillStory />
    </LazyMotion>
  );
}

/** Reduced motion: the same three scenes as still panels, no pinning. */
function StillStory() {
  const mapDone = useMotionValue(0.6);
  const shipDone = useMotionValue(1);
  return (
    <section
      aria-labelledby="hero-title-still"
      className="container-page pt-28 pb-16 motion-safe:hidden md:pt-32"
    >
      <h1
        id="hero-title-still"
        className="font-display text-hero-word font-bold md:text-hero-word-wide"
      >
        Scan. <span className="text-lime">Understand.</span> Ship.
      </h1>
      <p className="mt-4 max-w-[52ch] font-mono text-body-lg text-cloud-muted">
        Connect GitHub and CodeAtlas maps what your code does: capabilities,
        security flaws and missing logic, each pinned to its file and line.
      </p>
      <Ctas className="mt-6" />

      <ol className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-3">
        {scenes.map((s, i) => (
          <li key={s.word} className="min-w-0">
            <Card padding="md" className="flex h-full min-w-0 flex-col gap-4">
              <div>
                <h2 className="font-display text-headline-lg font-bold text-cloud">
                  {s.word}
                </h2>
                <p className="mt-1 font-mono text-body-md text-cloud-muted">
                  {s.caption}
                </p>
              </div>
              <div aria-hidden className="flex flex-1 flex-col">
                <StillScene
                  scene={i as 0 | 1 | 2}
                  p={i === 1 ? mapDone : shipDone}
                />
              </div>
            </Card>
          </li>
        ))}
      </ol>
    </section>
  );
}
