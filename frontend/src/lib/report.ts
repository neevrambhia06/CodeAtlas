import { fetchApi } from '@/lib/api';
import { flags } from '@/lib/flags';
import {
  normalizeSeverity,
  type Severity,
} from '@/components/ui/SeverityBadge';
import { parseGitHubRepoUrl } from '@/lib/github';
import { repoDisplayName, type ScanEvent } from '@/lib/scans';

/*
 * Maps the report JSON from GET /repositories/jobs/{id} (findings +
 * graph_preview, unchanged) to what the report UI shows. Field names
 * follow backend/models/core.py.
 */

// ---------- Raw backend shapes ----------

export type RawEvidence = {
  evidence_id?: string;
  source_type?: string;
  reference?: string;
  snippet_or_description?: string;
  title?: string | null;
  file_path?: string | null;
  line_start?: number | null;
  line_end?: number | null;
  /** Proposed (docs/backend-designs.md §6): first line of a code excerpt that includes context around line_start–line_end. */
  excerpt_start_line?: number | null;
  symbol?: string | null;
  description?: string | null;
  why_it_matters?: string | null;
};

export type RawGap = {
  id: string;
  title: string;
  severity: string;
  category: string;
  description?: string;
  impact?: string;
  recommendation?: string;
  affectedComponents?: string[];
  evidenceTraces?: RawEvidence[];
  checkedAreas?: string[];
  reasoning?: string;
  confidence?: string;
};

export type RawCapability = {
  id: string;
  name: string;
  description?: string;
  confidence?: string;
  evidence?: RawEvidence[];
  implementationStatus?: string;
  entryPoints?: string[];
  confidence_explanation?: string;
};

type RawGraphNode = {
  id: string;
  label?: string;
  type?: string;
  entity?: { name?: string; path?: string; evidence?: RawEvidence[] };
};

export type ReportJob = {
  job_id: string;
  repo_id: string;
  project_name: string | null;
  status: string;
  created_at: string | null;
  completed_at: string | null;
  findings: {
    capabilities?: RawCapability[];
    gaps?: RawGap[];
    journeys?: unknown[];
    domains?: { reasoning_summary?: string }[];
    architecture?: unknown[];
  } | null;
  graph_preview: { nodes?: RawGraphNode[] } | null;
  /* Not returned yet; used when present (docs/backend-designs.md §6). */
  branch?: string;
  commit_sha?: string;
  repository_url?: string;
  /** docs/backend-designs.md §7a; not stored yet. */
  events?: ScanEvent[];
  scores?: Partial<Record<ScoreId, number>>;
  feedback?: Record<
    string,
    { status?: 'fixed' | 'not_an_issue' | null; vote?: 'up' | 'down' | null }
  >;
};

// ---------- UI model ----------

export type FindingGroup = 'security' | 'missing' | 'hygiene';
export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';
export type ScoreId =
  'overall' | 'security' | 'completeness' | 'maintainability';

/**
 * GapFinding.category → report tab. Security: anything an attacker can use.
 * Missing logic: behaviour the app should have but shows no evidence of.
 * Hygiene: structure and upkeep.
 */
const groupOf: Record<string, FindingGroup> = {
  SECURITY: 'security',
  AUTHENTICATION: 'security',
  AUTHORIZATION: 'security',
  VALIDATION: 'security',
  FUNCTIONAL: 'missing',
  ERROR_HANDLING: 'missing',
  DATA: 'missing',
  API: 'missing',
  ARCHITECTURE: 'hygiene',
  PERFORMANCE: 'hygiene',
  MAINTAINABILITY: 'hygiene',
};

const categoryLabel: Record<string, string> = {
  SECURITY: 'Security',
  AUTHENTICATION: 'Authentication',
  AUTHORIZATION: 'Authorization',
  VALIDATION: 'Input validation',
  FUNCTIONAL: 'Business logic',
  ERROR_HANDLING: 'Error handling',
  DATA: 'Data',
  API: 'API',
  ARCHITECTURE: 'Architecture',
  PERFORMANCE: 'Performance',
  MAINTAINABILITY: 'Maintainability',
};

