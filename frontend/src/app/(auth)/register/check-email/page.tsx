import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { flags } from '@/lib/flags';
import { CheckEmail } from './CheckEmail';

export const metadata: Metadata = {
  title: 'Check your email',
  robots: { index: false },
};

// Off until the backend sends verification emails
// (docs/backend-designs.md §4). Until then sign-up goes straight to the app.
export default function CheckEmailPage() {
  if (!flags.emailVerification) notFound();
  return (
    <Suspense>
      <CheckEmail />
    </Suspense>
  );
}
