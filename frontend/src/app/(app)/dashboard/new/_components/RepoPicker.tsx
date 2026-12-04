'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  FolderSearch,
  GitBranch,
  Search,
} from 'lucide-react';
import { GitHubIcon } from '@/components/ui/BrandIcons';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dropdown, MenuItem } from '@/components/ui/Dropdown';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Input } from '@/components/ui/Input';
import { RepoRow } from '@/components/ui/RepoRow';
import { RepoRowSkeleton } from '@/components/ui/SkeletonLoaders';
import { cn, focusRing } from '@/lib/cn';
import { flags } from '@/lib/flags';
import {
  fetchGitHubAccounts,
  fetchGitHubRepos,
  githubAccessHref,
  GitHubAccessError,
  type GitHubAccount,
  type GitHubRepo,
} from '@/lib/github';
import {
  isRunning,
  rescan,
  ScanStartError,
  scanHref,
  startScan,
} from '@/lib/scans';

type Load = 'loading' | 'ready' | 'error' | 'reauth';

const accessLink = cn(
  'rounded-sm text-lime underline underline-offset-4 ui-hover:text-lime-hover',
  focusRing
);

export function RepoPicker() {
  if (!flags.githubRepos) return <ListingUnavailable />;
  return <GitHubRepoList />;
}

/** Until the backend lists GitHub repos (docs/backend-designs.md §2), say so plainly. */
function ListingUnavailable() {
  return (
    <Card padding="none">
      <EmptyState
        framed={false}
        level={2}
        icon={GitBranch}
        title="Your GitHub repos will show up here"
        description="Listing your repositories from GitHub isn’t switched on yet. Paste a public repo link to scan one now."
      />
    </Card>
  );
}

function GitHubRepoList() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<GitHubAccount[]>([]);
  const [account, setAccount] = useState<GitHubAccount | null>(null);
  const [accountsState, setAccountsState] = useState<Load>('loading');

  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [reposState, setReposState] = useState<Load>('loading');
  const [loadingMore, setLoadingMore] = useState(false);

  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const loadAccounts = useCallback(async () => {
    setAccountsState('loading');
    try {
      const list = await fetchGitHubAccounts();
      setAccounts(list);
      setAccount(
        (current) =>
          current ?? list.find((a) => a.type === 'User') ?? list[0] ?? null
      );
      setAccountsState('ready');
      if (list.length === 0) setReposState('ready');
    } catch (err) {
      setAccountsState(err instanceof GitHubAccessError ? 'reauth' : 'error');
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(timer);
  }, [query]);

  const loadRepos = useCallback(
    async (nextPage: number) => {
      if (!account) return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      if (nextPage === 1) setReposState('loading');
      else setLoadingMore(true);
      try {
        const result = await fetchGitHubRepos({
          installationId: account.installation_id,
          page: nextPage,
          query: debounced,
          signal: controller.signal,
        });
        setRepos((prev) =>
          nextPage === 1 ? result.repos : [...prev, ...result.repos]
        );
        setPage(nextPage);
        setHasNext(result.has_next);
        setReposState('ready');
      } catch (err) {
        if (controller.signal.aborted) return;
        setReposState(err instanceof GitHubAccessError ? 'reauth' : 'error');
      } finally {
        if (!controller.signal.aborted) setLoadingMore(false);
      }
    },
    [account, debounced]
  );

  useEffect(() => {
    loadRepos(1);
    return () => abortRef.current?.abort();
  }, [loadRepos]);

  const review = async (repo: GitHubRepo) => {
    setStarting(repo.full_name);
    setStartError('');
    try {
      const scan = repo.last_scan;
      const jobId =
        scan && !isRunning(scan.status)
          ? await rescan(scan.repo_id)
          : await startScan({
              url: repo.html_url,
              name: repo.full_name,
              installationId: repo.private
                ? account?.installation_id
                : undefined,
            });
      router.push(scanHref(jobId));
    } catch (err) {
      setStartError(
        err instanceof ScanStartError
          ? err.message
          : 'Couldn’t start the scan. Try again in a moment.'
      );
      setStarting(null);
    }
  };

  const reauth = accountsState === 'reauth' || reposState === 'reauth';
  const busy = accountsState === 'loading' || reposState === 'loading';

  return (
    <Card padding="none" aria-busy={busy} className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-navy-500 p-4 sm:flex-row sm:p-5">
        <AccountSwitcher
          accounts={accounts}
          current={account}
          onSelect={setAccount}
        />
        <Input
          label="Search repositories"
          hideLabel
          type="search"
          placeholder="Search repositories…"
          leadingIcon={<Search size={16} aria-hidden />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-w-0 flex-1"
          disabled={reauth || accounts.length === 0}
        />
      </div>

      {startError && (
        <ErrorBanner title={null} message={startError} className="m-4 sm:m-5" />
      )}

      {reauth ? (
        <EmptyState
          framed={false}
          level={2}
          icon={GitBranch}
          title="Reconnect GitHub"
          description="CodeAtlas lost access to your GitHub account. The app may have been removed or its access expired. Reconnect to see your repositories again."
          action={
            <Button
              href={githubAccessHref}
              variant="inverse"
              leadingIcon={<GitHubIcon size={16} />}
            >
              Reconnect GitHub
            </Button>
          }
        />
      ) : accountsState === 'error' || reposState === 'error' ? (
        <EmptyState
          framed={false}
          level={2}
          icon={FolderSearch}
          title="Couldn’t load your repositories"
          description="GitHub or CodeAtlas didn’t answer. Your access is fine; try again."
          action={
            <Button
              variant="secondary"
              onClick={() =>
                accountsState === 'error' ? loadAccounts() : loadRepos(1)
              }
            >
              Try again
            </Button>
          }
        />
      ) : busy ? (
        <>
          <p role="status" className="sr-only">
            Loading repositories…
          </p>
          <RepoRowSkeleton rows={6} />
        </>
      ) : repos.length === 0 ? (
        debounced ? (
          <EmptyState
            framed={false}
            level={2}
            icon={FolderSearch}
            title="No matching repositories"
            description={`Nothing under ${account?.login ?? 'this account'} matches “${debounced}”. Check the spelling, or give CodeAtlas access to more repos.`}
            action={
              <Button variant="secondary" href={githubAccessHref}>
                Configure GitHub access
              </Button>
            }
          />
        ) : (
          <EmptyState
            framed={false}
            level={2}
            icon={FolderSearch}
            title="No repositories found"
            description={
              account
                ? `CodeAtlas can’t see any repositories under ${account.login} yet.`
                : 'Connect a GitHub account or organization to pick a repository.'
            }
            action={
              // Cloud, not lime: the paste card's Review stays the one lime action on screen.
              <Button
                href={githubAccessHref}
                variant="inverse"
                leadingIcon={<GitHubIcon size={16} />}
              >
                Configure GitHub access
              </Button>
            }
          />
        )
      ) : (
        <>
          <ul className="divide-y divide-navy-500">
            {repos.map((repo) => {
              const scan = repo.last_scan;
              const running = scan ? isRunning(scan.status) : false;
              return (
                <RepoRow
                  key={repo.id}
                  name={repo.name}
                  isPrivate={repo.private}
                  language={repo.language}
                  updatedAt={repo.pushed_at}
                  scannedAt={scan?.completed_at}
                  status={scan?.status}
                  score={flags.scores ? scan?.score : undefined}
                  actions={
                    running && scan ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        href={scanHref(scan.job_id)}
                      >
                        View progress
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-w-[5.5rem]"
                        loading={starting === repo.full_name}
                        disabled={
                          starting !== null && starting !== repo.full_name
                        }
                        onClick={() => review(repo)}
                        aria-label={`${scan ? 'Re-scan' : 'Review'} ${repo.full_name}`}
                      >
                        {scan ? 'Re-scan' : 'Review'}
                      </Button>
                    )
                  }
                />
              );
            })}
          </ul>
          {hasNext && (
            <div className="border-t border-navy-500 p-4 text-center">
              <Button
                variant="ghost"
                size="sm"
                loading={loadingMore}
                onClick={() => loadRepos(page + 1)}
              >
                Show more repositories
              </Button>
            </div>
          )}
        </>
      )}

      {!reauth && (
        <p className="border-t border-navy-500 px-4 py-4 font-mono text-body-sm text-cloud-muted sm:px-5">
          Can’t find a repo?{' '}
          <a href={githubAccessHref} className={accessLink}>
            Adjust GitHub app permissions
          </a>
        </p>
      )}
    </Card>
  );
}

