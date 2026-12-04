'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, LogOut, Settings, ShieldCheck, UserRound } from 'lucide-react';
import { logoutUser } from '@/lib/api';
import { cn, focusRing } from '@/lib/cn';
import { initials, useSession } from '@/lib/session';
import { activeSection, appSections } from '@/lib/site-links';
import { Badge } from './Badge';
import { Dropdown, MenuItem, MenuSeparator } from './Dropdown';
import { JumpToFile } from './JumpToFile';
import { LogoMark } from './Logo';
import { OrgSwitcher } from './OrgSwitcher';

/** Until billing exists every account is on the free plan. */
const PLAN = 'Free';
const WORKSPACE_NAME = 'Personal workspace';

const roundButton =
  'flex size-11 items-center justify-center rounded-full border border-navy-500 bg-navy-700 text-cloud-muted ' +
  'transition-colors duration-100 ease-out ui-hover:bg-navy-600 ui-hover:text-cloud';

/**
 * The signed-in app's top bar: logo, organization, Projects / Reports /
 * Settings, plan, notifications and the account menu. Under 768px the
 * three section links drop to a second row so they stay one tap away.
 */
export function AppTopBar() {
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const session = useSession();
  const current = activeSection(pathname);
  const user = session.user;
  const isAdmin = user?.role.toLowerCase() === 'admin';

  const signOut = async () => {
    await logoutUser();
    router.push('/login');
  };

  const navLinks = (layout: 'bar' | 'row') =>
    appSections.map((section) => {
      const active = current?.label === section.label;
      return (
        <li
          key={section.href}
          className={layout === 'row' ? 'flex-1' : undefined}
        >
          <Link
            href={section.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex items-center justify-center font-lcd text-label-md transition-colors duration-100 ease-out',
              layout === 'bar' ? 'h-16 px-1' : 'h-11',
              'after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full',
              active
                ? 'text-cloud after:bg-lime'
                : 'text-cloud-muted ui-hover:text-cloud after:bg-transparent',
              focusRing,
              'ui-focus:-outline-offset-2'
            )}
          >
            {section.label}
          </Link>
        </li>
      );
    });

  return (
    <header className="sticky top-0 z-30 print:hidden border-b border-navy-500 bg-navy-800">
      <div className="container-page flex h-16 items-center gap-3 md:gap-6">
        <Link
          href="/dashboard"
          aria-label="CodeAtlas, go to projects"
          className={cn(
            '-ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full',
            focusRing
          )}
        >
          <LogoMark size={26} />
        </Link>

        <OrgSwitcher
          name={WORKSPACE_NAME}
          className="max-w-[11rem] sm:max-w-none"
        />

        <nav aria-label="App" className="hidden md:block">
          <ul className="flex items-center gap-6">{navLinks('bar')}</ul>
        </nav>

        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <JumpToFile />
          {/* Wrapped: Badge sets its own display, so `hidden` can't go on it directly. */}
          <span className="hidden sm:flex">
            <Badge variant="outline" size="sm">
              <span className="sr-only">Plan: </span>
              {PLAN}
            </Badge>
          </span>

          <Dropdown
            kind="dialog"
            label="Notifications"
            trigger={<Bell size={16} aria-hidden />}
            triggerClassName={roundButton}
            panelClassName="w-72 p-4"
          >
            <p className="font-lcd text-label-md text-cloud">Notifications</p>
            <p className="mt-2 font-mono text-body-sm text-cloud-muted">
              No notifications yet. Finished scans appear on{' '}
              <Link
                href="/dashboard"
                className={cn(
                  'rounded-sm text-cloud underline underline-offset-4',
                  focusRing
                )}
              >
                Projects
              </Link>
              .
            </p>
          </Dropdown>

          <Dropdown
            label="Account menu"
            trigger={
              user ? (
                <span className="font-lcd text-label-md text-cloud">
                  {initials(user.name || user.email)}
                </span>
              ) : session.status === 'loading' ? (
                <span className="size-4 rounded-full bg-navy-500 motion-safe:animate-pulse" />
              ) : (
                <UserRound size={16} aria-hidden />
              )
            }
            triggerClassName={cn(roundButton, 'ui-hover:border-cloud-muted')}
            panelClassName="w-64"
          >
            <div className="px-3 pt-2 pb-3">
              <p className="truncate font-mono text-body-md text-cloud">
                {user?.name || 'Your account'}
              </p>
              {user?.email && (
                <p className="truncate font-mono text-body-sm text-cloud-muted">
                  {user.email}
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {user?.role && (
                  <Badge size="sm">
                    <span className="sr-only">Role: </span>
                    {user.role}
                  </Badge>
                )}
                <span className="flex sm:hidden">
                  <Badge size="sm" variant="outline">
                    <span className="sr-only">Plan: </span>
                    {PLAN}
                  </Badge>
                </span>
              </div>
            </div>
            <MenuSeparator />
            <MenuItem href="/profile" icon={<UserRound aria-hidden />}>
              Profile
            </MenuItem>
            <MenuItem href="/settings" icon={<Settings aria-hidden />}>
              Settings
            </MenuItem>
            {isAdmin && (
              <MenuItem href="/admin" icon={<ShieldCheck aria-hidden />}>
                Admin console
              </MenuItem>
            )}
            <MenuSeparator />
            <MenuItem
              onSelect={signOut}
              tone="critical"
              icon={<LogOut aria-hidden />}
            >
              Sign out
            </MenuItem>
          </Dropdown>
        </div>
      </div>

      <nav aria-label="App" className="border-t border-navy-500 md:hidden">
        <ul className="container-page flex">{navLinks('row')}</ul>
      </nav>
    </header>
  );
}
