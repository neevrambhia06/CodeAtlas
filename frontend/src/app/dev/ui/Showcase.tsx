'use client';

import type { ReactNode } from 'react';
import { Plus, Search } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  Badge,
  type BadgeTone,
  type BadgeVariant,
} from '@/components/ui/Badge';
import { Button, type ButtonVariant } from '@/components/ui/Button';
import { CapabilityTag } from '@/components/ui/CapabilityTag';
import { Card, CardHeader } from '@/components/ui/Card';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { GlassCard } from '@/components/ui/GlassCard';
import { Input } from '@/components/ui/Input';
import { RepoRow } from '@/components/ui/RepoRow';
import { ScoreRing } from '@/components/ui/ScoreRing';
import { SeverityBadge } from '@/components/ui/SeverityBadge';
import { Tabs } from '@/components/ui/Tabs';
import { Ticker } from '@/components/ui/Ticker';
import { Toast, ToastProvider, useToast } from '@/components/ui/Toast';
import { Toggle } from '@/components/ui/Toggle';

/* ── Showcase scaffolding ──────────────────────────────────────────── */

const SECTIONS = [
  ['foundations', 'Foundations'],
  ['buttons', 'Button'],
  ['cards', 'Card and GlassCard'],
  ['inputs', 'Input'],
  ['tabs', 'Tabs'],
  ['toggles', 'Toggle'],
  ['badges', 'Badge'],
  ['severity', 'SeverityBadge'],
  ['capabilities', 'CapabilityTag'],
  ['scores', 'ScoreRing'],
  ['repos', 'RepoRow'],
  ['code', 'CodeBlock'],
  ['toasts', 'Toast'],
  ['ticker', 'Ticker'],
] as const;

type Forced = 'hover' | 'focus';
const STATES: Array<{ id: 'default' | Forced | 'disabled'; label: string }> = [
  { id: 'default', label: 'Default' },
  { id: 'hover', label: 'Hover' },
  { id: 'focus', label: 'Focus' },
  { id: 'disabled', label: 'Disabled' },
];

function Section({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-8 border-t border-navy-500 pt-10"
    >
      <h2
        id={`${id}-title`}
        className="font-display text-headline-lg font-bold text-cloud"
      >
        {title}
      </h2>
      <p className="mt-2 max-w-prose text-body-md text-cloud-muted">{intro}</p>
      <div className="mt-6 flex flex-col gap-6">{children}</div>
    </section>
  );
}

/** A labelled cell. `force` pins hover/focus styles on for visual review. */
function Specimen({
  label,
  force,
  className,
  children,
}: {
  label: string;
  force?: Forced;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('flex flex-col gap-2.5', className)}>
      <span className="font-mono text-code-sm text-cloud-muted">{label}</span>
      <div
        data-force-state={force}
        className="flex flex-wrap items-center gap-3"
      >
        {children}
      </div>
    </div>
  );
}

function StateGrid({
  render,
  label,
}: {
  label?: string;
  render: (state: (typeof STATES)[number]['id']) => ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      {label && <h3 className="font-lcd text-label-lg text-cloud">{label}</h3>}
      <div className="grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
        {STATES.map((s) => (
          <Specimen
            key={s.id}
            label={s.label}
            force={s.id === 'hover' || s.id === 'focus' ? s.id : undefined}
          >
            {render(s.id)}
          </Specimen>
        ))}
      </div>
    </div>
  );
}

/* ── Data ──────────────────────────────────────────────────────────── */