export type CodeExcerpt = {
  text: string;
  startLine: number;
  /** Lines the evidence points at. Only set when the backend sent an exact range. */
  flagged: number[];
};

export type Flaw = {
  id: string;
  group: FindingGroup;
  severity: Severity;
  confidence: Confidence;
  title: string;
  category: string;
  file?: string;
  line?: number;
  /** Exact code with the flagged lines (when the backend sends line_start + code). */
  code?: CodeExcerpt;
  /** The function or class the finding points at, from the code graph (one line). */
  symbolLine?: CodeExcerpt & { symbol: string };
  whatsWrong: string;
  expected?: string;
  howToFix: string;
  fixSnippet?: string;
  whyItMatters: string;
  checkedAreas: string[];
  evidence: { file?: string; line?: number; symbol?: string; note: string }[];
  components: string[];
};

export type Capability = {
  id: string;
  name: string;
  description: string;
  confidence: Confidence;
  status: string;
  files: string[];
};

export type Report = {
  jobId: string;
  repoId: string;
  name: string;
  status: string;
  scannedAt: string | null;
  fileCount: number;
  files: string[];
  /** Display path → number of findings that point at it. */
  flagged: Map<string, number>;
  capabilities: Capability[];
  flaws: Flaw[];
  groups: Record<FindingGroup, Flaw[]>;
  journeyCount: number;
  githubBase?: string;
  ref?: string;
  branch?: string;
  commit?: string;
  /** How the scan ran, step by step. Empty until the backend stores it. */
  events: ScanEvent[];
  scores: Record<ScoreId, number | null>;
  /** Set when the AI step didn't run (e.g. quota), so empty lists aren't read as "all clear". */
  reasoningUnavailable?: string;
};

// ---------- Helpers ----------

const SEVERITY_RANK: Record<Severity, number> = {
  CRITICAL: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};
const CONFIDENCE_RANK: Record<Confidence, number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

export const bySeverity = (a: Flaw, b: Flaw) =>
  SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity] ||
  CONFIDENCE_RANK[a.confidence] - CONFIDENCE_RANK[b.confidence] ||
  a.title.localeCompare(b.title);

function confidenceOf(value: string | undefined): Confidence {
  const v = (value ?? '').toUpperCase();
  return v === 'HIGH' || v === 'MEDIUM' ? v : 'LOW';
}

const capitalize = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const lowerFirst = (s: string) =>
  /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;

/**
 * Missing-logic wording: we can only say we found no evidence of
 * something, never that it is missing for certain.
 */
export function noEvidenceTitle(title: string): string {
  const t = title.trim().replace(/\.$/, '');
  if (/^no evidence of\b/i.test(t)) return capitalize(t);
  const lead = t.match(
    /^(?:missing|no|lack of|lacks|lacking|absent|absence of|without)\s+(.+)$/i
  );
  if (lead) return `No evidence of ${lowerFirst(lead[1])}`;
  const trail = t.match(
    /^(.+?)\s+(?:is |are )?(?:missing|not implemented|not found|absent)$/i
  );
  if (trail) return `No evidence of ${lowerFirst(trail[1])}`;
  return `No evidence of ${lowerFirst(t)}`;
}

/** Same rule for running text: turns "is missing X" into "shows no evidence of X". */
export function softenMissing(text: string): string {
  return text
    .replace(/\b(is|are) missing(?=\s*(?:[.,;:!?]|$))/gim, (_, verb: string) =>
      verb.toLowerCase() === 'is'
        ? 'was not found in the scanned code'
        : 'were not found in the scanned code'
    )
    .replace(/\b(is|are) missing\b/gi, (_, verb: string) =>
      verb.toLowerCase() === 'is'
        ? 'shows no evidence of'
        : 'show no evidence of'
    )
    .replace(/\bmissing\b/gi, (m) =>
      m[0] === 'M' ? 'No evidence of' : 'no evidence of'
    );
}

