import React from 'react';

export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full animate-fade-in">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-surface border border-bordercolor rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4 animate-pulse"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-5 w-1/2 bg-slate-200 dark:bg-slate-700 rounded-md"></div>
              <div className="h-5 w-16 bg-slate-200 dark:bg-slate-700 rounded-full"></div>
            </div>
            <div className="h-4 w-3/4 bg-slate-100 dark:bg-slate-800 rounded"></div>
            <div className="h-4 w-5/6 bg-slate-100 dark:bg-slate-800 rounded"></div>
          </div>
          <div className="pt-4 border-t border-bordercolor flex items-center justify-between">
            <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded"></div>
            <div className="h-8 w-20 bg-slate-200 dark:bg-slate-700 rounded-xl"></div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-surface border border-bordercolor rounded-2xl overflow-hidden shadow-sm animate-pulse w-full">
      <div className="p-4 border-b border-bordercolor bg-surfaceraised flex items-center gap-4">
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-4 bg-slate-200 dark:bg-slate-700 rounded flex-1"></div>
        ))}
      </div>
      <div className="divide-y divide-bordercolor">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="p-4 flex items-center gap-4">
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className="h-4 bg-slate-100 dark:bg-slate-800 rounded flex-1"></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function GraphSkeleton() {
  return (
    <div className="w-full h-[600px] bg-surface border border-bordercolor rounded-2xl p-8 relative flex flex-col items-center justify-center animate-pulse">
      <div className="absolute top-6 left-6 flex items-center gap-3">
        <div className="w-28 h-9 bg-slate-200 dark:bg-slate-700 rounded-xl"></div>
        <div className="w-24 h-9 bg-slate-100 dark:bg-slate-800 rounded-xl"></div>
      </div>
      <div className="flex flex-col items-center gap-8">
        <div className="w-48 h-20 bg-blue-100/60 dark:bg-blue-900/30 border-2 border-blue-200 dark:border-blue-800 rounded-2xl"></div>
        <div className="w-0.5 h-10 bg-slate-300 dark:bg-slate-700"></div>
        <div className="flex gap-12">
          <div className="w-44 h-18 bg-teal-100/60 dark:bg-teal-900/30 border-2 border-teal-200 dark:border-teal-800 rounded-2xl"></div>
          <div className="w-44 h-18 bg-purple-100/60 dark:bg-purple-900/30 border-2 border-purple-200 dark:border-purple-800 rounded-2xl"></div>
        </div>
        <div className="w-0.5 h-10 bg-slate-300 dark:bg-slate-700"></div>
        <div className="w-48 h-20 bg-amber-100/60 dark:bg-amber-900/30 border-2 border-amber-200 dark:border-amber-800 rounded-2xl"></div>
      </div>
      <span className="text-xs font-semibold text-textmuted mt-6">Constructing semantic architecture map…</span>
    </div>
  );
}
