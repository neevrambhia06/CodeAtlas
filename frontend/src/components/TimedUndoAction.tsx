'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type TimedUndoActionProps = {
  itemTitle: string;
  durationSeconds?: number;
  onConfirmDelete: () => void;
  onCancelUndo: () => void;
};

/** A countdown toast: the delete happens when it runs out, unless you undo. */
export function TimedUndoAction({
  itemTitle,
  durationSeconds = 5,
  onConfirmDelete,
  onCancelUndo,
}: TimedUndoActionProps) {
  const [timeLeft, setTimeLeft] = useState(durationSeconds);
  const [isUndone, setIsUndone] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (isUndone) return;
    if (timeLeft <= 0) {
      onConfirmDelete();
      return;
    }
    const timer = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [timeLeft, isUndone, onConfirmDelete]);

  if (!mounted) return null;

  const shell =
    'fixed right-4 bottom-4 left-4 z-50 overflow-hidden rounded-card border border-navy-500 bg-navy-700 text-cloud shadow-raised sm:left-auto sm:w-96';

  if (isUndone) {
    return createPortal(
      <div
        role="status"
        className={`${shell} flex items-center gap-3 px-5 py-4 font-mono text-body-md`}
      >
        <CheckCircle2 size={18} aria-hidden className="shrink-0 text-good" />
        <span className="min-w-0 truncate">Kept “{itemTitle}”</span>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div role="status" className={shell}>
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-critical-tint text-critical">
            <Trash2 size={16} aria-hidden />
          </span>
          <div className="min-w-0">
            <p
              className="font-lcd text-label-sm text-cloud-muted"
              aria-live="off"
            >
              Deleting in {timeLeft}s
            </p>
            <p className="truncate font-mono text-body-md text-cloud">
              {itemTitle}
            </p>
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leadingIcon={<RotateCcw size={14} aria-hidden />}
          onClick={() => {
            setIsUndone(true);
            onCancelUndo();
          }}
        >
          Undo
        </Button>
      </div>
      <div className="h-1 w-full bg-navy-600" aria-hidden>
        <div
          className="h-full bg-cloud-muted transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
          style={{ width: `${(timeLeft / durationSeconds) * 100}%` }}
        />
      </div>
    </div>,
    document.body
  );
}
