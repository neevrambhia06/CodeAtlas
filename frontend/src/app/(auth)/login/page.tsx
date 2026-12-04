import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = {
  title: 'Log in',
  robots: { index: false },
};

export default function LoginPage() {
  // LoginForm reads ?expired=true, so it renders client-side under Suspense.
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
