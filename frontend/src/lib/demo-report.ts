import type {
  CapabilityStatus,
  Confidence,
} from '@/components/ui/CapabilityTag';
import type { Severity } from '@/components/ui/SeverityBadge';

/**
 * A static, made-up sample report for the landing page and /demo. It is
 * always labelled "Sample report" wherever it appears. Field names follow
 * the backend's report shape so the real report can reuse the same views.
 */
export type DemoFinding = {
  id: string;
  title: string;
  /** flaw: a security problem; missing: absent logic; verified: checked and fine. */
  kind: 'flaw' | 'missing' | 'verified';
  severity?: Severity;
  file: string;
  line: number;
  description: string;
  snippet?: { startLine: number; code: string; highlightLine: number };
};

export const demoReport = {
  repo: 'acme/booking-api',
  branch: 'main',
  languages: ['TypeScript', 'Python'],
  /** Shown only when flags.scores is on. */
  scores: { overall: 92, security: 92, completeness: 84, maintainability: 88 },
  capabilities: [
    {
      name: 'Login',
      status: 'CONFIRMED',
      confidence: 'HIGH',
      where: 'src/auth/session.ts',
    },
    {
      name: 'Payments',
      status: 'CONFIRMED',
      confidence: 'HIGH',
      where: 'src/payments/stripe.ts',
    },
    {
      name: 'Bookings',
      status: 'CONFIRMED',
      confidence: 'HIGH',
      where: 'src/bookings/',
    },
    {
      name: 'Chat',
      status: 'PARTIALLY_IMPLEMENTED',
      confidence: 'MEDIUM',
      where: 'src/chat/socket.ts',
    },
    {
      name: 'Admin',
      status: 'INFERRED',
      confidence: 'LOW',
      where: 'src/admin/',
    },
  ] satisfies {
    name: string;
    status: CapabilityStatus;
    confidence: Confidence;
    where: string;
  }[],
  findings: [
    {
      id: 'stripe-webhook',
      title: 'Unverified Stripe webhook signature',
      kind: 'flaw',
      severity: 'CRITICAL',
      file: 'src/payments/stripe.ts',
      line: 42,
      description:
        'The webhook handler trusts the request body without checking the Stripe-Signature header, so anyone can post a fake "payment succeeded" event.',
      snippet: {
        startLine: 41,
        code: "router.post('/webhooks/stripe', async (req, res) => {\n  const event = req.body;\n  if (event.type === 'payment_intent.succeeded') {\n    await markBookingPaid(event.data.object.metadata.bookingId);\n  }",
        highlightLine: 42,
      },
    },
    {
      id: 'sql-injection',
      title: 'SQL built from user input',
      kind: 'flaw',
      severity: 'HIGH',
      file: 'db/queries.py',
      line: 42,
      description:
        'The user id is formatted straight into the query string. Use a parameterised query.',
      snippet: {
        startLine: 41,
        code: 'q = "SELECT * FROM users"\ncur.execute(f"{q} WHERE id={uid}")',
        highlightLine: 42,
      },
    },
    {
      id: 'refund-hook',
      title: 'Booking cancel flow has no refund hook',
      kind: 'missing',
      file: 'src/bookings/cancel.ts',
      line: 88,
      description:
        'Cancelling a paid booking marks it cancelled but never issues a refund or records why not.',
    },
    {
      id: 'jwt-rotation',
      title: 'JWT rotation and rate limits in place',
      kind: 'verified',
      file: 'src/auth/session.ts',
      line: 19,
      description:
        'Refresh tokens rotate on use and login is rate limited per IP.',
    },
  ] satisfies DemoFinding[],
};

/** Short lines for the landing ticker. */
export const demoTicker = [
  'Auth detected',
  'SQL injection at db/queries.py:42',
  'Payments detected',
  'No refund flow',
  'Unverified webhook at stripe.ts:42',
  'Bookings detected',
];