/** Pulls one "WHAT WAS EXPECTED:" style section out of GapFinding.reasoning. */
function reasoningSection(
  reasoning: string | undefined,
  heading: string
): string | undefined {
  if (!reasoning) return undefined;
  const match = reasoning.match(
    new RegExp(`${heading}:\\s*\\n([\\s\\S]*?)(?:\\n\\n[A-Z ]+:|$)`)
  );
  const value = match?.[1].trim();
  return value || undefined;
}

function splitFence(text: string): { prose: string; code?: string } {
  const match = text.match(/```[\w+-]*\n?([\s\S]*?)```/);
  if (!match) return { prose: text.trim() };
  return {
    prose: text.replace(match[0], '').trim(),
    code: match[1].replace(/\n$/, ''),
  };
}

const WORKSPACE = /^.*?codeatlas_workspace\/[^/]+\//;

function cleanPath(raw: string, root: string | null): string {
  let p = raw
    .replace(/\\/g, '/')
    .replace(WORKSPACE, '')
    .replace(/^\.?\//, '');
  if (root && p.startsWith(root)) p = p.slice(root.length);
  return p;
}

/** "app/routes.py:42", "app/routes.py:42-48", "app/routes.py#L42" → path + line. */
function parseReference(ref: string | undefined): {
  path?: string;
  line?: number;
  lineEnd?: number;
} {
  if (!ref) return {};
  const value = ref.trim();
  if (!value || /^unknown/i.test(value)) return {};
  const match = value.match(/^(.*?)(?:(?::|#L)(\d+)(?:-L?(\d+))?)?$/);
  const path = match?.[1];
  if (!path || !/[./]/.test(path) || /\s/.test(path)) return {};
  return {
    path,
    line: match?.[2] ? Number(match[2]) : undefined,
    lineEnd: match?.[3] ? Number(match[3]) : undefined,
  };
}

/** GitHub ZIPs unpack into "<repo>-<branch>/"; strip that so paths match the repo. */
function archiveRoot(paths: string[], repoName: string): string | null {
  const firsts = new Set(paths.map((p) => p.split('/')[0]));
  if (firsts.size !== 1) return null;
  const [first] = firsts;
  return first &&
    repoName &&
    first.toLowerCase().startsWith(`${repoName.toLowerCase()}-`)
    ? `${first}/`
    : null;
}

// ---------- Mapping ----------

export function mapReport(job: ReportJob): Report {
  const name = repoDisplayName(job.project_name);
  const repoName = name.split('/').pop() ?? name;
  const nodes = job.graph_preview?.nodes ?? [];
  const rawFiles = nodes
    .filter((n) => n.type === 'file' || n.type === 'entry_point')
    .map((n) =>
      (n.entity?.path ?? '').replace(/\\/g, '/').replace(WORKSPACE, '')
    )
    .filter(Boolean);
  const root = archiveRoot(rawFiles, repoName);
  const files = [...new Set(rawFiles.map((p) => cleanPath(p, root)))].sort();

  // Functions and classes by name, with their "path:line" and signature line.
  const symbols = new Map<
    string,
    { path: string; line: number; text: string }[]
  >();
  for (const n of nodes) {
    if (n.type !== 'function' && n.type !== 'class') continue;
    const ev = n.entity?.evidence?.[0];
    const ref = parseReference(ev?.reference);
    if (!n.entity?.name || !ref.path || !ref.line) continue;
    const list = symbols.get(n.entity.name) ?? [];
    list.push({
      path: cleanPath(ref.path, root),
      line: ref.line,
      text: ev?.snippet_or_description ?? '',
    });
    symbols.set(n.entity.name, list);
  }

  const flaws: Flaw[] = (job.findings?.gaps ?? []).map((gap) => {
    const group = groupOf[gap.category?.toUpperCase()] ?? 'hygiene';
    const traces = gap.evidenceTraces ?? [];

    const evidence = traces.map((ev) => {
      const ref = ev.file_path
        ? { path: ev.file_path, line: ev.line_start ?? undefined }
        : parseReference(ev.reference);
      return {
        file: ref.path ? cleanPath(ref.path, root) : undefined,
        line: ref.line,
        symbol: ev.symbol || undefined,
        note:
          ev.why_it_matters ||
          ev.description ||
          ev.snippet_or_description ||
          '',
      };
    });

    // Exact code: only when the backend sends a code snippet with its line range.
    const exact = traces.find(
      (ev) =>
        ev.line_start &&
        ev.snippet_or_description &&
        ev.source_type?.toLowerCase().includes('code')
    );
    const code: CodeExcerpt | undefined = exact
      ? {
          text: exact.snippet_or_description!,
          startLine: exact.excerpt_start_line ?? exact.line_start!,
          flagged: Array.from(
            {
              length:
                (exact.line_end ?? exact.line_start!) - exact.line_start! + 1,
            },
            (_, i) => exact.line_start! + i
          ),
        }
      : undefined;

    const primary = evidence.find((e) => e.file) ?? evidence[0];
    let file = primary?.file;
    let line = exact?.line_start ?? primary?.line;

    // Resolve the named function/class through the code graph for a real line.
    let symbolLine: Flaw['symbolLine'];
    const symbolName = evidence.find((e) => e.symbol)?.symbol;
    if (symbolName) {
      const candidates = symbols.get(symbolName) ?? [];
      const hit =
        candidates.find(
          (c) =>
            !file ||
            c.path === file ||
            c.path.endsWith(file) ||
            file.endsWith(c.path)
        ) ?? (file ? undefined : candidates[0]);
      if (hit) {
        file = hit.path;
        line = line ?? hit.line;
        if (hit.text)
          symbolLine = {
            symbol: symbolName,
            text: hit.text,
            startLine: hit.line,
            flagged: [],
          };
      }
    }

    const recommendation = splitFence(gap.recommendation ?? '');
    const missing = group === 'missing';
    const soften = (s: string) => (missing ? softenMissing(s) : s);

    return {
      id: gap.id,
      group,
      severity: normalizeSeverity(gap.severity),
      confidence: confidenceOf(gap.confidence),
      title: missing ? noEvidenceTitle(gap.title) : gap.title.trim(),
      category:
        categoryLabel[gap.category?.toUpperCase()] ??
        capitalize((gap.category ?? '').toLowerCase()),
      file,
      line,
      code,
      symbolLine,
      whatsWrong: soften(
        gap.description ||
          reasoningSection(gap.reasoning, 'WHAT WAS FOUND') ||
          ''
      ),
      expected: reasoningSection(gap.reasoning, 'WHAT WAS EXPECTED'),
      howToFix: soften(recommendation.prose),
      fixSnippet: recommendation.code,
      whyItMatters: soften(
        gap.impact || reasoningSection(gap.reasoning, 'WHY IT MATTERS') || ''
      ),
      checkedAreas: gap.checkedAreas ?? [],
      evidence,
      components: (gap.affectedComponents ?? []).filter(
        (c) => c !== 'application-core'
      ),
    } satisfies Flaw;
  });

  flaws.sort(bySeverity);
  const groups: Record<FindingGroup, Flaw[]> = {
    security: [],
    missing: [],
    hygiene: [],
  };
  for (const f of flaws) groups[f.group].push(f);

  const flagged = new Map<string, number>();
  for (const f of flaws) {
    const paths = new Set(
      [f.file, ...f.evidence.map((e) => e.file)].filter(Boolean) as string[]
    );
    for (const p of paths) {
      const match =
        files.find(
          (file) =>
            file === p || file.endsWith(`/${p}`) || p.endsWith(`/${file}`)
        ) ?? p;
      flagged.set(match, (flagged.get(match) ?? 0) + 1);
    }
  }

  const capabilities: Capability[] = (job.findings?.capabilities ?? []).map(
    (c) => ({
      id: c.id,
      name: c.name,
      description: c.description ?? '',
      confidence: confidenceOf(c.confidence),
      status: (c.implementationStatus ?? 'INFERRED').toUpperCase(),
      files: [
        ...new Set(
          (c.evidence ?? [])
            .map((ev) => parseReference(ev.file_path ?? ev.reference).path)
            .filter(Boolean)
            .map((p) => cleanPath(p!, root))
        ),
      ],
    })
  );
  capabilities.sort(
    (a, b) =>
      CONFIDENCE_RANK[a.confidence] - CONFIDENCE_RANK[b.confidence] ||
      a.name.localeCompare(b.name)
  );

  const fromUrl = job.repository_url
    ? parseGitHubRepoUrl(job.repository_url)
    : null;
  const fromName = parseGitHubRepoUrl(
    job.project_name?.includes('github.com')
      ? job.project_name
      : `github.com/${name}`
  );
  const github = fromUrl ?? (name.includes('/') ? fromName : null);

  const domainNote = job.findings?.domains?.find((d) =>
    /LLM_|unavailable/i.test(d.reasoning_summary ?? '')
  )?.reasoning_summary;

  return {
    jobId: job.job_id,
    repoId: job.repo_id,
    name,
    status: job.status,
    scannedAt: job.completed_at ?? job.created_at,
    fileCount: files.length,
    files,
    flagged,
    capabilities,
    flaws,
    groups,
    journeyCount: job.findings?.journeys?.length ?? 0,
    githubBase: github ? `https://github.com/${github.fullName}` : undefined,
    ref: job.commit_sha ?? job.branch ?? 'HEAD',
    branch: job.branch,
    commit: job.commit_sha,
    events: Array.isArray(job.events) ? job.events : [],
    // Real scores only, and only once the scoring work ships (flags.scores).
    scores: {
      overall: flags.scores ? (job.scores?.overall ?? null) : null,
      security: flags.scores ? (job.scores?.security ?? null) : null,
      completeness: flags.scores ? (job.scores?.completeness ?? null) : null,
      maintainability: flags.scores
        ? (job.scores?.maintainability ?? null)
        : null,
    },
    reasoningUnavailable:
      flaws.length === 0 && capabilities.length === 0 && domainNote
        ? 'The AI step of this scan didn’t run, so capabilities and findings are empty, not clear. Re-scan to try again.'
        : undefined,
  };
}

export function githubLineHref(
  report: Report,
  file?: string,
  line?: number
): string | undefined {
  if (!report.githubBase || !file) return undefined;
  const path = file.split('/').map(encodeURIComponent).join('/');
  return `${report.githubBase}/blob/${encodeURIComponent(report.ref ?? 'HEAD')}/${path}${line ? `#L${line}` : ''}`;
}

export async function fetchReport(jobId: string): Promise<ReportJob> {
  const res = await fetchApi(`/repositories/jobs/${encodeURIComponent(jobId)}`);
  return res.json();
}

// ---------- Feedback (docs/backend-designs.md §6; behind flags.findingFeedback) ----------

export type FeedbackKind = 'fixed' | 'not_an_issue' | 'helpful' | 'not_helpful';

/** `active: false` clears a "fixed" / "not an issue" mark. Votes are always active (the latest one wins). */
export async function sendFindingFeedback(
  jobId: string,
  findingId: string,
  kind: FeedbackKind,
  active = true
): Promise<void> {
  await fetchApi(
    `/findings/${encodeURIComponent(jobId)}/${encodeURIComponent(findingId)}/feedback`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, active }),
    }
  );
}

// ---------- Export (existing POST /reports/export) ----------

export type ExportFormat = 'markdown' | 'html' | 'csv' | 'json';
const EXT: Record<ExportFormat, string> = {
  markdown: 'md',
  html: 'html',
  csv: 'csv',
  json: 'json',
};

export async function downloadExport(
  jobId: string,
  name: string,
  format: ExportFormat
): Promise<void> {
  const res = await fetchApi('/reports/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ job_id: jobId, format }),
    timeoutMs: 60_000,
  });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name.replace(/[^\w.-]+/g, '-')}-report.${EXT[format]}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
