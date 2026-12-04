'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

/**
 * Where the blog's email sign-up will go. Nothing is sent or stored yet,
 * and it says so when you try it.
 */
export function SignupPlaceholder() {
  const [tried, setTried] = useState(false);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
  };
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex w-full max-w-lg flex-col gap-3"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          className="flex-1"
        />
        <Button type="submit" variant="secondary">
          Notify me
        </Button>
      </div>
      <p role="status" className="font-mono text-body-sm text-cloud-muted">
        {tried
          ? 'Sign-up isn’t open yet, so your email wasn’t sent or saved. Check back here for the first post.'
          : 'Sign-up opens with the first post.'}
      </p>
    </form>
  );
}
