import React from 'react';

export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-navy-700 border border-navy-500 rounded-card p-6 shadow-sm flex flex-col justify-between space-y-4 animate-pulse motion-reduce:animate-none"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-5 w-1/2 bg-navy-600 rounded-md"></div>
              <div className="h-5 w-16 bg-navy-600 rounded-full"></div>
            </div>
            <div className="h-4 w-3/4 bg-navy-600/60 rounded"></div>
            <div className="h-4 w-5/6 bg-navy-600/60 rounded"></div>
          </div>
          <div className="pt-4 border-t border-navy-500 flex items-center justify-between">
            <div className="h-4 w-24 bg-navy-600 rounded"></div>
            <div className="h-8 w-20 bg-navy-600 rounded-xl"></div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({
  rows = 5,
  cols = 4,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="bg-navy-700 border border-navy-500 rounded-card overflow-hidden shadow-sm animate-pulse motion-reduce:animate-none w-full">
      <div className="p-4 border-b border-navy-500 bg-navy-800 flex items-center gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-4 bg-navy-600 rounded flex-1"></div>
        ))}
      </div>
      <div className="divide-y divide-navy-500">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="p-4 flex items-center gap-4">
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className="h-4 bg-navy-600/60 rounded flex-1"></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function GraphSkeleton() {
  return (
    <div className="w-full h-150 bg-navy-700 border border-navy-500 rounded-card p-8 relative flex flex-col items-center justify-center animate-pulse motion-reduce:animate-none">
      <div className="absolute top-6 left-6 flex items-center gap-3">
        <div className="w-28 h-9 bg-navy-600 rounded-xl"></div>
        <div className="w-24 h-9 bg-navy-600/60 rounded-xl"></div>
      </div>
      <div className="flex flex-col items-center gap-8">
        <div className="w-48 h-20 bg-info-tint border border-navy-500 rounded-card"></div>
        <div className="w-0.5 h-10 bg-navy-500"></div>
        <div className="flex gap-12">
          <div className="w-44 h-18 bg-good-tint border border-navy-500 rounded-card"></div>
          <div className="w-44 h-18 bg-navy-600 border border-navy-500 rounded-card"></div>
        </div>
        <div className="w-0.5 h-10 bg-navy-500"></div>
        <div className="w-48 h-20 bg-warning-tint border border-navy-500 rounded-card"></div>
      </div>
      <span className="text-xs font-semibold text-textmuted mt-6">
        Constructing semantic architecture map…
      </span>
    </div>
  );
}

/** Placeholder rows for a RepoRow list while it loads. Hidden from screen readers; announce loading separately. */
export function RepoRowSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <ul aria-hidden className="divide-y divide-navy-500">
      {Array.from({ length: rows }).map((_, i) => (
        <li
          key={i}
          className="flex min-h-[4.75rem] items-center gap-4 px-4 py-3 sm:px-5"
        >
          <span className="size-4.5 shrink-0 rounded bg-navy-600" />
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <span
              className="h-3.5 rounded bg-navy-600 animate-pulse motion-reduce:animate-none"
              style={{ width: `${[46, 58, 38, 52, 42, 60][i % 6]}%` }}
            />
            <span className="h-3 w-32 rounded bg-navy-600/60 animate-pulse motion-reduce:animate-none" />
          </span>
          <span className="h-8 w-[5.5rem] shrink-0 rounded-full border border-navy-500" />
        </li>
      ))}
    </ul>
  );
}
