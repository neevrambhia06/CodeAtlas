import { cn } from '@/lib/cn';

/**
 * The Folded Atlas mark: two folded map panels forming an "A", with the
 * lime route climbing to a pinned node. From the Stitch brand sheet.
 */
export function LogoMark({
  size = 24,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden
      className={cn('shrink-0', className)}
    >
      <path d="M60 12 L16 104 H36 L60 46 Z" className="fill-cloud" />
      <path d="M60 12 L104 104 H84 L60 46 Z" className="fill-cloud/75" />
      <path
        d="M50 104 L62 84 L56 72 L60 46"
        className="stroke-lime"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="46" r="6" className="fill-lime" />
    </svg>
  );
}

/** Mark + "CodeAtlas" wordmark. Wrap it in a link; it carries no semantics of its own. */
export function Logo({
  size = 24,
  wordmark = true,
  className,
}: {
  size?: number;
  wordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} />
      {wordmark && (
        <span className="font-display text-headline-sm font-bold tracking-tight text-cloud">
          CodeAtlas
        </span>
      )}
    </span>
  );
}
