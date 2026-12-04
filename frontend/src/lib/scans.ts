import { ApiError, fetchApi } from '@/lib/api';

/** GET /repositories/jobs/{id}, as the backend returns it today. */
export type ScanJob = {
  job_id: string;
  repo_id: string;
  project_name: string | null;
  status: string;
  error: string | null;
  created_at: string | null;
  completed_at: string | null;
  findings: {
    capabilities?: unknown[];
    journeys?: unknown[];
    gaps?: unknown[];
    domains?: unknown[];
    architecture?: unknown[];
  } | null;
  /*
   * Not returned yet. The screen uses them as soon as they appear;
   * docs/backend-designs.md §5 lists exactly what's needed.
   */
  stage?: ScanStageId;
  progress?: number;
  files_total?: number;
  files_done?: number;
  branch?: string;
  events?: ScanEvent[];
};

/** One entry in a job's event log (docs/backend-designs.md §7a). Not stored yet. */
export type ScanEvent = {
  seq?: number;
  at: string;
  kind: 'step' | 'capability' | 'flaw' | 'gap' | 'info' | 'error';
  stage?: ScanStageId;
  message: string;
  file?: string;
  line?: number;
  severity?: string;
  count?: number;
  duration_ms?: number;
};

export type ScanStageId =
  'fetch' | 'read' | 'capabilities' | 'flaws' | 'missing_logic' | 'save';
export type StageState = 'done' | 'active' | 'pending' | 'failed';

export const scanStages: { id: ScanStageId; label: string }[] = [
  { id: 'fetch', label: 'Fetching the code' },
  { id: 'read', label: 'Reading every file' },
  { id: 'capabilities', label: 'Detecting capabilities' },
  { id: 'flaws', label: 'Hunting security flaws' },
  { id: 'missing_logic', label: 'Checking missing logic' },
  { id: 'save', label: 'Saving the report' },
];

const RUNNING = ['QUEUED', 'INGESTING', 'PARSING', 'REASONING', 'PERSISTING'];
export const isRunning = (status: string) =>
  RUNNING.includes(status.toUpperCase());
export const isFailed = (status: string) =>
  ['FAILED', 'TIMEOUT', 'CANCELLED'].includes(status.toUpperCase());
export const isDone = (status: string) => status.toUpperCase() === 'COMPLETED';

/**
 * Which stages are done, active or waiting, from what the backend reports.
 * With `stage` we know exactly. Without it, `status` is all we have, and
 * REASONING covers capabilities, flaws and missing logic in one pass, so
 * those three show as active together rather than pretending to know which.
 *
 * A failed job's status is just FAILED, so pass the last running status
 * seen (`failedDuring`) to mark where it stopped.
 */
export function stageStates(
  job: Pick<ScanJob, 'status' | 'stage'>,
  failedDuring?: string
): Record<ScanStageId, StageState> {
  const ids = scanStages.map((s) => s.id);
  const status = job.status.toUpperCase();
  if (status === 'COMPLETED') {
    return Object.fromEntries(ids.map((id) => [id, 'done'])) as Record<
      ScanStageId,
      StageState
    >;
  }

  const failed = isFailed(status);
  const basis = failed ? (failedDuring ?? 'PARSING').toUpperCase() : status;

  let active: ScanStageId[];
  if (job.stage && !failed) active = [job.stage];
  else if (basis === 'QUEUED')
    active = []; // fetched (the API clones before it answers), waiting for a worker
  else if (basis === 'REASONING')
    active = ['capabilities', 'flaws', 'missing_logic'];
  else if (basis === 'PERSISTING') active = ['save'];
  else active = ['read']; // INGESTING, PARSING

  const firstActive = active.length
    ? ids.indexOf(active[0])
    : ids.indexOf('read');
  return Object.fromEntries(
    ids.map((id, i) => {
      if (active.includes(id)) return [id, failed ? 'failed' : 'active'];
      return [id, i < firstActive ? 'done' : 'pending'];
    })
  ) as Record<ScanStageId, StageState>;
}

/** "https://github.com/acme/api" → "acme/api"; ZIP names and others unchanged. */
export function repoDisplayName(
  projectName: string | null | undefined
): string {
  if (!projectName) return 'Repository';
  const match = projectName.match(/github\.com\/([^/]+\/[^/.]+)/);
  return match ? match[1] : projectName;
}

export async function fetchScan(jobId: string): Promise<ScanJob> {
  const res = await fetchApi(`/repositories/jobs/${encodeURIComponent(jobId)}`);
  return res.json();
}

export class ScanStartError extends Error {}

