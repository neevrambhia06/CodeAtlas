import Link from 'next/link';
import type { ReactNode } from 'react';
import { CodebaseMap } from '@/components/ui/CodebaseMap';
import { EditorialImage } from '@/components/ui/EditorialImage';
import { Logo } from '@/components/ui/Logo';
import { cn, focusRing } from '@/lib/cn';
import { editorialImages } from '@/lib/images';
import { SkipLink } from './SkipLink';

/**
 * Sign up / log in: editorial photo panel on the left (from 768px), form
 * panel on the right. The photo panel stays put while a long form scrolls.
 */
export function AuthLayout({ children }: { children: ReactNode }) {
  const photo = editorialImages.auth;

  return (
    <div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] bg-navy-800 text-cloud md:grid-cols-[minmax(0,1fr)_26rem] lg:grid-cols-2">
      <SkipLink />

      <aside className="relative hidden overflow-hidden border-r border-navy-500 md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:justify-between md:p-10 lg:p-12">
        <EditorialImage
          src={photo.src}
          alt={photo.alt}
          sizes="(min-width: 1024px) 50vw, calc(100vw - 26rem)"
          priority
          position="40% 50%"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-b from-navy-900/70 via-navy-900/10 to-navy-900/90"
        />

        <CodebaseMap className="relative hidden lg:block" />

        <div className="relative mt-auto">
          <p className="font-display text-display-md font-bold text-cloud lg:text-display-lg">
            Your code. <span className="text-lime">Mapped.</span>
          </p>
          <p className="mt-4 max-w-md font-lcd text-label-lg text-cloud-muted">
            Capabilities, security flaws and missing logic, pinned to file and
            line.
          </p>
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col px-6 py-6 sm:px-10 md:py-10">
        <header>
          <Link
            href="/"
            aria-label="CodeAtlas home"
            className={cn(
              'inline-flex min-h-11 items-center rounded-full',
              focusRing
            )}
          >
            <Logo />
          </Link>
        </header>
        <main
          id="main"
          tabIndex={-1}
          className="flex flex-1 items-center justify-center py-10 outline-none"
        >
          <div className="w-full max-w-[25rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
