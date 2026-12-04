'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronRight, User, Shield, LogOut, CheckCircle2 } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { logoutUser } from '@/lib/api';

export function TopContextBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [name, setName] = useState('User');
  const [role, setRole] = useState('Developer');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setName(localStorage.getItem('name') || 'User');
      setRole(localStorage.getItem('role') || 'Developer');
    }
  }, [pathname]);

  const getBreadcrumbs = () => {
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length === 0) return [{ label: 'Home', href: '/' }];

    return parts.map((part, index) => {
      const href = '/' + parts.slice(0, index + 1).join('/');
      let label = part.charAt(0).toUpperCase() + part.slice(1);
      if (part === 'dashboard') label = 'Dashboard';
      if (part === 'graph') label = 'Architecture Map';
      if (part === 'gaps') label = 'Logic Gaps';
      if (part === 'capabilities') label = 'Capabilities';
      if (part === 'journeys') label = 'User Journeys';
      if (part === 'history') label = 'Run History';
      if (part === 'reports') label = 'Reports & Export';
      if (part === 'upload') label = 'Repository Upload';
      if (part === 'project') label = 'Project Hub';
      return { label, href };
    });
  };

  const breadcrumbs = getBreadcrumbs();
  const userInitial = name ? name.charAt(0).toUpperCase() : 'U';

  const handleLogout = async () => {
    await logoutUser();
    router.push('/login');
  };

  return (
    <header className="h-16 bg-surface/90 backdrop-blur-md border-b border-bordercolor px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
      {/* Left: Breadcrumbs */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar text-xs"
      >
        {breadcrumbs.map((crumb, idx) => (
          <div key={crumb.href} className="flex items-center gap-1.5 shrink-0">
            {idx > 0 && <ChevronRight size={14} className="text-textdim" />}
            {idx === breadcrumbs.length - 1 ? (
              <span className="font-semibold text-textmain bg-surfaceraised px-2.5 py-1 rounded-lg">
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="text-textmuted hover:text-textmain transition-colors px-1 py-0.5"
              >
                {crumb.label}
              </Link>
            )}
          </div>
        ))}
      </nav>

      {/* Right: Actions, Theme, Status & Profile */}
      <div className="flex items-center gap-3">
        {/* Live Engine Status Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-success/10 border border-success/20 text-success text-xs font-semibold">
          <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
          <span>Reasoning Engine Ready</span>
        </div>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* Profile Avatar / Menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            type="button"
            className="w-9 h-9 rounded-xl bg-cloud text-navy-800 font-bold text-sm flex items-center justify-center shadow-sm hover:opacity-90 transition-opacity focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            aria-label="User Menu"
          >
            {userInitial}
          </button>

          {menuOpen && (
            <div
              className="absolute right-0 mt-2 w-56 bg-surface border border-bordercolor rounded-2xl shadow-xl py-2 z-50 animate-fade-in"
              onClick={() => setMenuOpen(false)}
            >
              <div className="px-4 py-2 border-b border-bordercolor">
                <div className="text-sm font-bold text-textmain truncate">
                  {name}
                </div>
                <div className="text-xs text-textmuted capitalize">{role}</div>
              </div>
              <div className="py-1">
                <Link
                  href="/profile"
                  className="flex items-center gap-2.5 px-4 py-2 text-xs text-textmain hover:bg-surfaceraised transition-colors"
                >
                  <User size={15} />
                  <span>My Profile</span>
                </Link>
                <Link
                  href="/settings"
                  className="flex items-center gap-2.5 px-4 py-2 text-xs text-textmain hover:bg-surfaceraised transition-colors"
                >
                  <Shield size={15} />
                  <span>Workspace Settings</span>
                </Link>
                {role.toLowerCase() === 'admin' && (
                  <Link
                    href="/admin"
                    className="flex items-center gap-2.5 px-4 py-2 text-xs text-textmain hover:bg-surfaceraised transition-colors"
                  >
                    <CheckCircle2 size={15} className="text-primary" />
                    <span>Admin Console</span>
                  </Link>
                )}
              </div>
              <div className="border-t border-bordercolor pt-1">
                <button
                  onClick={handleLogout}
                  type="button"
                  className="w-full text-left flex items-center gap-2.5 px-4 py-2 text-xs text-error hover:bg-error/10 transition-colors"
                >
                  <LogOut size={15} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
