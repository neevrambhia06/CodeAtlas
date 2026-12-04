/*
 * Sample mode for local UI work: answers fetchApi with canned data so the
 * signed-in screens render without a backend or a login. Only loaded when
 * `next dev` runs with NEXT_PUBLIC_DEV_MOCK_API=1 (see lib/api.ts); a
 * production build never includes this file. Shapes follow the backend
 * routes (repositories/routes.py, users/routes.py, reasoning_engine/routes.py).
 */

const hoursAgo = (h: number) =>
  new Date(Date.now() - h * 3_600_000).toISOString();

const user = {
  user_id: 'dev-user',
  email: 'dev@example.com',
  name: 'Dev User',
  role: 'Admin',
  organization_id: 'org-default',
  auth_provider: 'email',
  consent_given: true,
  consent_timestamp: hoursAgo(24 * 30),
  consent_version: 'v1.0',
  created_at: hoursAgo(24 * 30),
};

const ev = (
  file: string,
  line: number,
  snippet: string,
  description: string
) => ({
  evidence_id: `${file}:${line}`,
  source_type: 'CODE',
  reference: `${file}:${line}`,
  file_path: file,
  line_start: line,
  line_end: line,
  snippet_or_description: snippet,
  description,
});

const capabilities = [
  {
    id: 'cap-login',
    name: 'Login',
    description: 'Email and password sign-in with sessions stored in Redis.',
    confidence: 'HIGH',
    implementationStatus: 'CONFIRMED',
    entryPoints: ['POST /auth/login', 'POST /auth/logout'],
    evidence: [
      ev(
        'src/auth/session.ts',
        18,
        "router.post('/login', async (req, res) => {",
        'Login route'
      ),
    ],
  },
  {
    id: 'cap-payments',
    name: 'Payments',
    description: 'Stripe checkout and a webhook that marks bookings paid.',
    confidence: 'HIGH',
    implementationStatus: 'CONFIRMED',
    entryPoints: ['POST /checkout', 'POST /hook'],
    evidence: [
      ev(
        'src/payments/stripe.ts',
        41,
        "app.post('/hook', async (req, res) => {",
        'Stripe webhook'
      ),
    ],
  },
  {
    id: 'cap-bookings',
    name: 'Bookings',
    description: 'Create, list and cancel bookings for a venue.',
    confidence: 'HIGH',
    implementationStatus: 'CONFIRMED',
    entryPoints: ['POST /bookings', 'GET /bookings', 'DELETE /bookings/:id'],
    evidence: [
      ev(
        'src/bookings/routes.ts',
        12,
        "router.post('/', requireUser, createBooking);",
        'Bookings routes'
      ),
    ],
  },
  {
    id: 'cap-chat',
    name: 'Chat',
    description: 'A socket channel per booking; history is not saved yet.',
    confidence: 'MEDIUM',
    implementationStatus: 'PARTIALLY_IMPLEMENTED',
    entryPoints: ['WS /chat'],
    evidence: [
      ev(
        'src/chat/socket.ts',
        9,
        "io.on('connection', (socket) => {",
        'Socket handler'
      ),
    ],
  },
  {
    id: 'cap-admin',
    name: 'Admin',
    description: 'Admin pages are referenced but no routes were found.',
    confidence: 'LOW',
    implementationStatus: 'INFERRED',
    entryPoints: [],
    evidence: [
      ev(
        'src/admin/index.ts',
        3,
        "export { isAdmin } from './guard';",
        'Admin guard export'
      ),
    ],
  },
];

