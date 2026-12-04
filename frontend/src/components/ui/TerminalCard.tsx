import { cn } from '@/lib/cn';

export type TerminalLine = {
  text: string;
  tone?: 'prompt' | 'muted' | 'good' | 'cloud' | 'warning' | 'critical';
};

const tone: Record<NonNullable<TerminalLine['tone']>, string> = {
  prompt: 'text-lime',
  muted: 'text-cloud-muted',
  good: 'text-good',
  cloud: 'text-cloud',
  warning: 'text-warning',
  critical: 'text-critical',
};

/**
 * A still terminal window in VT323, for page heroes: a title bar and a few
 * lines of output. Decorative by default (the page says the same in text).
 */
export function TerminalCard({
  title,
  lines,
  className,
}: {
  title: string;
  lines: TerminalLine[];
  className?: string;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        'w-full overflow-hidden rounded-card border border-navy-500 bg-navy-900 shadow-raised',
        className
      )}
    >
      <div className="flex items-center gap-3 border-b border-navy-500 bg-navy-700 px-4 py-2.5">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-navy-500" />
          <span className="size-2.5 rounded-full bg-navy-500" />
          <span className="size-2.5 rounded-full bg-navy-500" />
        </span>
        <span className="truncate font-mono text-code-sm text-cloud-muted">
          {title}
        </span>
      </div>
      <div className="px-4 py-4 font-lcd text-label-md leading-[1.35]">
        {lines.map((l, i) => (
          <p
            key={i}
            className={cn(
              'break-words whitespace-pre-wrap',
              tone[l.tone ?? 'cloud']
            )}
          >
            {l.text}
          </p>
        ))}
      </div>
    </div>
  );
}
