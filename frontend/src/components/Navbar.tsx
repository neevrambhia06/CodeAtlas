'use client';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Image from 'next/image';

import { Logo } from '@/components/Logo';
import { ProfileCard } from '@/components/ProfileCard';
import ThemeToggle from '@/components/ThemeToggle';
import { fetchApi, logoutUser } from '@/lib/api';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [role, setRole] = useState<string | null>(null);
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [avatarUrl, setAvatarUrl] = useState<string>('');
  const [projectCount, setProjectCount] = useState(0);

  useEffect(() => {
    let isMounted = true;
    const checkAuth = async () => {
      const userRole = localStorage.getItem('role');
      const userName = localStorage.getItem('name') || '';
      const userEmail = localStorage.getItem('email') || '';
      const userAvatarUrl = localStorage.getItem('avatarUrl') || '';

      try {
        const res = await fetchApi('/users/me');
        if (res.ok) {
          const userData = await res.json();
          if (!isMounted) return;
          const currentRole = userData.role || userRole || 'Developer';
          const currentName = userData.name || userName;
          const currentEmail = userData.email || userEmail;
          setRole(currentRole);
          setName(currentName);
          setEmail(currentEmail);
          setAvatarUrl(userAvatarUrl);

          fetchApi('/repositories/jobs')
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (isMounted && data?.jobs) {
                setProjectCount(
                  data.jobs.filter(
                    (j: any) =>
                      j.status && j.status.toUpperCase() === 'COMPLETED'
                  ).length
                );
              }
            })
            .catch(() => {});
          return;
        }
      } catch {
        // Not authenticated
      }

      if (isMounted) {
        setRole(null);
        setName('');
        setEmail('');
        setAvatarUrl('');
      }
    };

    checkAuth();
    return () => {
      isMounted = false;
    };
  }, [pathname]);

  // Dashboard layout handles its own persistent sidebar & topbar
  // /dev/* (component showcase) renders without the legacy navbar.
  if (pathname?.startsWith('/dashboard') || pathname?.startsWith('/dev')) {
    return null;
  }

  const handleLogout = async () => {
    await logoutUser();
    router.push('/login');
  };

  const userInitial = name ? name.charAt(0).toUpperCase() : 'U';

  return (
    <header className="w-full bg-surface/90 backdrop-blur-md border-b border-bordercolor sticky top-0 z-50 transition-colors">
      <nav className="w-full px-6 py-3.5 flex justify-between items-center max-w-[1400px] mx-auto">
        {/* Left: Logo */}
        <div className="flex-shrink-0 flex items-center">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={24} />
          </Link>
        </div>

        {/* Center: Public Links */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-textmuted">
          <Link href="/" className="hover:text-textmain transition-colors">
            Home
          </Link>
          <a href="#features" className="hover:text-textmain transition-colors">
            Features
          </a>
          <a
            href="#architecture"
            className="hover:text-textmain transition-colors"
          >
            Architecture
          </a>
          <Link
            href="/docs/sitemap.xml"
            className="hover:text-textmain transition-colors"
          >
            Sitemap
          </Link>
        </div>

        {/* Right: Auth / Theme / Profile */}
        <div className="flex gap-3 items-center flex-shrink-0">
          <ThemeToggle />

          {!role ? (
            <>
              <Link
                href="/login"
                className="text-textmuted hover:text-textmain transition-colors font-medium text-sm px-3 py-2"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="btn-primary px-5 py-2 text-sm rounded-xl"
              >
                Get Started
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/dashboard"
                className="btn-primary text-xs px-4 py-2 rounded-xl hidden sm:inline-flex"
              >
                Go to Workspace
              </Link>

              <div className="relative group">
                <button
                  type="button"
                  className="flex items-center justify-center w-9 h-9 rounded-xl bg-primarylight text-primary hover:bg-primary hover:text-white transition-all font-bold text-sm border border-primary/20 overflow-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                  title="Your Profile"
                  aria-label="User profile options"
                >
                  {avatarUrl && !avatarUrl.includes('watermelon') ? (
                    <Image
                      src={avatarUrl}
                      alt={name}
                      width={36}
                      height={36}
                      className="w-full h-full object-cover"
                      unoptimized
                    />
                  ) : (
                    userInitial
                  )}
                </button>

                {/* Profile Card Dropdown */}
                <div className="absolute right-0 top-full pt-3 w-[360px] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-right scale-95 group-hover:scale-100 z-[100] pointer-events-none group-hover:pointer-events-auto">
                  <ProfileCard
                    name={name || 'User'}
                    email={email}
                    role={role}
                    avatarUrl={avatarUrl}
                    projectCount={projectCount}
                    onViewProfile={() => router.push('/profile')}
                    onHistory={() => router.push('/dashboard/history')}
                    onSettings={() => router.push('/settings')}
                    onLogout={handleLogout}
                    className="w-full shadow-2xl"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