const gaps = [
  {
    id: 'gap-webhook-signature',
    title: 'Stripe webhook accepts unsigned events',
    severity: 'CRITICAL',
    category: 'SECURITY',
    description:
      'The webhook reads req.body without verifying the Stripe-Signature header, so anyone can mark a booking paid.',
    impact: 'Free bookings by posting a fake invoice.paid event.',
    recommendation:
      'Verify the event with stripe.webhooks.constructEvent and the endpoint secret before acting on it.',
    affectedComponents: ['Payments'],
    evidenceTraces: [
      ev(
        'src/payments/stripe.ts',
        42,
        'const event = req.body;',
        'Event used without a signature check'
      ),
    ],
    confidence: 'HIGH',
  },
  {
    id: 'gap-sql-injection',
    title: 'SQL built from user input',
    severity: 'HIGH',
    category: 'SECURITY',
    description: 'The booking search interpolates the query string into SQL.',
    impact: 'Reads or changes any row in the database.',
    recommendation: 'Use a parameterised query.',
    affectedComponents: ['Bookings'],
    evidenceTraces: [
      ev(
        'db/queries.py',
        42,
        'cur.execute(f"SELECT * FROM bookings WHERE id={uid}")',
        'f-string SQL'
      ),
    ],
    confidence: 'HIGH',
  },
  {
    id: 'gap-auth-missing',
    title: 'Checkout route never calls requireUser',
    severity: 'HIGH',
    category: 'AUTHORIZATION',
    description:
      'requireUser is imported but the checkout route does not use it.',
    impact: 'Anyone can start a checkout for another user’s booking.',
    recommendation:
      'Add requireUser to the checkout route and check the booking belongs to the user.',
    affectedComponents: ['Login', 'Payments'],
    evidenceTraces: [
      ev(
        'src/payments/stripe.ts',
        37,
        "import { requireUser } from '../auth';",
        'Imported, never called'
      ),
    ],
    confidence: 'MEDIUM',
  },
  {
    id: 'gap-replay',
    title: 'No replay guard on the webhook',
    severity: 'MEDIUM',
    category: 'VALIDATION',
    description: 'The same event id can be processed twice.',
    impact: 'Duplicate side effects such as two confirmation emails.',
    recommendation: 'Store processed event ids and skip repeats.',
    affectedComponents: ['Payments'],
    evidenceTraces: [
      ev(
        'src/payments/stripe.ts',
        44,
        'await markPaid(event.data.object);',
        'No idempotency check'
      ),
    ],
    confidence: 'MEDIUM',
  },
  {
    id: 'gap-refund',
    title: 'Booking cancel flow has no refund hook',
    severity: 'MEDIUM',
    category: 'DATA',
    description:
      'Cancelling a paid booking deletes it but never calls Stripe to refund.',
    impact: 'Customers who cancel are not refunded.',
    recommendation:
      'Issue a refund (or queue one) when a paid booking is cancelled.',
    affectedComponents: ['Bookings', 'Payments'],
    evidenceTraces: [],
    checkedAreas: ['src/bookings/cancel.ts', 'src/payments/'],
    confidence: 'LOW',
  },
  {
    id: 'gap-errors',
    title: 'Socket errors are swallowed',
    severity: 'LOW',
    category: 'ERROR_HANDLING',
    description: 'The chat socket catches errors and does nothing with them.',
    impact: 'Failures are invisible in logs.',
    recommendation: 'Log the error and tell the client the message failed.',
    affectedComponents: ['Chat'],
    evidenceTraces: [
      ev('src/chat/socket.ts', 27, '} catch (e) {}', 'Empty catch'),
    ],
    confidence: 'HIGH',
  },
];

const step = (name: string, action: string, file: string, line: number) => ({
  name,
  action,
  step_type: 'ACTION',
  confidence: 'HIGH',
  evidence: [ev(file, line, action, name)],
});

const journeys = [
  {
    journey_id: 'j-book',
    name: 'Book and pay',
    status: 'COMPLETE',
    steps: [
      step('Sign up', 'POST /auth/register', 'src/auth/register.ts', 10),
      step('Book', 'POST /bookings', 'src/bookings/routes.ts', 12),
      step('Pay', 'POST /checkout', 'src/payments/stripe.ts', 20),
      step('Confirmed', 'POST /hook → markPaid', 'src/payments/stripe.ts', 44),
    ],
  },
  {
    journey_id: 'j-cancel',
    name: 'Cancel a booking',
    status: 'BROKEN',
    steps: [
      step('Open booking', 'GET /bookings/:id', 'src/bookings/routes.ts', 20),
      step('Cancel', 'DELETE /bookings/:id', 'src/bookings/cancel.ts', 8),
      {
        name: 'Refund',
        action: 'Refund: missing',
        step_type: 'MISSING',
        confidence: 'LOW',
        evidence: [],
      },
    ],
  },
];

const graph_preview = {
  nodes: capabilities.map((c) => ({
    id: c.id,
    label: c.name,
    type: 'CAPABILITY',
    entity: { name: c.name, evidence: c.evidence },
  })),
};

type Job = {
  job_id: string;
  repo_id: string;
  project_name: string;
  status: string;
  created_at: string;
  completed_at: string | null;
  organization_id: string;
  finding_count?: number | null;
};

