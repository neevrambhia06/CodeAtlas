'use client';

import { useEffect, useState } from 'react';
import { fetchApi, mightHaveSession } from '@/lib/api';

export type SessionUser = {
  userId: string;
  name: string;
  email: string;
  role: string;
  organizationId: string;
};

export type Session =
  | { status: 'loading'; user: null }
  | { status: 'authenticated'; user: SessionUser }
  | { status: 'anonymous'; user: null };

type MeResponse = {
  user_id?: string;
  name?: string;
  email?: string;
  role?: string;
  organization_id?: string;
};

/**
 * The signed-in user, from GET /users/me.
 *
 * `silent` (public pages): an expired or missing session resolves to
 * "anonymous" instead of redirecting. Without it, a 401 follows fetchApi's
 * normal flow (refresh, then redirect to /login), which is the guard for
 * pages behind login.
 */
export function useSession({
  silent = false,
}: { silent?: boolean } = {}): Session {
  const [session, setSession] = useState<Session>({
    status: 'loading',
    user: null,
  });

  useEffect(() => {
    let active = true;
    // Signed-out visitors on public pages: no cookie, no session; skip the
    // request instead of logging two 401s (me, then refresh) in the console.
    if (silent && !mightHaveSession()) {
      queueMicrotask(
        () => active && setSession({ status: 'anonymous', user: null })
      );
      return () => {
        active = false;
      };
    }
    fetchApi('/users/me', { silentAuth: silent })
      .then((res) => res.json() as Promise<MeResponse>)
      .then((me) => {
        if (!active) return;
        setSession({
          status: 'authenticated',
          user: {
            userId: me.user_id ?? '',
            name: me.name || localStorage.getItem('name') || '',
            email: me.email || localStorage.getItem('email') || '',
            role: me.role || localStorage.getItem('role') || 'Developer',
            organizationId: me.organization_id ?? '',
          },
        });
      })
      .catch(() => {
        if (active) setSession({ status: 'anonymous', user: null });
      });
    return () => {
      active = false;
    };
  }, [silent]);

  return session;
}

/** "Ada Lovelace" → "AL"; "ada" → "A". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (
    parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')
  ).toUpperCase();
}
