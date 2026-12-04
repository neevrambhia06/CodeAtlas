'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Network,
  Upload,
  AlertTriangle,
  Menu,
  X,
  Boxes,
  Route,
  FileText,
  History,
  Settings,
  User,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import { logoutUser } from '@/lib/api';

export function MobileNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [role, setRole] = useState<string>('Developer');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setRole(localStorage.getItem('role') || 'Developer');
    }
  }, [pathname]);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await logoutUser();
    router.push('/login');
  };

  const primaryItems = [
    { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Graph', href: '/dashboard/graph', icon: Network },
    { name: 'Upload', href: '/dashboard/upload', icon: Upload, isFab: true },
    { name: 'Gaps', href: '/dashboard/gaps', icon: AlertTriangle },
  ];

  const drawerItems = [
    { name: 'Capabilities', href: '/dashboard/capabilities', icon: Boxes },
    { name: 'User Journeys', href: '/dashboard/journeys', icon: Route },
    { name: 'Reports & Export', href: '/dashboard/reports', icon: FileText },
    { name: 'Analysis History', href: '/dashboard/history', icon: History },
    { name: 'My Profile', href: '/profile', icon: User },
    { name: 'Workspace Settings', href: '/settings', icon: Settings },
  ];

  if (role.toLowerCase() === 'admin') {
    drawerItems.push({
      name: 'Admin Console',
      href: '/admin',
      icon: ShieldCheck,
    });
  }

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Slide-Up Drawer Overlay */}
      {drawerOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 md:hidden animate-fade-in"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="fixed bottom-0 left-0 right-0 max-h-[80vh] bg-surface rounded-t-3xl border-t border-bordercolor p-6 shadow-2xl flex flex-col z-50 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-bordercolor mb-4">
              <span className="font-heading font-bold text-base text-textmain">
                More Explorers & Settings
              </span>
              <button
                onClick={() => setDrawerOpen(false)}
                type="button"
                className="p-2 rounded-full hover:bg-surfaceraised text-textmuted"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-6">
              {drawerItems.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 p-3 rounded-2xl border transition-colors ${
                      active
                        ? 'border-primary bg-primary/10 text-primary font-semibold'
                        : 'border-bordercolor bg-surface hover:bg-surfaceraised text-textmain'
                    }`}
                  >
                    <item.icon
                      size={18}
                      className={active ? 'text-primary' : 'text-textmuted'}
                    />
                    <span className="text-xs">{item.name}</span>
                  </Link>
                );
              })}
            </div>

            <div className="pt-4 border-t border-bordercolor flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <span className="text-xs text-textmuted font-medium">
                  Toggle Theme
                </span>
              </div>
              <button
                onClick={handleLogout}
                type="button"
                className="btn-secondary text-xs px-4 py-2 border-error/20 text-error hover:bg-error/10"
              >
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Bottom Navigation Bar (Mobile Viewports <= 767px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 h-16 bg-surface/95 backdrop-blur-md border-t border-bordercolor flex items-center justify-around px-2 z-40 md:hidden shadow-lg safe-bottom"
      >
        {primaryItems.map((item) => {
          const active = isActive(item.href);
          if (item.isFab) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.name}
                className="-mt-5 w-12 h-12 rounded-2xl bg-cloud text-navy-800 flex items-center justify-center border-2 border-surface active:scale-95 transition-transform"
              >
                <item.icon size={22} />
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 transition-colors ${
                active
                  ? 'text-primary font-bold'
                  : 'text-textmuted hover:text-textmain'
              }`}
            >
              <item.icon
                size={18}
                className={active ? 'text-primary' : 'text-textmuted'}
              />
              <span className="text-[10px] mt-1">{item.name}</span>
            </Link>
          );
        })}

        {/* More Drawer Button */}
        <button
          onClick={() => setDrawerOpen(true)}
          type="button"
          aria-label="Open full menu"
          className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] py-1 text-textmuted hover:text-textmain transition-colors"
        >
          <Menu size={18} />
          <span className="text-[10px] mt-1">More</span>
        </button>
      </nav>
    </>
  );
}