// acme/booking-api has a scan history across the last 12 weeks, for the report's activity panel.
const bookingHistory: Job[] = [
  [5, 7],
  [9, 8],
  [16, 9],
  [16.3, 9],
  [23, 10],
  [30, 11],
  [37, 11],
  [44, 12],
  [51, 12],
  [58, 13],
  [72, 14],
  [79, 14],
].map(([days, count], i) => ({
  job_id: `job-booking-h${i}`,
  repo_id: 'repo-booking',
  project_name: 'acme/booking-api',
  status: 'COMPLETED',
  created_at: hoursAgo(days * 24),
  completed_at: hoursAgo(days * 24 - 0.02),
  organization_id: 'org-default',
  finding_count: count,
}));

const jobs: Job[] = [
  {
    job_id: 'job-booking-3',
    repo_id: 'repo-booking',
    project_name: 'acme/booking-api',
    status: 'COMPLETED',
    created_at: hoursAgo(2.1),
    completed_at: hoursAgo(2),
    organization_id: 'org-default',
    finding_count: gaps.length,
  },
  {
    job_id: 'job-web-1',
    repo_id: 'repo-web',
    project_name: 'acme/storefront-web',
    status: 'COMPLETED',
    created_at: hoursAgo(27),
    completed_at: hoursAgo(26.8),
    organization_id: 'org-default',
    finding_count: 0,
  },
  {
    job_id: 'job-booking-2',
    repo_id: 'repo-booking',
    project_name: 'acme/booking-api',
    status: 'COMPLETED',
    created_at: hoursAgo(72),
    completed_at: hoursAgo(71.9),
    organization_id: 'org-default',
    finding_count: 7,
  },
  {
    job_id: 'job-worker-1',
    repo_id: 'repo-worker',
    project_name: 'acme/email-worker',
    status: 'FAILED',
    created_at: hoursAgo(96),
    completed_at: hoursAgo(95.9),
    organization_id: 'org-default',
    finding_count: null,
  },
  ...bookingHistory,
];

/** The event log proposed in docs/backend-designs.md §7a, for a finished scan. */
function eventsFor(job: Job) {
  const start = new Date(job.created_at).getTime();
  let t = 0;
  let seq = 0;
  const at = (ms: number) => new Date(start + (t += ms)).toISOString();
  const out: Record<string, unknown>[] = [];
  const stepPair = (
    stage: string,
    startMsg: string,
    endMsg: string,
    ms: number,
    count?: number
  ) => {
    out.push({ seq: seq++, at: at(0), kind: 'step', stage, message: startMsg });
    out.push({
      seq: seq++,
      at: at(ms),
      kind: 'step',
      stage,
      message: endMsg,
      duration_ms: ms,
      count,
    });
  };
  stepPair('fetch', 'Cloning acme/booking-api@main', 'Cloned a41f9c2', 3100);
  stepPair('read', 'Reading files', 'Read 214 files', 9400, 214);
  out.push({
    seq: seq++,
    at: at(0),
    kind: 'step',
    stage: 'capabilities',
    message: 'Detecting capabilities',
  });
  for (const c of capabilities)
    out.push({
      seq: seq++,
      at: at(900),
      kind: 'capability',
      stage: 'capabilities',
      message: c.name,
    });
  out.push({
    seq: seq++,
    at: at(200),
    kind: 'step',
    stage: 'capabilities',
    message: `Mapped ${capabilities.length} capabilities`,
    duration_ms: 4700,
    count: capabilities.length,
  });
  out.push({
    seq: seq++,
    at: at(0),
    kind: 'step',
    stage: 'flaws',
    message: 'Checking for security flaws',
  });
  const security = gaps.filter((g) =>
    ['SECURITY', 'AUTHORIZATION', 'VALIDATION'].includes(g.category)
  );
  for (const g of security) {
    const e = g.evidenceTraces[0];
    out.push({
      seq: seq++,
      at: at(2600),
      kind: 'flaw',
      stage: 'flaws',
      message: g.title,
      file: e?.file_path,
      line: e?.line_start,
      severity: g.severity,
    });
  }
  out.push({
    seq: seq++,
    at: at(300),
    kind: 'step',
    stage: 'flaws',
    message: `Found ${security.length} security flaws`,
    duration_ms: 10700,
    count: security.length,
  });
  out.push({
    seq: seq++,
    at: at(0),
    kind: 'step',
    stage: 'missing_logic',
    message: 'Checking for missing logic',
  });
  for (const g of gaps.filter((x) => !security.includes(x))) {
    const e = g.evidenceTraces[0];
    out.push({
      seq: seq++,
      at: at(2900),
      kind: 'gap',
      stage: 'missing_logic',
      message: g.title,
      file: e?.file_path,
      line: e?.line_start,
      severity: g.severity,
    });
  }
  out.push({
    seq: seq++,
    at: at(200),
    kind: 'step',
    stage: 'missing_logic',
    message: 'Checked 2 flows',
    duration_ms: 6000,
    count: 2,
  });
  stepPair('save', 'Saving the report', 'Report saved', 1300);
  return out;
}

