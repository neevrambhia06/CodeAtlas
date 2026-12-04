'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { buttonClasses } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

type BackButtonProps = {
  label?: string;
  href?: string;
  className?: string;
};

/** Goes to `href`, or back in history. Styled as a ghost <Button>. */
export function BackButton({
  label = 'Back',
  href,
  className,
}: BackButtonProps) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => (href ? router.push(href) : router.back())}
      className={cn(
        buttonClasses({ variant: 'ghost' }),
        'group -ml-3 gap-2',
        className
      )}
    >
      <ArrowLeft
        size={16}
        aria-hidden
        className="transition-transform duration-150 ease-out group-hover:-translate-x-0.5"
      />
      {label}
    </button>
  );
}