const COLORS: Array<{
  name: string;
  swatch: string;
  hex: string;
  use: string;
  ink?: string;
}> = [
  {
    name: 'navy-900',
    swatch: 'bg-navy-900',
    hex: '#0B2233',
    use: 'Code, inputs, footer',
  },
  {
    name: 'navy-800',
    swatch: 'bg-navy-800',
    hex: '#102C40',
    use: 'Page background',
  },
  { name: 'navy-700', swatch: 'bg-navy-700', hex: '#163A52', use: 'Cards' },
  { name: 'navy-600', swatch: 'bg-navy-600', hex: '#1B4260', use: 'Hover' },
  { name: 'navy-500', swatch: 'bg-navy-500', hex: '#224A66', use: 'Borders' },
  {
    name: 'cloud',
    swatch: 'bg-cloud',
    hex: '#F7FAFC',
    use: 'Text',
    ink: 'text-navy-800',
  },
  {
    name: 'cloud-muted',
    swatch: 'bg-cloud-muted',
    hex: '#9FB3C4',
    use: 'Secondary text',
    ink: 'text-navy-800',
  },
  {
    name: 'lime',
    swatch: 'bg-lime',
    hex: '#DBFF00',
    use: 'Accent, ≤5%',
    ink: 'text-navy-800',
  },
  {
    name: 'lime-hover',
    swatch: 'bg-lime-hover',
    hex: '#C6E600',
    use: 'Accent hover',
    ink: 'text-navy-800',
  },
  {
    name: 'critical',
    swatch: 'bg-critical',
    hex: '#FF5C5C',
    use: 'Critical',
    ink: 'text-navy-800',
  },
  {
    name: 'warning',
    swatch: 'bg-warning',
    hex: '#FFB020',
    use: 'Warning, high',
    ink: 'text-navy-800',
  },
  {
    name: 'good',
    swatch: 'bg-good',
    hex: '#3DDC97',
    use: 'Good, fixed',
    ink: 'text-navy-800',
  },
  {
    name: 'info',
    swatch: 'bg-info',
    hex: '#5AA9E6',
    use: 'Info, medium',
    ink: 'text-navy-800',
  },
];

const TYPE: Array<{ token: string; className: string; sample: string }> = [
  {
    token: 'display-hero · 112',
    className:
      'font-display font-bold text-display-md sm:text-display-lg lg:text-display-hero',
    sample: 'Scan. Understand. Ship.',
  },
  {
    token: 'display-lg · 56',
    className: 'font-display font-bold text-display-md md:text-display-lg',
    sample: 'Know every line.',
  },
  {
    token: 'display-md · 40',
    className: 'font-display font-bold text-headline-lg md:text-display-md',
    sample: 'Zero blind spots.',
  },
  {
    token: 'headline-lg · 32',
    className: 'font-display font-bold text-headline-lg',
    sample: 'Everything your code isn’t telling you.',
  },
  {
    token: 'headline-md · 20',
    className: 'font-display font-bold text-headline-md',
    sample: 'Top security flaws',
  },
  {
    token: 'headline-sm · 16',
    className: 'font-display font-bold text-headline-sm',
    sample: 'Missing logic',
  },
  {
    token: 'score-xl · LCD',
    className: 'font-lcd text-score-xl text-lime tabular-nums',
    sample: '92',
  },
  {
    token: 'score-lg · LCD',
    className: 'font-lcd text-score-lg tabular-nums',
    sample: '78 / 100',
  },
  {
    token: 'label-lg · LCD',
    className: 'font-lcd text-label-lg',
    sample: 'Connect GitHub',
  },
  {
    token: 'label-md · LCD',
    className: 'font-lcd text-label-md',
    sample: 'Projects  Reports  Settings',
  },
  {
    token: 'label-sm · LCD',
    className: 'font-lcd text-label-sm',
    sample: 'Scanned 2h ago',
  },
  {
    token: 'body-lg · mono 15',
    className: 'font-mono text-body-lg max-w-prose',
    sample:
      'Connect GitHub, pick a repository, and get capabilities, pinned security flaws, missing logic and health scores.',
  },
  {
    token: 'body-md · mono 14',
    className: 'font-mono text-body-md max-w-prose text-cloud-muted',
    sample:
      'The query interpolates user_id directly into the SQL string, so crafted input changes the query.',
  },
  {
    token: 'body-sm · mono 13',
    className: 'font-mono text-body-sm text-cloud-muted',
    sample: 'Usually takes under a minute. You can leave this page.',
  },
  {
    token: 'code-md · mono 13',
    className: 'font-mono text-code-md',
    sample: 'cursor.execute(sql, (user_id, limit))',
  },
];

