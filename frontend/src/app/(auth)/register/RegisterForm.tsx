'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Input } from '@/components/ui/Input';
import {
  PasswordStrength,
  passwordProblem,
} from '@/components/ui/PasswordStrength';
import { AuthError, logIn, signUp, VERIFY_SENT_AT_KEY } from '@/lib/auth';
import { cn, focusRing } from '@/lib/cn';
import { flags } from '@/lib/flags';
import { plans } from '@/lib/plans';
import {
  AuthDivider,
  AuthHeader,
  OAuthButtons,
} from '../_components/AuthParts';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldErrors = {
  name?: string;
  email?: string;
  password?: string;
  terms?: string;
};

const textLink = cn(
  'rounded-sm text-cloud underline underline-offset-4 ui-hover:text-lime',
  focusRing
);

export function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const chosenPlan = plans.find((p) => p.id === params.get('plan'));

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!name.trim()) errors.name = 'Enter your name.';
    if (!email.trim()) errors.email = 'Enter your email address.';
    else if (!EMAIL_PATTERN.test(email.trim()))
      errors.email = 'Enter an email address like name@example.com.';
    // The meter under the field already says what's missing; don't repeat it.
    if (passwordProblem(password))
      errors.password = 'Choose a password that meets all four rules below.';
    if (!agreed)
      errors.terms =
        'Agree to the Terms and Privacy Policy to create an account.';
    return errors;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    setFormError('');
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    const cleanEmail = email.trim();
    try {
      await signUp({ name: name.trim(), email: cleanEmail, password });
    } catch (err) {
      if (err instanceof AuthError && err.field)
        setFieldErrors({ [err.field]: err.message });
      else
        setFormError(
          err instanceof AuthError
            ? err.message
            : 'Sign up failed. Try again in a moment.'
        );
      setLoading(false);
      return;
    }

    // The account exists. Sign straight in, as the plan specifies.
    try {
      await logIn(cleanEmail, password);
    } catch {
      router.push('/login');
      return;
    }
    if (flags.emailVerification) {
      sessionStorage.setItem(VERIFY_SENT_AT_KEY, String(Date.now()));
      router.push(
        `/register/check-email?email=${encodeURIComponent(cleanEmail)}`
      );
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <AuthHeader title="Create your account">
        Start scanning public and private repositories.
      </AuthHeader>

      {chosenPlan && (
        <p
          role="status"
          className="rounded-input border border-navy-500 bg-navy-700 px-4 py-3 font-mono text-body-sm text-cloud-muted"
        >
          You picked <span className="text-cloud">{chosenPlan.name}</span>. Paid
          plans aren’t live yet, so your account starts free and nothing is
          charged.
        </p>
      )}

      <OAuthButtons recommendGitHub />
      <AuthDivider>or sign up with email</AuthDivider>

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {formError && <ErrorBanner title={null} message={formError} />}

        <Input
          label="Full name"
          name="name"
          autoComplete="name"
          placeholder="Alex Rivera"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fieldErrors.name}
        />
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
          name="new-password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fieldErrors.password}
          hint={<PasswordStrength password={password} />}
        />

        <Checkbox
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          error={fieldErrors.terms}
        >
          I agree to the{' '}
          <Link href="/terms" className={textLink}>
            Terms
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className={textLink}>
            Privacy Policy
          </Link>
          .
        </Checkbox>

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={loading}
          className="mt-1"
        >
          Create account
        </Button>
      </form>

      <p className="text-center font-mono text-body-sm text-cloud-muted">
        Already have an account?{' '}
        <Link href="/login" className={textLink}>
          Log in
        </Link>
      </p>
    </div>
  );
}
