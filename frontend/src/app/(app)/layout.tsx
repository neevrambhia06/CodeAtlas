import type { ReactNode } from 'react';
import { AppLayout } from '@/components/layouts/AppLayout';

// Auth stays where it was: each page's API calls go through fetchApi, which
// refreshes the session or sends the user to /login. AppTopBar's /users/me
// call does the same for every page in this group.
export default function Layout({ children }: { children: ReactNode }) {
  return <AppLayout>{children}</AppLayout>;
}
