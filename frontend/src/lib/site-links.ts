/**
 * Every navigation link in the three shells, in one place.
 *
 * `planned` marks a link whose page doesn't exist yet (none today); it
 * turns off prefetching so the link can't prefetch a 404.
 */
import { API_BASE_URL } from '@/lib/api';

export type NavLink = { label: string; href: string; planned?: boolean };

/** Starts the existing GitHub OAuth sign-in (backend /auth/github/login). */
export const githubSignInHref = `${API_BASE_URL}/auth/github/login`;

// ── Marketing ───────────────────────────────────────────────────────────

export const marketingNav: NavLink[] = [
  { label: 'Features', href: '/features' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Docs', href: '/docs' },
];

export type FooterTile = NavLink & {
  /** Self-hosted photo in /public/images. Omit to show the placeholder. */
  image?: string;
};

export const footerTiles: FooterTile[] = [
  { label: 'Product', href: '/features' },
  { label: 'Docs', href: '/docs' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Changelog', href: '/changelog' },
  { label: 'Contact', href: '/contact' },
];

export const footerColumns: { title: string; links: NavLink[] }[] = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '/features' },
      { label: 'Pricing', href: '/pricing' },
      { label: 'Changelog', href: '/changelog' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Docs', href: '/docs' },
      { label: 'Blog', href: '/blog' },
      { label: 'Guides', href: '/guides' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about' },
      { label: 'Careers', href: '/careers' },
      { label: 'Contact', href: '/contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy', href: '/privacy' },
      { label: 'Terms', href: '/terms' },
    ],
  },
];

/** Only accounts that exist. X and LinkedIn from Stitch return when there are real handles. */
export const socialLinks = [
  {
    label: 'CodeAtlas on GitHub',
    href: 'https://github.com/neevrambhia06/CodeAtlas',
    icon: 'github',
  },
] as const;

// ── App ─────────────────────────────────────────────────────────────────

export type AppSection = {
  label: string;
  href: string;
  /** Path prefixes that belong to this section (for the active state). */
  match: string[];
  /**
   * Interim: pages that used to sit in the old sidebar and have no other
   * way in until they merge into the Report (plan §3.4). Removed then.
   */
  pages: NavLink[];
};

const reportPaths = [
  '/dashboard/reports',
  '/dashboard/project',
  '/dashboard/capabilities',
  '/dashboard/journeys',
  '/dashboard/gaps',
  '/dashboard/graph',
];

export const appSections: AppSection[] = [
  {
    label: 'Projects',
    href: '/dashboard',
    match: ['/dashboard', '/scans'],
    pages: [
      { label: 'Overview', href: '/dashboard' },
      { label: 'Add project', href: '/dashboard/new' },
      { label: 'Scan history', href: '/dashboard/history' },
    ],
  },
  {
    label: 'Reports',
    href: '/dashboard/reports',
    match: reportPaths,
    pages: [
      { label: 'Export', href: '/dashboard/reports' },
      { label: 'Capabilities', href: '/dashboard/capabilities' },
      { label: 'Journeys', href: '/dashboard/journeys' },
      { label: 'Logic gaps', href: '/dashboard/gaps' },
      { label: 'Graph', href: '/dashboard/graph' },
    ],
  },
  {
    label: 'Settings',
    href: '/settings',
    match: ['/settings', '/profile'],
    // One page with in-page sections; no sub-nav.
    pages: [],
  },
];

const under = (pathname: string, prefix: string) =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

/** The section a path belongs to. Report paths win over the broader /dashboard. */
export function activeSection(pathname: string): AppSection | undefined {
  return (
    appSections.find(
      (s) => s.label !== 'Projects' && s.match.some((m) => under(pathname, m))
    ) ?? appSections.find((s) => s.match.some((m) => under(pathname, m)))
  );
}

/** Exact page match within a section (deep pages like /dashboard/upload/progress/x count). */
export function isActivePage(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard';
  return under(pathname, href);
}

/**
 * Where security reports go. null until there's a real address: the
 * contact page then points to the form's "Security report" topic.
 */
export const securityEmail: string | null = null;
