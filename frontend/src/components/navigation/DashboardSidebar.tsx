'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Upload,
  History,
  Network,
  Boxes,
  Route,
  AlertTriangle,
  FileText,
  Settings,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  User,
  LogOut,
  FolderGit2,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { LogoIcon } from '@/components/LogoIcon';
import ThemeToggle from '@/components/ThemeToggle';
import { logoutUser, fetchApi } from '@/lib/api';

interface DashboardSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export function DashboardSidebar({
  collapsed,
  onToggleCollapse,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<string>('Developer');
  const [activeProjectName, setActiveProjectName] = useState<string>(
    'CodeAtlas Workspace'
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedRole = localStorage.getItem('role') || 'Developer';
      const storedJobId = localStorage.getItem('activeJobId');
      setRole(storedRole);

      if (storedJobId) {
        fetchApi(`/repositories/jobs/${storedJobId}`)
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data?.project_name) setActiveProjectName(data.project_name);
          })
          .catch(() => {});
      }
    }
  }, [pathname]);

  const mainNav = [
    { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Upload Repository', href: '/dashboard/upload', icon: Upload },
    { name: 'Analysis History', href: '/dashboard/history', icon: History },
  ];

  const explorerNav = [
    { name: 'Architecture Map', href: '/dashboard/graph', icon: Network },
    { name: 'Capabilities', href: '/dashboard/capabilities', icon: Boxes },
    { name: 'User Journeys', href: '/dashboard/journeys', icon: Route },
    { name: 'Logic Gaps', href: '/dashboard/gaps', icon: AlertTriangle },
    { name: 'Reports & Export', href: '/dashboard/reports', icon: FileText },
  ];

  const systemNav = [
    { name: 'Profile', href: '/profile', icon: User },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  if (role.toLowerCase() === 'admin') {
    systemNav.push({
      name: 'Admin Console',
      href: '/admin',
      icon: ShieldCheck,
    });
  }

  const handleLogout = async () => {
    await logoutUser();
    router.push('/login');
  };

  const isActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={`hidden md:flex flex-col bg-surface border-r border-bordercolor transition-all duration-300 z-30 select-none ${
        collapsed ? 'w-20' : 'w-64'
      }`}
      aria-label="Sidebar Navigation"
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-bordercolor">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 overflow-hidden"
        >
          {collapsed ? <LogoIcon size={30} /> : <Logo size={24} />}
        </Link>
        <button
          onClick={onToggleCollapse}
          type="button"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="p-1.5 rounded-lg text-textmuted hover:text-textmain hover:bg-surfaceraised transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Active Project Scope Bar (Only when expanded) */}
      {!collapsed && (
        <div className="px-3 pt-3">
          <div className="bg-surfaceraised border border-bordercolor rounded-xl p-2.5 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primarylight text-primary flex items-center justify-center shrink-0">
              <FolderGit2 size={16} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-textdim">
                Active Repository
              </div>
              <div
                className="text-xs font-semibold text-textmain truncate"
                title={activeProjectName}
              >
                {activeProjectName}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Workspace */}
        <div>
          {!collapsed && (
            <div className="text-[10px] font-bold uppercase tracking-wider text-textdim px-3 mb-2 font-display">
              Workspace
            </div>
          )}
          <nav className="space-y-1">
            {mainNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.name : undefined}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-cloud text-navy-800 font-semibold shadow-sm'
                      : 'text-textmuted hover:text-textmain hover:bg-surfaceraised'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                >
                  <item.icon size={18} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.name}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Reasoning Explorers */}
        <div>
          {!collapsed && (
            <div className="text-[10px] font-bold uppercase tracking-wider text-textdim px-3 mb-2 font-display">
              Reasoning Explorers
            </div>
          )}
          <nav className="space-y-1">
            {explorerNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.name : undefined}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-cloud text-navy-800 font-semibold shadow-sm'
                      : 'text-textmuted hover:text-textmain hover:bg-surfaceraised'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                >
                  <item.icon size={18} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.name}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* System */}
        <div>
          {!collapsed && (
            <div className="text-[10px] font-bold uppercase tracking-wider text-textdim px-3 mb-2 font-display">
              Management
            </div>
          )}
          <nav className="space-y-1">
            {systemNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.name : undefined}
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-cloud text-navy-800 font-semibold shadow-sm'
                      : 'text-textmuted hover:text-textmain hover:bg-surfaceraised'
                  } ${collapsed ? 'justify-center px-0' : ''}`}
                >
                  <item.icon size={18} className="shrink-0" />
                  {!collapsed && <span className="truncate">{item.name}</span>}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Bottom Footer Widget */}
      <div className="p-3 border-t border-bordercolor space-y-2">
        <div
          className={`flex items-center gap-2 ${collapsed ? 'justify-center' : 'justify-between'}`}
        >
          <ThemeToggle />
          {!collapsed && (
            <button
              onClick={handleLogout}
              type="button"
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-error hover:bg-error/10 transition-colors"
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
