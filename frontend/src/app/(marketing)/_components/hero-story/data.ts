import { demoReport } from '@/lib/demo-report';

/**
 * Content and timing for the landing scroll story. Every scene reads the
 * same scroll progress (0 at the top of the section, 1 at the end), so the
 * numbers below are the whole choreography in one place.
 */

/** The file the beam scans: the sample report's payments webhook. Line 42 matches its critical finding. */
export const scanFile = {
  path: 'src/payments/stripe.ts',
  firstLine: 36,
  lines: [
    "import { stripe } from '../lib/stripe';",
    "import { requireUser } from '../auth';",
    "import { markPaid } from '../bookings';",
    "import { isAdmin } from '../admin';",
    '',
    "app.post('/hook', async (req, res) => {",
    '  const event = req.body;',
    "  if (event.type === 'invoice.paid') {",
    '    await markPaid(event.data.object);',
    '  }',
    '  res.sendStatus(200);',
    '});',
  ],
};

/** Phones show lines 41–47 only; tablets and up show the whole file. */
export const compactFrom = 41;

export type Pin = { line: number; issue: string; node: NodeName };

/** Red pins the scan leaves, and the capability each flaw belongs to. */
export const pins: Pin[] = [
  { line: 37, issue: 'Auth never called', node: 'Login' },
  { line: 42, issue: 'Unsigned webhook', node: 'Payments' },
  { line: 44, issue: 'No replay guard', node: 'Payments' },
];

export const pinLabel = (pin: Pin) => `stripe.ts:${pin.line} · ${pin.issue}`;

/**
 * Capabilities on the map. `lines` are the code lines that fly into the node,
 * first visible one wins (phones don't show the imports). Positions: `wide`
 * in stage units (100 × 80), `compact` in percent of the box.
 */
export const nodes = [
  {
    name: 'API core',
    lines: [41],
    wide: [48, 40],
    compact: [50, 50],
    hub: true,
  },
  { name: 'Login', lines: [37], wide: [17, 16], compact: [22, 16], hub: false },
  {
    name: 'Payments',
    lines: [36, 42],
    wide: [79, 15],
    compact: [66, 16],
    hub: false,
  },
  {
    name: 'Bookings',
    lines: [38, 44],
    wide: [80, 64],
    compact: [72, 84],
    hub: false,
  },
  { name: 'Admin', lines: [39], wide: [18, 64], compact: [26, 84], hub: false },
] as const;

export type NodeName = (typeof nodes)[number]['name'];

/** Every route starts and ends on a node: each capability to the API core, plus the webhook that marks bookings paid. */
export const routes: [NodeName, NodeName][] = [
  ['API core', 'Login'],
  ['API core', 'Payments'],
  ['API core', 'Bookings'],
  ['API core', 'Admin'],
  ['Payments', 'Bookings'],
];

/** Flaws per node, from the pins. `phone` counts only the pins phones show. */
export function flawsFor(name: NodeName, phone: boolean) {
  return pins.filter(
    (p) => p.node === name && (!phone || p.line >= compactFrom)
  ).length;
}

export const healthScore = demoReport.scores.overall;

export const checks = [
  {
    label: 'Capabilities mapped',
    value: String(demoReport.capabilities.length),
  },
  { label: 'Critical flaws open', value: '0' },
  { label: 'Missing logic open', value: '0' },
  { label: 'Health score', value: 'score' },
  { label: 'Ready to ship', value: 'final' },
] as const;

export const scenes = [
  {
    word: 'Scan.',
    caption: 'Connect GitHub and pick a repo. CodeAtlas reads every line.',
  },
  {
    word: 'Understand.',
    caption: 'Each flaw pinned to its file and line, each feature on one map.',
  },
  {
    word: 'Ship.',
    caption: 'Fix what matters first, then re-scan to prove it.',
  },
] as const;

export const storySummary =
  'An animation of a scan: CodeAtlas sweeps a payments file and pins its flaws to their lines, maps the code into an API core with Login, Payments, Bookings and Admin around it, then re-checks it until the health score reads 92 and the repo is ready to ship.';

/** Scroll progress (0–1) at which each beat happens. */
export const t = {
  // Scene 1 → 2
  sceneTwo: 0.3,
  codeOut: [0.31, 0.37],
  /** Lines lift off at the first number and land, one after another, by the second. */
  carry: [0.3, 0.46],
  unfold: [0.32, 0.44],
  /** Nodes with no line to carry in (phones) appear here. */
  nodesIn: [0.42, 0.47],
  routes: [0.47, 0.57],
  // Scene 2 → 3
  sceneThree: 0.63,
  mapOut: [0.63, 0.72],
  foldIn: [0.65, 0.75],
  markIn: [0.73, 0.77],
  markUp: [0.77, 0.83],
  pipelineIn: [0.79, 0.83],
  ticks: [0.84, 0.86, 0.88, 0.93, 0.95],
  score: [0.89, 0.93],
};

/**
 * The X-ray band: sweeps down in `travelMs`, rests, repeats every `cycleMs`.
 * `band` is its height as a share of the code. Keep in step with the
 * --animate-xray-band tokens.
 */
export const sweep = {
  delayMs: 500,
  travelMs: 2400,
  cycleMs: 3600,
  band: 0.22,
};

/**
 * When the beam (the band's leading edge) first reaches a point `y` of the way
 * down the code, 0–1. The edge travels 1 + band in `travelMs`.
 */
export const beamDelay = (y: number) =>
  `${Math.round(sweep.delayMs + (sweep.travelMs * y) / (1 + sweep.band))}ms`;

const KEYWORDS = new Set(['import', 'from', 'const', 'async', 'await', 'if']);

export type TokenKind = 'keyword' | 'string' | 'call' | 'name' | 'plain';

/** Splits a line into the pieces the X-ray outlines: keywords, strings, calls and names. */
export function tokenize(line: string): { text: string; kind: TokenKind }[] {
  const parts = line.match(/'[^']*'|[A-Za-z_$][\w$]*|\s+|./g) ?? [];
  return parts.map((text, i) => {
    if (text.startsWith("'")) return { text, kind: 'string' };
    if (/^[A-Za-z_$]/.test(text)) {
      if (KEYWORDS.has(text)) return { text, kind: 'keyword' };
      return { text, kind: parts[i + 1] === '(' ? 'call' : 'name' };
    }
    return { text, kind: 'plain' };
  });
}
