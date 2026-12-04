'use client';

import { useEffect, useRef, type ReactNode } from 'react';

type Spark = { x: number; y: number; angle: number; start: number };

type ClickSparkProps = {
  /** A CSS custom property holding the colour, e.g. --color-cloud-muted. */
  colorVar?: string;
  sparkSize?: number;
  sparkRadius?: number;
  sparkCount?: number;
  duration?: number;
  children?: ReactNode;
};

const easeOut = (t: number) => t * (2 - t);

/**
 * A short burst of lines where you click. Decorative: a viewport-sized,
 * hidden-from-AT canvas that only animates while sparks are alive, and
 * not at all with prefers-reduced-motion.
 */
export default function ClickSpark({
  colorVar = '--color-cloud-muted',
  sparkSize = 12,
  sparkRadius = 20,
  sparkCount = 8,
  duration = 400,
  children,
}: ClickSparkProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const color =
      getComputedStyle(document.documentElement)
        .getPropertyValue(colorVar)
        .trim() || 'currentColor';
    let sparks: Spark[] = [];
    let frame = 0;
    let dpr = 1;

    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };

    const draw = (now: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      sparks = sparks.filter((s) => {
        const t = (now - s.start) / duration;
        if (t >= 1) return false;
        const e = easeOut(Math.max(t, 0));
        const d = e * sparkRadius;
        const len = sparkSize * (1 - e);
        ctx.beginPath();
        ctx.moveTo(s.x + d * Math.cos(s.angle), s.y + d * Math.sin(s.angle));
        ctx.lineTo(
          s.x + (d + len) * Math.cos(s.angle),
          s.y + (d + len) * Math.sin(s.angle)
        );
        ctx.stroke();
        return true;
      });
      frame = sparks.length ? requestAnimationFrame(draw) : 0;
    };

    const onClick = (e: globalThis.MouseEvent) => {
      // Keyboard "clicks" report 0,0; only spark for pointer clicks.
      if (reduced.matches || (e.clientX === 0 && e.clientY === 0)) return;
      const start = performance.now();
      for (let i = 0; i < sparkCount; i++) {
        sparks.push({
          x: e.clientX,
          y: e.clientY,
          angle: (2 * Math.PI * i) / sparkCount,
          start,
        });
      }
      if (!frame) frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    document.addEventListener('click', onClick);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('click', onClick);
    };
  }, [colorVar, sparkSize, sparkRadius, sparkCount, duration]);

  return (
    <>
      {children}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9999] size-full select-none print:hidden"
      />
    </>
  );
}
