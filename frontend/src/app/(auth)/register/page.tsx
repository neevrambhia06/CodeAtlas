import type { Metadata } from 'next';
import { Suspense } from 'react';
import { RegisterForm } from './RegisterForm';

export const metadata: Metadata = {
  title: 'Create your account',
};

export default function RegisterPage() {
  // RegisterForm reads ?plan=plus|pro|max, so it renders client-side under Suspense.
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