const FLAW_CODE = `def get_user_orders(conn, user_id: str):
    cursor = conn.cursor()
    # Fetch recent orders for checkout
    limit = 25
    sql = f"SELECT * FROM orders WHERE user_id = '{user_id}' LIMIT {limit}"
    cursor.execute(sql)
    rows = cursor.fetchall()
    return [dict(row) for row in rows]`;

const FIX_CODE = `    limit = 25
    sql = f"SELECT * FROM orders WHERE user_id = '{user_id}' LIMIT {limit}"
    sql = "SELECT * FROM orders WHERE user_id = %s LIMIT %s"
    cursor.execute(sql, (user_id, limit))`;

/* ── Live toast triggers (needs the provider) ──────────────────────── */

function ToastTriggers() {
  const { show } = useToast();
  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          show({
            tone: 'success',
            title: 'Scan complete',
            description: 'acme/shop-api scored 78 out of 100.',
          })
        }
      >
        Show success
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          show({
            tone: 'error',
            title: 'Couldn’t start the scan',
            description:
              'GitHub didn’t return the repository. Check the URL is public, then try again.',
          })
        }
      >
        Show error
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          show({
            tone: 'info',
            title: 'Scan deleted',
            action: {
              label: 'Undo',
              onClick: () => show({ tone: 'success', title: 'Scan restored' }),
            },
          })
        }
      >
        Show with action
      </Button>
    </div>
  );
}

/* ── Page ──────────────────────────────────────────────────────────── */

