'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

/**
 * A soft lime light on a card's border that follows the pointer. Put it
 * inside a `group/glow relative` card. Only a 1px ring shows (edge-mask);
 * the light moves by transform, written once per frame, never through
 * React state. Mouse and pen only, and off under reduced motion.
 */
export function PointerGlow({ className }: { className?: string }) {
  const ringRef = useRef<HTMLSpanElement>(null);
  const lightRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ring = ringRef.current;
    const light = lightRef.current;
    const host = ring?.parentElement;
    if (!ring || !light || !host) return;
    if (
      !window.matchMedia(
        '(hover: hover) and (prefers-reduced-motion: no-preference)'
      ).matches
    )
      return;

    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = host.getBoundingClientRect();
        light.style.transform = `translate(${e.clientX - box.left}px, ${e.clientY - box.top}px)`;
      });
    };
    host.addEventListener('pointermove', move);
    return () => {
      host.removeEventListener('pointermove', move);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <span
      ref={ringRef}
      aria-hidden
      className={cn(
        'pointer-events-none absolute -inset-px overflow-hidden rounded-[inherit] edge-mask',
        'opacity-0 transition-opacity duration-200 ease-out group-hover/glow:opacity-100 motion-reduce:hidden',
        className
      )}
    >
      <span
        ref={lightRef}
        className="absolute top-0 left-0 size-72 -translate-1/2 rounded-full bg-radial from-lime/80 to-transparent to-70%"
      />
    </span>
  );
}
