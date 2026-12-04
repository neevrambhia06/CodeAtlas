'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Client-side navigation leaves focus on a link that no longer exists, so
 * the next Tab lands mid-page. After a route change, if focus was lost,
 * move it to <main id="main"> (tabIndex -1): the next Tab starts at the
 * top of the new page's content. Pages that set focus themselves, query
 * changes (?tab=, ?flaw=) and #anchor links are left alone.
 */
export function RouteFocus() {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (window.location.hash) return;
    const frame = requestAnimationFrame(() => {
      const active = document.activeElement;
      const lost = !active || active === document.body || !active.isConnected;
      if (lost) document.getElementById('main')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}