function jobDetail(job: Job) {
  const done = job.status === 'COMPLETED';
  return {
    ...job,
    error:
      job.status === 'FAILED'
        ? 'Could not clone the repository: it is private or no longer exists.'
        : null,
    stage: done ? 'save' : 'fetch',
    progress: done ? 100 : 0,
    branch: 'main',
    commit_sha: 'a41f9c2e7b0d4c1f9e8a6b5d3c2e1f0a9b8c7d6e',
    repository_url: `https://github.com/${job.project_name}`,
    // No scores: the backend doesn't compute them yet, so the rings show their unscored state.
    events: done && job.job_id === 'job-booking-3' ? eventsFor(job) : [],
    findings: done
      ? { capabilities, gaps, journeys, domains: [], architecture: [] }
      : null,
    graph_preview: done ? graph_preview : null,
  };
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/** A canned response for `endpoint`, or null to fall through to the real API. */
export function mockFetch(
  endpoint: string,
  init: RequestInit = {}
): Response | null {
  const method = (init.method ?? 'GET').toUpperCase();
  const path =
    endpoint
      .replace(/^https?:\/\/[^/]+/, '')
      .split('?')[0]
      .replace(/\/+$/, '') || '/';
  const query = new URLSearchParams(endpoint.split('?')[1] ?? '');

  // The contact form (docs/backend-designs.md §8): accepted, nothing stored.
  if (method === 'POST' && path === '/contact')
    return json({ received: true }, 202);

  if (method !== 'GET') {
    return json(
      {
        detail:
          'Sample mode: the backend isn’t running, so changes aren’t saved.',
      },
      503
    );
  }

  if (path === '/users/me') return json(user);
  if (path === '/auth/mfa/status')
    return json({ mfa_enabled: false, enabled: false });
  if (path === '/repositories') {
    const seen = new Map(jobs.map((j) => [j.repo_id, j.project_name]));
    return json({
      repositories: [...seen].map(([repo_id, name]) => ({ repo_id, name })),
    });
  }
  if (path === '/repositories/jobs') {
    const status = query.get('status');
    const search = query.get('search')?.toLowerCase();
    const list = jobs
      .filter(
        (j) =>
          (!status || j.status === status) &&
          (!search || j.project_name.toLowerCase().includes(search))
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return json({ jobs: list.slice(0, Number(query.get('limit') ?? 50)) });
  }
  const jobMatch = path.match(/^\/repositories\/jobs\/([^/]+)$/);
  if (jobMatch) {
    const job = jobs.find((j) => j.job_id === decodeURIComponent(jobMatch[1]));
    return job ? json(jobDetail(job)) : json({ detail: 'Job not found' }, 404);
  }
  if (/^\/capabilities\/[^/]+$/.test(path)) return json({ capabilities });
  if (/^\/logic-gaps\/[^/]+$/.test(path)) return json({ logic_gaps: gaps });
  if (/^\/journeys\/[^/]+$/.test(path)) return json({ journeys });
  if (path === '/github/installations') return json({ installations: [] });
  if (path === '/admin/users') return json({ users: [user], total: 1 });
  if (path === '/admin/audit-logs') {
    return json({
      logs: [
        {
          timestamp: hoursAgo(2),
          action: 'SCAN_COMPLETED',
          user_id: user.user_id,
          organization_id: user.organization_id,
        },
        {
          timestamp: hoursAgo(5),
          action: 'LOGIN_SUCCESS',
          user_id: user.user_id,
          organization_id: user.organization_id,
        },
      ],
      total: 2,
    });
  }
  if (path === '/admin/system-analytics') {
    return json({
      total_repositories: 3,
      total_jobs: jobs.length,
      active_users: 1,
      avg_processing_time_sec: 124.5,
    });
  }

  return json({ detail: `Sample mode has no data for ${path}.` }, 404);
}
