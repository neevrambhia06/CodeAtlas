'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Menu as MenuIcon, X } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';
import { useSession } from '@/lib/session';
import { githubSignInHref, marketingNav } from '@/lib/site-links';
import { GitHubIcon } from './BrandIcons';
import { Button } from './Button';
import { GlassCard } from './GlassCard';
import { Logo } from './Logo';

const linkClasses =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm font-lcd text-label-md text-cloud/80 transition-colors duration-100 ease-out ui-hover:text-cloud';

/**
 * Marketing navbar: a floating glass pill, links left, logo dead centre,
 * actions right. Under 768px the links and actions move into a sheet
 * (a modal <dialog>, so focus is trapped and Escape closes it).
 */
export function Navbar() {
  const session = useSession({ silent: true });
  const signedIn = session.status === 'authenticated';
  const pathname = usePathname();
  const [sheetOpen, setSheetOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (sheetOpen && !dialog.open) dialog.showModal();
    if (!sheetOpen && dialog.open) dialog.close();
  }, [sheetOpen]);

  // Close the sheet after navigating, and if the window grows past mobile.
  useEffect(() => setSheetOpen(false), [pathname]);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 768px)');
    const onChange = () => wide.matches && setSheetOpen(false);
    wide.addEventListener('change', onChange);
    return () => wide.removeEventListener('change', onChange);
  }, []);

  const actions = (inSheet: boolean) =>
    signedIn ? (
      <Button
        href="/dashboard"
        size={inSheet ? 'lg' : 'sm'}
        fullWidth={inSheet}
      >
        Open app
      </Button>
    ) : (
      <>
        <Link
          href="/login"
          className={cn(
            focusRing,
            inSheet
              ? 'flex h-12 items-center justify-center rounded-full border border-cloud/60 font-lcd text-label-lg text-cloud'
              : linkClasses
          )}
        >
          Sign in
        </Link>
        <Button
          href={githubSignInHref}
          size={inSheet ? 'lg' : 'sm'}
          fullWidth={inSheet}
          leadingIcon={<GitHubIcon size={inSheet ? 18 : 14} />}
        >
          Connect GitHub
        </Button>
      </>
    );

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4 md:px-6 md:pt-6">
      <GlassCard
        as="nav"
        shape="pill"
        aria-label="Main"
        className="mx-auto grid h-14 max-w-5xl grid-cols-[1fr_auto_1fr] items-center"
      >
        <ul className="hidden items-center gap-5 md:flex lg:gap-7">
          {marketingNav.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                prefetch={link.planned ? false : undefined}
                className={cn(linkClasses, focusRing)}
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/"
          aria-label="CodeAtlas home"
          className={cn(
            'col-start-2 flex min-h-11 items-center justify-self-center rounded-full',
            focusRing
          )}
        >
          <Logo />
        </Link>

        <div className="col-start-3 flex items-center justify-self-end gap-5">
          <div className="hidden items-center gap-5 md:flex">
            {actions(false)}
          </div>
          <button
            type="button"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            onClick={() => setSheetOpen(true)}
            className={cn(
              'flex size-11 items-center justify-center rounded-full text-cloud ui-hover:bg-navy-600 md:hidden',
              focusRing
            )}
          >
            <MenuIcon size={20} aria-hidden />
          </button>
        </div>
      </GlassCard>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClose={() => setSheetOpen(false)}
        onClick={(event) =>
          event.target === event.currentTarget && setSheetOpen(false)
        }
        className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-4 backdrop:bg-navy-900/80 backdrop:backdrop-blur-sm md:hidden"
      >
        {sheetOpen && (
          <GlassCard className="flex animate-sheet-in flex-col gap-8 p-4 motion-reduce:animate-none">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center">
              <Link
                href="/"
                aria-label="CodeAtlas home"
                className={cn('col-start-2 rounded-full', focusRing)}
              >
                <Logo />
              </Link>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setSheetOpen(false)}
                className={cn(
                  'col-start-3 flex size-11 items-center justify-center justify-self-end rounded-full text-cloud ui-hover:bg-navy-600',
                  focusRing
                )}
              >
                <X size={20} aria-hidden />
              </button>
            </div>

            <ul className="flex flex-col">
              {marketingNav.map((link) => (
                <li
                  key={link.href}
                  className="border-b border-navy-500 last:border-b-0"
                >
                  <Link
                    href={link.href}
                    prefetch={link.planned ? false : undefined}
                    onClick={() => setSheetOpen(false)}
                    className={cn(
                      'block rounded-sm py-4 font-display text-headline-lg font-bold text-cloud',
                      focusRing
                    )}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-3">{actions(true)}</div>
          </GlassCard>
        )}
      </dialog>
    </header>
  );
}
