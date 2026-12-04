'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { cn, focusRing } from '@/lib/cn';
import { parseGitHubRepoUrl } from '@/lib/github';
import { ScanStartError, scanHref, startScan } from '@/lib/scans';

const INVALID =
  'Enter a GitHub repository link, like github.com/vercel/next.js.';

export function PasteRepoUrl() {
  const router = useRouter();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const repo = parseGitHubRepoUrl(value);
    if (!repo) {
      setError(
        value.trim() ? INVALID : 'Paste the link to a public GitHub repository.'
      );
      return;
    }
    setError('');
    setLoading(true);
    try {
      const jobId = await startScan({ url: repo.url, name: repo.fullName });
      router.push(scanHref(jobId));
    } catch (err) {
      setError(
        err instanceof ScanStartError
          ? err.message
          : 'Couldn’t start the scan. Try again in a moment.'
      );
      setLoading(false);
    }
  };

  return (
    <Card padding="md">
      <CardHeader level={2} title="Or paste a public repo URL" />
      <form noValidate onSubmit={onSubmit} className="mt-5 flex flex-col gap-4">
        <Input
          label="GitHub repository URL"
          hideLabel
          type="url"
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://github.com/vercel/next.js"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError('');
          }}
          onBlur={() => {
            if (value.trim() && !parseGitHubRepoUrl(value)) setError(INVALID);
          }}
          error={error || undefined}
          hint={
            loading
              ? 'Fetching the repository. Big repos can take up to a minute.'
              : undefined
          }
        />
        <Button type="submit" size="lg" fullWidth loading={loading}>
          Review
        </Button>
      </form>
      <p className="mt-4 font-mono text-body-sm text-cloud-muted">
        Not on GitHub?{' '}
        <Link
          href="/dashboard/upload"
          className={cn(
            'rounded-sm text-cloud underline underline-offset-4 ui-hover:text-lime',
            focusRing
          )}
        >
          Upload a ZIP
        </Link>
      </p>
    </Card>
  );
}
