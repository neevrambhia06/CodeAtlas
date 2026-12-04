'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error, {
      tags: { error_category: 'frontend_error' },
    });
  }, [error]);

  return (
    <main
      id="main"
      className="container-page flex min-h-[50vh] flex-col justify-center py-16"
    >
      <h1 className="sr-only">Something went wrong</h1>
      <ErrorBanner
        title="This page hit an error"
        message="It’s been reported. Try again, or reload the page if it keeps happening."
        onRetry={reset}
      />
    </main>
  );
}
