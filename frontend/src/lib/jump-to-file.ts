'use client';

import { useSyncExternalStore } from 'react';
import type { Severity } from '@/components/ui/SeverityBadge';

/** A file the palette can jump to. `severities` lists its findings, worst first. */
export type JumpFile = { path: string; severities: Severity[] };
export type JumpTarget = { files: JumpFile[]; onJump: (path: string) => void };

/*
 * The page that has files to jump to (today, a report) registers them here;
 * the top bar shows "Jump to file" and binds Ctrl/Cmd+K only while one is set.
 */
let target: JumpTarget | null = null;
const listeners = new Set<() => void>();

export function setJumpTarget(next: JumpTarget | null) {
  target = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useJumpTarget() {
  return useSyncExternalStore(
    subscribe,
    () => target,
    () => null
  );
}
