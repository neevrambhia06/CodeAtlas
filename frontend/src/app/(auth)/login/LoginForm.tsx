'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Input } from '@/components/ui/Input';
import { AuthError, logIn } from '@/lib/auth';
import { cn, focusRing } from '@/lib/cn';
import { flags } from '@/lib/flags';
import {
  AuthDivider,
  AuthHeader,
  OAuthButtons,
} from '../_components/AuthParts';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldErrors = { email?: string; password?: string };

const textLink = cn(
  'rounded-sm text-cloud underline underline-offset-4 ui-hover:text-lime',
  focusRing
);

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const sessionExpired = params.get('expired') === 'true';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!email.trim()) errors.email = 'Enter your email address.';
    else if (!EMAIL_PATTERN.test(email.trim()))
      errors.email = 'Enter an email address like name@example.com.';
    if (!password) errors.password = 'Enter your password.';
    return errors;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    setFormError('');
    if (errors.email || errors.password) return;

    setLoading(true);
    try {
      await logIn(email.trim(), password);
      router.push('/dashboard');
    } catch (err) {
      setFormError(
        err instanceof AuthError
          ? err.message
          : 'Log in failed. Try again in a moment.'
      );
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader title="Welcome back">
        Log in to see your repositories and reports.
      </AuthHeader>

      {sessionExpired && !formError && (
        <p
          role="status"
          className="rounded-input border border-info/40 bg-info-tint px-4 py-3 font-mono text-body-sm text-info"
        >
          Your session expired. Log in again to pick up where you left off.
        </p>
      )}

      <OAuthButtons />
      <AuthDivider>or</AuthDivider>

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {formError && <ErrorBanner title={null} message={formError} />}

        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
        />
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          labelAction={
            flags.passwordReset ? (
              <Link
                href="/forgot-password"
                className={cn(
                  'inline-flex min-h-11 items-center font-mono text-body-sm lg:min-h-0',
                  textLink
                )}
              >
                Forgot password?
              </Link>
            ) : undefined
          }
        />

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={loading}
          className="mt-1"
        >
          Log in
        </Button>
      </form>

      <p className="text-center font-mono text-body-sm text-cloud-muted">
        New here?{' '}
        <Link href="/register" className={textLink}>
          Create an account
        </Link>
      </p>
    </div>
  );
}