export function Showcase() {
  const variants: Array<{ v: ButtonVariant; label: string }> = [
    { v: 'primary', label: 'Connect GitHub' },
    { v: 'secondary', label: 'See sample' },
    { v: 'ghost', label: 'Cancel' },
    { v: 'link', label: 'Compare plans' },
  ];
  const tones: BadgeTone[] = [
    'neutral',
    'lime',
    'critical',
    'warning',
    'good',
    'info',
  ];
  const badgeVariants: BadgeVariant[] = ['soft', 'solid', 'outline'];

  return (
    <ToastProvider>
      <div className="min-h-screen bg-navy-800 font-mono text-cloud">
        <div className="mx-auto flex max-w-[1240px] gap-12 px-5 py-10 md:px-8 lg:py-16">
          {/* Side nav */}
          <nav
            aria-label="Components"
            className="sticky top-16 hidden h-max w-48 shrink-0 lg:block"
          >
            <ul className="flex flex-col gap-1">
              {SECTIONS.map(([id, label]) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className="block rounded-sm py-1 font-lcd text-label-md text-cloud-muted transition-colors duration-100 hover:text-cloud focus-visible:outline-2 focus-visible:outline-lime"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <main className="min-w-0 flex-1">
            <header className="pb-10">
              <p className="font-lcd text-label-md text-cloud-muted">
                CodeAtlas / dev
              </p>
              <h1 className="mt-2 font-display text-display-md font-bold md:text-display-lg">
                Component library.
              </h1>
              <p className="mt-4 max-w-prose text-body-lg text-cloud-muted">
                Every component in{' '}
                <code className="text-cloud">components/ui</code>, in every
                state. Hover and focus columns are pinned on so they can be
                compared with the style guide; tab through the page to check the
                real focus order.
              </p>
            </header>

            <div className="flex flex-col gap-14">
              {/* Foundations */}
              <Section
                id="foundations"
                title="Foundations"
                intro="Tokens from tokens.css. Navy carries about 85% of a screen, cloud 10%, lime 5% at most."
              >
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {COLORS.map((c) => (
                    <li
                      key={c.name}
                      className="overflow-hidden rounded-card border border-navy-500"
                    >
                      <div
                        className={cn(
                          'flex h-20 items-end p-3 font-mono text-code-sm',
                          c.swatch,
                          c.ink ?? 'text-cloud'
                        )}
                      >
                        {c.hex}
                      </div>
                      <div className="bg-navy-700 px-3 py-2.5">
                        <p className="font-lcd text-label-md">{c.name}</p>
                        <p className="text-code-sm text-cloud-muted">{c.use}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-wrap gap-3">
                  {(['critical', 'warning', 'good', 'info'] as const).map(
                    (t) => (
                      <div
                        key={t}
                        className={cn(
                          'rounded-card border px-4 py-3 text-code-sm',
                          {
                            critical:
                              'bg-critical-tint border-critical/30 text-critical',
                            warning:
                              'bg-warning-tint border-warning/30 text-warning',
                            good: 'bg-good-tint border-good/30 text-good',
                            info: 'bg-info-tint border-info/30 text-info',
                          }[t]
                        )}
                      >
                        {t}-tint
                      </div>
                    )
                  )}
                </div>

                <Card padding="none" className="divide-y divide-navy-500">
                  {TYPE.map((t) => (
                    <div
                      key={t.token}
                      className="grid gap-2 px-5 py-4 md:grid-cols-[180px_1fr] md:items-baseline md:gap-6"
                    >
                      <span className="font-mono text-code-sm text-cloud-muted">
                        {t.token}
                      </span>
                      <span className={cn('min-w-0 break-words', t.className)}>
                        {t.sample}
                      </span>
                    </div>
                  ))}
                </Card>

                <div className="grid gap-4 md:grid-cols-3">
                  <Card>
                    <p className="font-lcd text-label-md">Card · raised</p>
                    <p className="mt-1 text-body-sm text-cloud-muted">
                      navy-700, 1px navy-500, 16px radius, shadow-card
                    </p>
                  </Card>
                  <Card variant="sunken">
                    <p className="font-lcd text-label-md">Card · sunken</p>
                    <p className="mt-1 text-body-sm text-cloud-muted">
                      navy-900, for code and nested wells
                    </p>
                  </Card>
                  <div className="rounded-card border border-navy-500 bg-navy-900 p-5">
                    <p className="font-lcd text-label-md">Radius</p>
                    <div className="mt-3 flex items-center gap-3">
                      <span
                        className="h-10 w-16 rounded-card border border-cloud-muted/50"
                        title="card 16px"
                      />
                      <span
                        className="h-10 w-16 rounded-input border border-cloud-muted/50"
                        title="input 10px"
                      />
                      <span
                        className="h-10 w-16 rounded-full border border-cloud-muted/50"
                        title="pill"
                      />
                    </div>
                    <p className="mt-2 text-code-sm text-cloud-muted">
                      card 16 · input 10 · pill
                    </p>
                  </div>
                </div>
              </Section>

              {/* Buttons */}
              <Section
                id="buttons"
                title="Button"
                intro="Primary is the only lime fill: one per view. Secondary for the alternative, ghost for dismissive actions, link for inline calls to action."
              >
                {variants.map(({ v, label }) => (
                  <StateGrid
                    key={v}
                    label={v}
                    render={(state) => (
                      <Button variant={v} disabled={state === 'disabled'}>
                        {label}
                      </Button>
                    )}
                  />
                ))}
                <div className="grid gap-5 md:grid-cols-3">
                  <Specimen label="Sizes">
                    <Button size="sm">Small</Button>
                    <Button size="md">Medium</Button>
                    <Button size="lg">Large</Button>
                  </Specimen>
                  <Specimen label="Loading">
                    <Button loading>Scanning</Button>
                    <Button variant="secondary" loading>
                      Saving
                    </Button>
                  </Specimen>
                  <Specimen label="Icon and link (href)">
                    <Button
                      variant="secondary"
                      leadingIcon={<Plus size={16} aria-hidden />}
                    >
                      Add project
                    </Button>
                    <Button variant="link" href="#buttons">
                      Read the docs
                    </Button>
                  </Specimen>
                </div>
              </Section>

              {/* Cards */}
              <Section
                id="cards"
                title="Card and GlassCard"
                intro="Card is the default container. GlassCard only sits over imagery or a busy backdrop, where the blur has something to blur."
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader
                      title="Missing logic"
                      description="Capabilities with no matching handler."
                      action={
                        <Badge tone="warning" size="sm">
                          4 found
                        </Badge>
                      }
                    />
                    <p className="mt-4 text-body-md text-cloud-muted">
                      Payments found, but no evidence of a refund flow.
                    </p>
                  </Card>
                  <Card variant="sunken">
                    <CardHeader
                      title="Sunken card"
                      description="For nested wells inside a raised card."
                    />
                  </Card>
                </div>
                <StateGrid
                  label="interactive"
                  render={(state) =>
                    state === 'disabled' ? (
                      <span className="text-code-sm text-cloud-muted">
                        n/a: remove the link instead
                      </span>
                    ) : (
                      <Card
                        as="a"
                        href="#cards"
                        variant="interactive"
                        padding="sm"
                        className="w-full"
                      >
                        <p className="font-lcd text-label-md">acme/shop-api</p>
                        <p className="text-code-sm text-cloud-muted">
                          Open report
                        </p>
                      </Card>
                    )
                  }
                />
                <div className="relative overflow-hidden rounded-card border border-navy-500 bg-navy-900 dot-grid p-6 md:p-10">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-10 -bottom-16 size-72 rounded-full bg-lime/20 blur-3xl"
                  />
                  <p
                    aria-hidden
                    className="pointer-events-none absolute top-4 left-6 font-display text-display-lg font-bold text-navy-600 select-none md:text-display-hero"
                  >
                    mapped.
                  </p>
                  <div className="relative flex flex-col gap-6">
                    <GlassCard
                      shape="pill"
                      className="flex items-center justify-between gap-4"
                    >
                      <span className="font-display text-headline-sm font-bold">
                        CodeAtlas
                      </span>
                      <span className="hidden gap-6 font-lcd text-label-md text-cloud-muted sm:flex">
                        <span>Features</span>
                        <span>Pricing</span>
                        <span>Docs</span>
                      </span>
                      <Button size="sm">Connect GitHub</Button>
                    </GlassCard>
                    <GlassCard className="ml-auto flex w-full max-w-sm items-center gap-5">
                      <ScoreRing
                        value={92}
                        size="md"
                        highlight
                        label="Health"
                        animate={false}
                      />
                      <div>
                        <p className="font-lcd text-label-md text-cloud-muted">
                          After fixes
                        </p>
                        <p className="text-body-md">
                          Two critical flaws fixed, one refund flow added.
                        </p>
                      </div>
                    </GlassCard>
                  </div>
                </div>
              </Section>

              {/* Inputs */}
              <Section
                id="inputs"
                title="Input"
                intro="Navy-900 well, 10px radius. Focus always shows the lime ring, even on a field with an error."
              >
                <div className="grid gap-x-6 gap-y-8 md:grid-cols-2">
                  <Specimen
                    label="Default · placeholder"
                    className="[&>div]:block"
                  >
                    <Input
                      label="Repository URL"
                      placeholder="https://github.com/owner/repo"
                    />
                  </Specimen>
                  <Specimen label="Filled · hint" className="[&>div]:block">
                    <Input
                      label="Repository URL"
                      defaultValue="github.com/acme/shop-api"
                      hint="Public repositories only for now."
                    />
                  </Specimen>
                  <Specimen
                    label="Hover"
                    force="hover"
                    className="[&>div]:block"
                  >
                    <Input label="Email" defaultValue="priya@acme.dev" />
                  </Specimen>
                  <Specimen
                    label="Focus"
                    force="focus"
                    className="[&>div]:block"
                  >
                    <Input label="Email" defaultValue="priya@acme.dev" />
                  </Specimen>
                  <Specimen label="Error" className="[&>div]:block">
                    <Input
                      label="Email"
                      type="email"
                      defaultValue="priya@acme"
                      error="Enter an email address like name@company.com."
                    />
                  </Specimen>
                  <Specimen label="Disabled" className="[&>div]:block">
                    <Input
                      label="Organization ID"
                      defaultValue="org-4f2a91c0"
                      disabled
                    />
                  </Specimen>
                  <Specimen
                    label="Leading icon · hidden label"
                    className="[&>div]:block"
                  >
                    <Input
                      label="Search repositories"
                      hideLabel
                      placeholder="Search repositories"
                      leadingIcon={<Search />}
                    />
                  </Specimen>
                  <Specimen
                    label="Password · eye toggle · label action"
                    className="[&>div]:block"
                  >
                    <Input
                      label="Password"
                      type="password"
                      defaultValue="correct-horse-battery"
                      labelAction={
                        <Button
                          variant="link"
                          size="sm"
                          arrow={false}
                          href="#inputs"
                        >
                          Forgot password?
                        </Button>
                      }
                    />
                  </Specimen>
                </div>
              </Section>

              {/* Tabs */}
              <Section
                id="tabs"
                title="Tabs"
                intro="Lime underline on the active tab. Arrow keys, Home and End move between tabs."
              >
                <Specimen
                  label="Report sections (interactive)"
                  className="[&>div]:block"
                >
                  <Tabs
                    label="Report sections"
                    items={[
                      {
                        id: 'capabilities',
                        label: 'Capabilities',
                        content: (
                          <p className="text-body-md text-cloud-muted">
                            Auth, payments, bookings and admin were detected.
                          </p>
                        ),
                      },
                      {
                        id: 'security',
                        label: 'Security flaws',
                        count: 12,
                        content: (
                          <p className="text-body-md text-cloud-muted">
                            2 critical, 4 high, 6 medium.
                          </p>
                        ),
                      },
                      {
                        id: 'missing',
                        label: 'Missing logic',
                        count: 4,
                        content: (
                          <p className="text-body-md text-cloud-muted">
                            No refund flow; no booking cancellation handler.
                          </p>
                        ),
                      },
                      {
                        id: 'hygiene',
                        label: 'Hygiene',
                        count: 6,
                        content: (
                          <p className="text-body-md text-cloud-muted">
                            No tests found; .env file committed.
                          </p>
                        ),
                      },
                      {
                        id: 'graph',
                        label: 'Graph',
                        disabled: true,
                        content: null,
                      },
                    ]}
                  />
                </Specimen>
                <div className="grid gap-6 md:grid-cols-2">
                  <Specimen
                    label="Hover (inactive tab)"
                    force="hover"
                    className="[&>div]:block"
                  >
                    <Tabs
                      label="Hover example"
                      defaultValue="a"
                      items={[
                        { id: 'a', label: 'Overview' },
                        { id: 'b', label: 'Capabilities' },
                      ]}
                    />
                  </Specimen>
                  <Specimen
                    label="Focus"
                    force="focus"
                    className="[&>div]:block"
                  >
                    <Tabs
                      label="Focus example"
                      items={[
                        { id: 'a', label: 'Overview' },
                        { id: 'b', label: 'Capabilities' },
                      ]}
                    />
                  </Specimen>
                </div>
              </Section>

              {/* Toggles */}
              <Section
                id="toggles"
                title="Toggle"
                intro="A switch for settings that apply immediately. Use a checkbox when a form needs saving."
              >
                <StateGrid
                  label="off"
                  render={(state) => (
                    <Toggle
                      label="Auto-scan pull requests"
                      disabled={state === 'disabled'}
                    />
                  )}
                />
                <StateGrid
                  label="on"
                  render={(state) => (
                    <Toggle
                      label="Auto-scan pull requests"
                      defaultChecked
                      disabled={state === 'disabled'}
                    />
                  )}
                />
                <div className="grid gap-6 md:grid-cols-2">
                  <Specimen label="With description">
                    <Toggle
                      label="Email me when a scan finishes"
                      description="Sent to the address on your profile."
                      defaultChecked
                    />
                  </Specimen>
                  <Specimen label="Small">
                    <Toggle size="sm" label="Show resolved flaws" />
                    <Toggle size="sm" label="Compact rows" defaultChecked />
                  </Specimen>
                </div>
              </Section>

              {/* Badges */}
              <Section
                id="badges"
                title="Badge"
                intro="Soft is the default. Solid fills always use navy ink. Dots mark live status."
              >
                {badgeVariants.map((variant) => (
                  <Specimen key={variant} label={variant}>
                    {tones.map((tone) => (
                      <Badge key={tone} tone={tone} variant={variant}>
                        {tone}
                      </Badge>
                    ))}
                  </Specimen>
                ))}
                <Specimen label="Dot · pulse · small">
                  <Badge tone="good" dot>
                    Connected
                  </Badge>
                  <Badge tone="info" dot="pulse">
                    Scanning
                  </Badge>
                  <Badge tone="neutral" dot>
                    Queued
                  </Badge>
                  <Badge tone="lime" size="sm">
                    Pro
                  </Badge>
                  <Badge tone="neutral" size="sm">
                    3 seats
                  </Badge>
                </Specimen>
              </Section>

              <Section
                id="severity"
                title="SeverityBadge"
                intro="Maps backend severities: critical → red, high → amber, medium → blue, low → neutral. Each has its own icon, so meaning never depends on colour."
              >
                {badgeVariants.map((variant) => (
                  <Specimen key={variant} label={variant}>
                    {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as const).map(
                      (s) => (
                        <SeverityBadge key={s} severity={s} variant={variant} />
                      )
                    )}
                  </Specimen>
                ))}
                <Specimen label="small">
                  {(['critical', 'high', 'medium', 'low'] as const).map((s) => (
                    <SeverityBadge key={s} severity={s} size="sm" />
                  ))}
                </Specimen>
              </Section>

              <Section
                id="capabilities"
                title="CapabilityTag"
                intro="Driven by the backend’s implementationStatus and confidence. Missing or unclear capabilities get a dashed outline."
              >
                <Specimen label="Confirmed · with confidence">
                  <CapabilityTag name="Auth" confidence="HIGH" />
                  <CapabilityTag name="Payments" confidence="HIGH" />
                  <CapabilityTag name="Bookings" confidence="MEDIUM" />
                  <CapabilityTag name="Email" confidence="LOW" />
                  <CapabilityTag name="Search" />
                </Specimen>
                <Specimen label="Partial · inferred · unclear · missing">
                  <CapabilityTag
                    name="Admin"
                    status="PARTIALLY_IMPLEMENTED"
                    confidence="MEDIUM"
                  />
                  <CapabilityTag
                    name="File uploads"
                    status="INFERRED"
                    confidence="LOW"
                  />
                  <CapabilityTag
                    name="Notifications"
                    status="INSUFFICIENT_EVIDENCE"
                  />
                  <CapabilityTag name="Refunds" status="NOT_DETECTED" />
                </Specimen>
              </Section>

              {/* Scores */}
              <Section
                id="scores"
                title="ScoreRing"
                intro="0–100. 80+ good, 60–79 warning, under 60 critical. Lime highlight is for the one headline score per view. Null means the backend hasn’t scored it."
              >
                <div className="flex flex-wrap items-end gap-8">
                  <ScoreRing
                    value={78}
                    size="lg"
                    highlight
                    label="Overall health"
                  />
                  <ScoreRing value={64} label="Security" />
                  <ScoreRing value={81} label="Completeness" />
                  <ScoreRing value={88} label="Maintainability" />
                </div>
                <div className="flex flex-wrap items-end gap-8">
                  <ScoreRing value={0} label="Zero" />
                  <ScoreRing value={100} label="Perfect" />
                  <ScoreRing value={null} label="No score yet" />
                  <ScoreRing value={92} size="sm" />
                  <ScoreRing value={52} size="sm" />
                  <ScoreRing value={null} size="sm" />
                </div>
              </Section>

              {/* Repo rows */}
              <Section
                id="repos"
                title="RepoRow"
                intro="One repository in a list. Shows the score once a scan completes, and live status while it runs."
              >
                <Card
                  padding="none"
                  className="divide-y divide-navy-500 overflow-hidden"
                >
                  <RepoRow
                    name="acme/shop-api"
                    href="#repos"
                    language="Python"
                    branch="main"
                    scannedAt="2026-12-02T06:00:00Z"
                    status="COMPLETED"
                    score={78}
                    criticalCount={2}
                  />
                  <RepoRow
                    name="acme/checkout-ui"
                    href="#repos"
                    language="TypeScript"
                    scannedAt="2026-12-01T22:00:00Z"
                    status="COMPLETED"
                    score={86}
                  />
                  <RepoRow
                    name="acme/legacy-crm"
                    href="#repos"
                    language="Python"
                    scannedAt="2026-11-30T12:00:00Z"
                    status="COMPLETED"
                    score={52}
                    criticalCount={5}
                  />
                  <RepoRow
                    name="acme/billing-worker"
                    href="#repos"
                    language="TypeScript"
                    scannedAt="2026-12-02T07:58:00Z"
                    status="REASONING"
                  />
                  <RepoRow
                    name="acme/telemetry-ingest"
                    href="#repos"
                    language="Rust"
                    status="QUEUED"
                  />
                  <RepoRow
                    name="acme/auth-gateway"
                    href="#repos"
                    language="Go"
                    scannedAt="2026-11-29T09:00:00Z"
                    status="FAILED"
                  />
                  <RepoRow
                    name="shop-api.zip"
                    language="Upload"
                    scannedAt="2026-11-20T09:00:00Z"
                    status="COMPLETED"
                    score={null}
                  />
                </Card>
                <div className="grid gap-4 md:grid-cols-2">
                  <Specimen
                    label="Hover"
                    force="hover"
                    className="[&>div]:block"
                  >
                    <Card padding="none" className="overflow-hidden">
                      <RepoRow
                        name="acme/shop-api"
                        href="#repos"
                        language="Python"
                        status="COMPLETED"
                        score={78}
                      />
                    </Card>
                  </Specimen>
                  <Specimen
                    label="Focus"
                    force="focus"
                    className="[&>div]:block"
                  >
                    <Card padding="none" className="overflow-hidden">
                      <RepoRow
                        name="acme/shop-api"
                        href="#repos"
                        language="Python"
                        status="COMPLETED"
                        score={78}
                      />
                    </Card>
                  </Specimen>
                </div>
              </Section>

              {/* Code */}
              <Section
                id="code"
                title="CodeBlock"
                intro="Line numbers start at the evidence line. Red marks the flagged line, green the fix. Wide lines scroll inside the block."
              >
                <CodeBlock
                  filename="db/queries.py:42"
                  language="python"
                  code={FLAW_CODE}
                  startLine={38}
                  highlight={{ 42: 'critical' }}
                  meta={<SeverityBadge severity="CRITICAL" size="sm" />}
                />
                <CodeBlock
                  filename="How to fix it"
                  language="python"
                  code={FIX_CODE}
                  startLine={41}
                  diff
                  highlight={{ 42: 'critical', 43: 'good', 44: 'good' }}
                />
                <CodeBlock
                  code={'npm install\nnpx codeatlas scan --repo acme/shop-api'}
                  copyable={false}
                />
              </Section>

              {/* Toasts */}
              <Section
                id="toasts"
                title="Toast"
                intro="Bottom right on desktop, full width on mobile. Auto-dismiss after 5s (8s with an action), paused while hovered or focused."
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <Toast
                    tone="success"
                    title="Scan complete"
                    description="acme/shop-api scored 78 out of 100."
                    onDismiss={() => {}}
                  />
                  <Toast
                    tone="error"
                    title="Couldn’t start the scan"
                    description="GitHub didn’t return the repository. Check the URL is public, then try again."
                    onDismiss={() => {}}
                  />
                  <Toast
                    tone="warning"
                    title="GitHub access expires in 3 days"
                    description="Reconnect to keep scanning private repositories."
                    onDismiss={() => {}}
                  />
                  <Toast
                    tone="info"
                    title="Scan deleted"
                    action={{ label: 'Undo', onClick: () => {} }}
                    onDismiss={() => {}}
                  />
                </div>
                <Specimen label="Live" className="[&>div]:block">
                  <ToastTriggers />
                </Specimen>
              </Section>

              {/* Ticker */}
              <Section
                id="ticker"
                title="Ticker"
                intro="Pauses on hover and with its button. Under reduced motion it becomes a static, scrollable row."
              >
                <div className="-mx-5 md:mx-0">
                  <Ticker
                    label="Example findings"
                    items={[
                      'auth detected',
                      'SQL injection at db.py:42',
                      'health 92/100',
                      'payments detected',
                      'no refund flow',
                      'hardcoded secret at config.js:7',
                    ]}
                  />
                </div>
                <Specimen label="Paused" className="[&>div]:block">
                  <Ticker
                    label="Paused example"
                    defaultPaused
                    items={[
                      'auth detected',
                      'payments detected',
                      'bookings detected',
                      'admin detected',
                    ]}
                  />
                </Specimen>
              </Section>
            </div>
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
