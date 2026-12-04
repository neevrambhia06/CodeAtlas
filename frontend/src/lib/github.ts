import { API_BASE_URL, ApiError, fetchApi } from '@/lib/api';

/*
 * GitHub repo listing. The backend doesn't proxy GitHub yet: these calls
 * follow the contract in docs/backend-designs.md §2 (GitHub App) and stay
 * behind flags.githubRepos until it ships.
 */

export type GitHubAccount = {
  installation_id: number;
  login: string;
  type: 'User' | 'Organization';
  avatar_url?: string;
};

export type LastScan = {
  job_id: string;
  repo_id: string;
  status: string;
  completed_at: string | null;
  /** 0–100, once health scores exist. */
  score?: number | null;
};

export type GitHubRepo = {
  id: number;
  /** Repo name without the owner, e.g. "shop-api". */
  name: string;
  full_name: string;
  private: boolean;
  language: string | null;
  /** Last push to any branch: what "Updated 2h ago" means. */
  pushed_at: string;
  html_url: string;
  default_branch: string;
  last_scan: LastScan | null;
};

export type RepoPage = { repos: GitHubRepo[]; page: number; has_next: boolean };

/** Raised when GitHub access is gone (app uninstalled, suspended, token revoked). */
export class GitHubAccessError extends Error {}

const REAUTH_CODES = ['github_reauth_required', 'github_not_connected'];

/**
 * Lost GitHub access is signalled by the `detail` code, never by HTTP 401:
 * fetchApi treats 401 as "CodeAtlas session expired" and signs the user out.
 */
function rethrow(err: unknown): never {
  if (
    err instanceof ApiError &&
    err.detail &&
    REAUTH_CODES.includes(err.detail)
  ) {
    throw new GitHubAccessError(err.detail);
  }
  throw err;
}

export async function fetchGitHubAccounts(): Promise<GitHubAccount[]> {
  try {
    const res = await fetchApi('/github/installations');
    const data = await res.json();
    return data.installations ?? [];
  } catch (err) {
    rethrow(err);
  }
}

export async function fetchGitHubRepos(params: {
  installationId: number;
  page: number;
  query: string;
  signal?: AbortSignal;
}): Promise<RepoPage> {
  const search = new URLSearchParams({
    installation_id: String(params.installationId),
    page: String(params.page),
    per_page: '20',
    sort: 'updated',
  });
  if (params.query) search.set('q', params.query);
  try {
    const res = await fetchApi(`/github/repos?${search}`, {
      signal: params.signal,
    });
    return await res.json();
  } catch (err) {
    rethrow(err);
  }
}

/** Installs the CodeAtlas GitHub App or changes which repos it can read. */
export const githubAccessHref = `${API_BASE_URL}/github/install`;

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
const REPO = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Accepts github.com/owner/repo with or without https://, www., a trailing
 * .git or slash, or a deeper link (/tree/main/src). Returns the clean
 * clone URL, or null when it isn't a GitHub repository link.
 */
export function parseGitHubRepoUrl(
  input: string
): { url: string; fullName: string } | null {
  let raw = input.trim();
  if (!raw) return null;
  if (!/^[a-z]+:\/\//i.test(raw)) raw = `https://${raw}`;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  if (parsed.hostname !== 'github.com' && parsed.hostname !== 'www.github.com')
    return null;

  const [owner, rawRepo] = parsed.pathname.split('/').filter(Boolean);
  const repo = rawRepo?.replace(/\.git$/, '');
  if (
    !owner ||
    !repo ||
    !OWNER.test(owner) ||
    !REPO.test(repo) ||
    repo === '.' ||
    repo === '..'
  )
    return null;

  const fullName = `${owner}/${repo}`;
  return { url: `https://github.com/${fullName}`, fullName };
}
