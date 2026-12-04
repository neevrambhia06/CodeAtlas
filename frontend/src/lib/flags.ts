/**
 * Feature flags for screens whose backend doesn't exist yet
 * (docs/ui-redesign-plan.md, "Flags"). All default to off.
 * NEXT_PUBLIC_* values are inlined at build time, so each is read by name.
 */
const on = (value: string | undefined) => value === 'true' || value === '1';

export const flags = {
  /** Organizations, multi-org switcher, create-org onboarding. */
  orgs: on(process.env.NEXT_PUBLIC_FEATURE_ORGS),
  /** 0–100 health scores in ScoreRing. */
  scores: on(process.env.NEXT_PUBLIC_FEATURE_SCORES),
  /** Plans, billing settings, paid plan badge. */
  billing: on(process.env.NEXT_PUBLIC_FEATURE_BILLING),
  /** List the user's GitHub repos in the picker (backend: docs/backend-designs.md §2). */
  githubRepos: on(process.env.NEXT_PUBLIC_FEATURE_GITHUB_REPOS),
  /** "Mark as fixed", "Not a real issue" and thumbs in the flaw drawer (backend: docs/backend-designs.md §6). */
  findingFeedback: on(process.env.NEXT_PUBLIC_FEATURE_FINDING_FEEDBACK),
  /** "Forgot password?" link and reset screens (backend: docs/backend-designs.md §3). */
  passwordReset: on(process.env.NEXT_PUBLIC_FEATURE_PASSWORD_RESET),
  /** "Check your email" after sign-up, with resend (backend: docs/backend-designs.md §4). */
  emailVerification: on(process.env.NEXT_PUBLIC_FEATURE_EMAIL_VERIFICATION),
} as const;