function AccountSwitcher({
  accounts,
  current,
  onSelect,
}: {
  accounts: GitHubAccount[];
  current: GitHubAccount | null;
  onSelect: (account: GitHubAccount) => void;
}) {
  const chip = (
    <>
      <GitHubIcon size={16} className="shrink-0" />
      <span className="truncate">{current?.login ?? 'GitHub'}</span>
    </>
  );
  const chipClasses =
    'flex h-11 w-full min-w-0 items-center gap-2.5 rounded-input border border-navy-500 bg-navy-900 px-3.5 font-mono text-body-sm text-cloud sm:w-56';

  // One account: a label, not a menu with a single choice.
  if (accounts.length <= 1) return <div className={chipClasses}>{chip}</div>;

  return (
    <Dropdown
      label={`GitHub account: ${current?.login ?? 'none'}. Switch account`}
      align="start"
      triggerClassName={cn(chipClasses, 'ui-hover:border-cloud-muted/60')}
      trigger={
        <>
          {chip}
          <ChevronDown
            size={16}
            aria-hidden
            className="ml-auto shrink-0 text-cloud-muted"
          />
        </>
      }
    >
      {accounts.map((a) => (
        <MenuItem
          key={a.installation_id}
          onSelect={() => onSelect(a)}
          icon={
            a.installation_id === current?.installation_id ? (
              <Check size={16} aria-hidden className="text-lime" />
            ) : (
              <span className="size-4" aria-hidden />
            )
          }
        >
          <span className="flex-1 truncate">
            {a.login}
            {a.installation_id === current?.installation_id && (
              <span className="sr-only"> (current)</span>
            )}
          </span>
          <span className="font-mono text-code-sm text-cloud-muted">
            {a.type === 'Organization' ? 'Organization' : 'Personal'}
          </span>
        </MenuItem>
      ))}
    </Dropdown>
  );
}
