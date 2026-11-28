'use client';
import { ReactNode, useState, useEffect } from 'react';
import { DashboardSidebar } from '@/components/navigation/DashboardSidebar';
import { MobileNavigation } from '@/components/navigation/MobileNavigation';
import { TopContextBar } from '@/components/navigation/TopContextBar';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  // Auto-collapse on tablet screens (< 1024px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024 && window.innerWidth >= 768) {
        setCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bgbase text-textmain">
      {/* Responsive Sidebar (Desktop & Tablet) */}
      <DashboardSidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <TopContextBar />

        {/* Scrollable Page Viewport */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden relative flex flex-col pb-20 md:pb-8">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent pointer-events-none -z-10"></div>
          {children}
        </main>

        {/* Mobile Bottom Navigation (Mobile Viewports <= 767px / 390px) */}
        <MobileNavigation />
      </div>
    </div>
  );
}
