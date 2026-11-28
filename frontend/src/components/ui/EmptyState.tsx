import React from 'react';
import Link from 'next/link';
import { LucideIcon, ArrowRight, FolderPlus } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon = FolderPlus,
  title,
  description,
  actionHref,
  actionLabel,
  onAction,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`bg-surface border border-dashed border-bordercolor rounded-2xl p-10 md:p-14 text-center flex flex-col items-center justify-center max-w-xl mx-auto shadow-sm ${className}`}
    >
      <div className="w-16 h-16 rounded-2xl bg-primarylight text-primary flex items-center justify-center mb-5 border border-primary/20 shadow-sm">
        <Icon size={28} />
      </div>
      <h3 className="text-xl font-bold font-heading text-textmain mb-2">{title}</h3>
      <p className="text-sm text-textmuted max-w-md mb-6 leading-relaxed">{description}</p>
      
      {actionHref && actionLabel && (
        <Link href={actionHref} className="btn-primary px-6 py-2.5 text-sm rounded-xl">
          <span>{actionLabel}</span>
          <ArrowRight size={16} />
        </Link>
      )}

      {!actionHref && onAction && actionLabel && (
        <button onClick={onAction} className="btn-primary px-6 py-2.5 text-sm rounded-xl">
          <span>{actionLabel}</span>
          <ArrowRight size={16} />
        </button>
      )}
    </div>
  );
}
