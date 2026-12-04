import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { ArrowUpRight, LoaderCircle } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';

export type ButtonVariant =
  'primary' | 'inverse' | 'secondary' | 'outline' | 'ghost' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'group/button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-lcd ' +
  'transition-colors duration-100 ease-out select-none ' +
  'disabled:pointer-events-none aria-disabled:pointer-events-none ' +
  'disabled:opacity-40 aria-disabled:opacity-40';

const variants: Record<ButtonVariant, string> = {
  // The only lime fill in the system. One per view.
  primary: 'rounded-full bg-lime text-on-lime ui-hover:bg-lime-hover',
  // Cloud fill: a strong second action (Continue with GitHub) next to a lime primary.
  inverse: 'rounded-full bg-cloud text-navy-800 ui-hover:bg-cloud-muted',
  secondary:
    'rounded-full border border-cloud/60 text-cloud ui-hover:border-cloud ui-hover:bg-navy-600',
  // Outlined until hovered or focused, then lime: for an action repeated on every
  // row (Review), so a list shows one lime button at a time, not twenty.
  outline:
    'rounded-full border border-cloud/60 text-cloud ' +
    'ui-hover:border-lime ui-hover:bg-lime ui-hover:text-on-lime ' +
    'ui-focus:border-lime ui-focus:bg-lime ui-focus:text-on-lime',
  ghost:
    'rounded-full text-cloud-muted ui-hover:bg-navy-600 ui-hover:text-cloud',
  // Inline lime text link with the ↗ arrow (marketing CTAs, "Compare plans").
  link: 'rounded-sm text-lime ui-hover:text-lime-hover underline-offset-4 ui-hover:underline',
};

const sizes: Record<ButtonSize, string> = {
  // 44px tap targets below desktop; compact on desktop where a pointer is likely.
  sm: 'h-11 px-4 text-label-sm lg:h-9 lg:px-3.5',
  md: 'h-11 px-5 text-label-md',
  lg: 'h-12 px-6 text-label-lg',
};

const linkSizes: Record<ButtonSize, string> = {
  // Stand-alone links still get a 44px-tall target.
  sm: 'min-h-11 text-label-sm',
  md: 'min-h-11 text-label-md',
  lg: 'min-h-11 text-label-lg',
};

const iconSize: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 18 };

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Icon before the label. */
  leadingIcon?: ReactNode;
  /** Icon after the label. The link variant shows ↗ unless this is set or `arrow` is false. */
  trailingIcon?: ReactNode;
  /** Link variant only: show the ↗ arrow (default true). */
  arrow?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  className?: string;
  children: ReactNode;
};

type AsButton = CommonProps &
  Omit<ComponentProps<'button'>, keyof CommonProps> & { href?: undefined };
type AsLink = CommonProps &
  Omit<ComponentProps<typeof Link>, keyof CommonProps> & {
    href: string;
    disabled?: boolean;
  };

export type ButtonProps = AsButton | AsLink;

export function buttonClasses({
  variant = 'primary',
  size = 'md',
  fullWidth,
  className,
}: Pick<CommonProps, 'variant' | 'size' | 'fullWidth' | 'className'>) {
  return cn(
    base,
    focusRing,
    variants[variant],
    variant === 'link' ? linkSizes[size] : sizes[size],
    fullWidth && 'w-full',
    className
  );
}

export function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    leadingIcon,
    trailingIcon,
    arrow = true,
    loading = false,
    fullWidth,
    className,
    children,
    ...rest
  } = props;

  const classes = buttonClasses({ variant, size, fullWidth, className });
  const px = iconSize[size];

  const trailing =
    trailingIcon ??
    (variant === 'link' && arrow ? (
      <ArrowUpRight
        size={px}
        aria-hidden
        className="transition-transform duration-100 ease-out group-hover/button:-translate-y-0.5 group-hover/button:translate-x-0.5 motion-reduce:transition-none"
      />
    ) : null);

  const content = (
    <>
      {loading ? (
        <LoaderCircle
          size={px}
          aria-hidden
          className="animate-spin motion-reduce:animate-none"
        />
      ) : (
        leadingIcon
      )}
      <span>{children}</span>
      {!loading && trailing}
    </>
  );

  if (typeof rest.href === 'string') {
    const { disabled, ...linkProps } = rest as Omit<AsLink, keyof CommonProps>;
    const inactive = disabled || loading;
    return (
      <Link
        {...linkProps}
        className={classes}
        aria-disabled={inactive || undefined}
        aria-busy={loading || undefined}
        tabIndex={inactive ? -1 : linkProps.tabIndex}
      >
        {content}
      </Link>
    );
  }

  const {
    type = 'button',
    disabled,
    ...buttonProps
  } = rest as Omit<AsButton, keyof CommonProps>;
  return (
    <button
      {...buttonProps}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {content}
    </button>
  );
}
