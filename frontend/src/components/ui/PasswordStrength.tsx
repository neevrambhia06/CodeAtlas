import { cn } from '@/lib/cn';

export const MIN_PASSWORD_LENGTH = 8;

/**
 * The four rules the backend enforces on new passwords
 * (backend/auth: 8+ characters, upper and lower case, a digit, a symbol).
 * Each one met fills one step of the meter.
 */
const rules = [
  {
    test: (p: string) => p.length >= MIN_PASSWORD_LENGTH,
    missing: `Use at least ${MIN_PASSWORD_LENGTH} characters`,
  },
  {
    test: (p: string) => /[a-z]/.test(p) && /[A-Z]/.test(p),
    missing: 'Add upper and lower case letters',
  },
  { test: (p: string) => /\d/.test(p), missing: 'Add a number' },
  {
    test: (p: string) => /[^A-Za-z0-9]/.test(p),
    missing: 'Add a symbol, like ! or #',
  },
];

export function passwordScore(password: string): number {
  return rules.filter((rule) => rule.test(password)).length;
}

/** The first rule a new password still breaks, or null when it meets all four. */
export function passwordProblem(password: string): string | null {
  return rules.find((rule) => !rule.test(password))?.missing ?? null;
}

const tones = [
  'bg-navy-500',
  'bg-critical',
  'bg-warning',
  'bg-info',
  'bg-good',
];

/**
 * Four-step meter under a new-password field. The text says what to add
 * next, so the level never rests on colour alone.
 */
export function PasswordStrength({ password }: { password: string }) {
  const score = passwordScore(password);
  const problem = passwordProblem(password);

  return (
    <div className="flex flex-col gap-2">
      <div aria-hidden className="grid grid-cols-4 gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn(
              'h-1 rounded-full transition-colors duration-150 ease-out',
              step <= score ? tones[score] : 'bg-navy-500'
            )}
          />
        ))}
      </div>
      <p
        aria-live="polite"
        className={cn(
          'font-mono text-body-sm',
          problem ? 'text-cloud-muted' : 'text-good'
        )}
      >
        {!password
          ? `${MIN_PASSWORD_LENGTH}+ characters, upper and lower case, a number and a symbol.`
          : problem
            ? `${problem}.`
            : 'Strong password.'}
      </p>
    </div>
  );
}
