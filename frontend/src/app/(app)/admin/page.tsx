'use client';

import { useCallback, useEffect, useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { RelativeTime } from '@/components/ui/RelativeTime';
import { RepoRowSkeleton } from '@/components/ui/SkeletonLoaders';
import { Tabs } from '@/components/ui/Tabs';
import { ApiError, fetchApi } from '@/lib/api';

type Analytics = { total_jobs: number; active_users: number };
type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  organization_id: string;
  created_at: string | null;
};
type AuditEntry = {
  id: number;
  timestamp: string | null;
  action: string;
  user_id: string | null;
  organization_id: string | null;
};

type Load =
  | { kind: 'loading' }
  | { kind: 'forbidden' }
  | { kind: 'error' }
  | {
      kind: 'ready';
      analytics: Analytics;
      users: AdminUser[];
      logs: AuditEntry[];
    };

/**
 * CodeAtlas staff view, from /admin/* (Admin role only; the API enforces it).
 * Read-only: counts, the latest 100 users and the latest 100 audit events.
 */
export default function AdminPage() {
  const [load, setLoad] = useState<Load>({ kind: 'loading' });

  const fetchAll = useCallback(async () => {
    setLoad({ kind: 'loading' });
    try {
      const [analytics, users, logs] = await Promise.all([
        fetchApi('/admin/system-analytics').then((r) => r.json()),
        fetchApi('/admin/users').then((r) => r.json()),
        fetchApi('/admin/audit-logs').then((r) => r.json()),
      ]);
      setLoad({
        kind: 'ready',
        analytics,
        users: users.users ?? [],
        logs: logs.logs ?? [],
      });
    } catch (err) {
      setLoad(
        err instanceof ApiError && err.status === 403
          ? { kind: 'forbidden' }
          : { kind: 'error' }
      );
    }
  }, []);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  return (
    <div className="container-page flex flex-col gap-8 pt-8 pb-20 sm:pt-10">
      <header>
        <h1 className="font-display text-display-md font-bold text-cloud">
          Admin
        </h1>
        <p className="mt-2 font-mono text-body-md text-cloud-muted">
          Accounts, scans and the audit log across CodeAtlas.
        </p>
      </header>

      {load.kind === 'loading' && (
        <Card padding="none" aria-busy="true">
          <span className="sr-only">Loading admin data…</span>
          <RepoRowSkeleton rows={4} />
        </Card>
      )}

      {load.kind === 'forbidden' && (
        <EmptyState
          icon={ShieldAlert}
          level={2}
          title="Admins only"
          description="This page is for CodeAtlas staff. Your account doesn’t have admin access."
          actionHref="/dashboard"
          actionLabel="Back to projects"
        />
      )}

      {load.kind === 'error' && (
        <ErrorBanner
          title="Admin data didn’t load"
          message="Check your connection and try again."
          onRetry={fetchAll}
        />
      )}

      {load.kind === 'ready' && (
        <>
          <section
            aria-label="Totals"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            <Stat label="Scans run" value={load.analytics.total_jobs} />
            <Stat label="Accounts" value={load.analytics.active_users} />
          </section>

          <Tabs
            label="Admin sections"
            items={[
              {
                id: 'users',
                label: 'Users',
                count: load.users.length,
                content: (
                  <Table
                    caption="Latest 100 accounts"
                    head={['Email', 'Name', 'Role', 'Joined']}
                    rows={load.users.map((u) => [
                      <span key="e" className="break-all text-cloud">
                        {u.email}
                      </span>,
                      u.name || '—',
                      u.role,
                      u.created_at ? (
                        <RelativeTime key="t" date={u.created_at} />
                      ) : (
                        '—'
                      ),
                    ])}
                    empty="No accounts yet."
                  />
                ),
              },
              {
                id: 'audit',
                label: 'Audit log',
                count: load.logs.length,
                content: (
                  <Table
                    caption="Latest 100 events"
                    head={['When', 'Action', 'User', 'Workspace']}
                    rows={load.logs.map((l) => [
                      l.timestamp ? (
                        <RelativeTime key="t" date={l.timestamp} />
                      ) : (
                        '—'
                      ),
                      <span key="a" className="text-cloud">
                        {l.action}
                      </span>,
                      <code key="u" className="break-all">
                        {l.user_id ?? '—'}
                      </code>,
                      <code key="o" className="break-all">
                        {l.organization_id ?? '—'}
                      </code>,
                    ])}
                    empty="No events yet."
                  />
                ),
              },
            ]}
          />
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card padding="md">
      <p className="font-lcd text-label-md text-cloud-muted">{label}</p>
      <p className="mt-2 font-lcd text-score-lg text-cloud tabular-nums">
        {value.toLocaleString()}
      </p>
    </Card>
  );
}

function Table({
  caption,
  head,
  rows,
  empty,
}: {
  caption: string;
  head: string[];
  rows: React.ReactNode[][];
  empty: string;
}) {
  if (rows.length === 0)
    return <p className="font-mono text-body-md text-cloud-muted">{empty}</p>;
  return (
    <Card
      padding="none"
      className="overflow-x-auto"
      tabIndex={0}
      role="region"
      aria-label={caption}
    >
      <table className="w-full min-w-[40rem] border-collapse text-left font-mono text-body-sm text-cloud-muted">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-navy-500">
            {head.map((h) => (
              <th
                key={h}
                scope="col"
                className="px-5 py-3 font-lcd text-label-sm font-normal text-cloud-muted"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-navy-500">
          {rows.map((cells, i) => (
            <tr key={i}>
              {cells.map((c, j) => (
                <td key={j} className="px-5 py-3 align-top">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