/** Turns a failed start into something a person can act on. */
function startError(err: unknown): never {
  if (!(err instanceof ApiError))
    throw new ScanStartError('Couldn’t start the scan. Try again in a moment.');
  const detail = err.detail ?? '';
  if (err.status === 429)
    throw new ScanStartError(
      'You’ve started several scans in the last minute. Wait a moment, then try again.'
    );
  if (err.status === 403)
    throw new ScanStartError(
      'Your role can view reports but can’t start scans. Ask an owner to run it.'
    );
  if (err.status === 408)
    throw new ScanStartError(
      'Fetching the repository took too long. Large repos can time out; try again, or upload a ZIP.'
    );
  if (/clone/i.test(detail))
    throw new ScanStartError(
      'Couldn’t fetch that repository. Check that it exists and is public.'
    );
  if (/already in progress/i.test(detail))
    throw new ScanStartError('This repository is already being scanned.');
  if (/no longer available/i.test(detail))
    throw new ScanStartError(
      'The code from this upload has been deleted, as it is after every scan. Upload the ZIP again to re-scan it.'
    );
  if (err.status === 503)
    throw new ScanStartError(
      'Can’t reach CodeAtlas right now. Check your connection and try again.'
    );
  throw new ScanStartError(
    detail || 'Couldn’t start the scan. Try again in a moment.'
  );
}

/** POST /repositories/upload with a URL. The server clones before it answers, so allow time. */
export async function startScan(repo: {
  url: string;
  name: string;
  installationId?: number;
}): Promise<string> {
  const form = new FormData();
  form.append('repository_url', repo.url);
  form.append('project_name', repo.name);
  // Private repos are cloned with a GitHub App token (docs/backend-designs.md §2).
  if (repo.installationId !== undefined) {
    form.append('github_installation_id', String(repo.installationId));
    form.append('repository_full_name', repo.name);
  }
  form.append('analysis_type', 'full');
  try {
    const res = await fetchApi('/repositories/upload', {
      method: 'POST',
      body: form,
      timeoutMs: 120_000,
    });
    const data = await res.json();
    return data.job_id as string;
  } catch (err) {
    startError(err);
  }
}

/** POST /repositories/{repo_id}/reanalyze: a fresh scan of a repo we've scanned before. */
export async function rescan(repoId: string): Promise<string> {
  try {
    const res = await fetchApi(
      `/repositories/${encodeURIComponent(repoId)}/reanalyze`,
      {
        method: 'POST',
        timeoutMs: 120_000,
      }
    );
    const data = await res.json();
    return data.job_id as string;
  } catch (err) {
    startError(err);
  }
}

export type JobSummary = {
  job_id: string;
  repo_id: string;
  project_name: string | null;
  status: string;
  created_at: string | null;
  completed_at: string | null;
  /** Findings in a completed scan. Not returned yet (docs/backend-designs.md §7b). */
  finding_count?: number | null;
};

/**
 * Every scan of one project (any status), newest first. Projects are grouped
 * by repo name, as on the Projects page.
 */
export async function fetchProjectScans(name: string): Promise<JobSummary[]> {
  const res = await fetchApi(
    `/repositories/jobs?limit=100&sort_by=created_at&order=desc&search=${encodeURIComponent(name)}`
  );
  const data = await res.json();
  const key = repoDisplayName(name).toLowerCase();
  return ((data.jobs ?? []) as JobSummary[]).filter(
    (j) => repoDisplayName(j.project_name).toLowerCase() === key
  );
}

/** The latest finished scan of each repo, newest first. */
export async function fetchRecentReports(limit = 5): Promise<JobSummary[]> {
  const res = await fetchApi(
    '/repositories/jobs?status=COMPLETED&limit=50&sort_by=created_at&order=desc'
  );
  const data = await res.json();
  const latest = new Map<string, JobSummary>();
  for (const job of (data.jobs ?? []) as JobSummary[]) {
    const key = repoDisplayName(job.project_name).toLowerCase();
    if (!latest.has(key)) latest.set(key, job);
  }
  return [...latest.values()].slice(0, limit);
}

export type Project = {
  name: string;
  /** Latest scan of this project (any status). */
  latest: JobSummary;
  /** Latest finished scan, for "Open report" while a re-scan runs. */
  lastReport: JobSummary | null;
  scans: number;
};

/**
 * Every project, newest activity first: scans grouped by repo name (each
 * ZIP upload is its own repo_id, so the id can't group them).
 */
export async function fetchProjects(): Promise<Project[]> {
  const res = await fetchApi(
    '/repositories/jobs?limit=100&sort_by=created_at&order=desc'
  );
  const data = await res.json();
  const byName = new Map<string, Project>();
  for (const job of (data.jobs ?? []) as JobSummary[]) {
    const name = repoDisplayName(job.project_name);
    const key = name.toLowerCase();
    const project = byName.get(key);
    if (!project) {
      byName.set(key, {
        name,
        latest: job,
        lastReport: isDone(job.status) ? job : null,
        scans: 1,
      });
    } else {
      project.scans += 1;
      if (!project.lastReport && isDone(job.status)) project.lastReport = job;
    }
  }
  return [...byName.values()];
}

export const reportHref = (jobId: string) => `/dashboard/project/${jobId}`;
export const scanHref = (jobId: string) => `/scans/${jobId}`;
