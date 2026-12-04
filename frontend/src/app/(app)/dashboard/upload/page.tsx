'use client';

import { Suspense, useState, type DragEvent, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, FolderArchive, GitBranch } from 'lucide-react';
import { BackButton } from '@/components/BackButton';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Input } from '@/components/ui/Input';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ApiError, fetchApi } from '@/lib/api';
import { cn } from '@/lib/cn';
import { scanHref } from '@/lib/scans';

type Source = 'zip' | 'git';

const MB = 1024 * 1024;
/** repositories/routes.py rejects compressed archives over 500 MB. */
const MAX_ZIP_MB = 500;

function uploadError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 413)
      return `That ZIP is over ${MAX_ZIP_MB} MB. Remove build output and dependencies (node_modules, dist), then try again.`;
    if (err.status === 429)
      return 'You’ve started several scans in the last minute. Wait a moment, then try again.';
    if (err.status === 403)
      return 'Your role can view reports but can’t start scans. Ask an owner to run it.';
    if (/clone/i.test(err.detail ?? ''))
      return 'Couldn’t fetch that repository. Check that it exists and is public, or upload a ZIP.';
    if (err.detail) return err.detail;
  }
  return 'The upload didn’t go through. Check your connection and try again.';
}

function UploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initial = searchParams.get('tab');
  const [source, setSource] = useState<Source>(
    initial === 'git' ? 'git' : 'zip'
  );
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [projectName, setProjectName] = useState('');
  const [error, setError] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const pickFile = (f: File | null | undefined) => {
    setFieldError('');
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.zip')) {
      setFieldError('Choose a .zip file.');
      return;
    }
    if (f.size > MAX_ZIP_MB * MB) {
      setFieldError(
        `That ZIP is over ${MAX_ZIP_MB} MB. Remove build output and dependencies, then zip it again.`
      );
      return;
    }
    setFile(f);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files[0]);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (source === 'zip' && !file)
      return setFieldError('Choose a ZIP of your repository first.');
    if (source === 'git' && !url.trim())
      return setFieldError(
        'Paste the repository’s URL, like https://github.com/org/repo.'
      );

    setLoading(true);
    const form = new FormData();
    form.append('analysis_type', 'full');
    if (projectName.trim()) form.append('project_name', projectName.trim());
    if (source === 'zip' && file) form.append('file', file);
    else form.append('repository_url', url.trim());

    try {
      const res = await fetchApi('/repositories/upload', {
        method: 'POST',
        body: form,
        timeoutMs: 300_000,
      });
      const data = await res.json();
      router.push(scanHref(data.job_id));
    } catch (err) {
      setError(uploadError(err));
      setLoading(false);
    }
  };

  return (
    <div className="container-page flex max-w-3xl flex-col gap-8 pt-8 pb-20 sm:pt-10">
      <BackButton label="Back to projects" href="/dashboard" />

      <header>
        <h1 className="font-display text-display-md font-bold text-cloud">
          Upload a repository
        </h1>
        <p className="mt-2 max-w-prose font-mono text-body-md text-cloud-muted">
          For code that isn’t on GitHub: upload a ZIP of the repository, or
          paste a Git URL. The code is deleted when the scan finishes.
        </p>
      </header>

      <Card padding="lg" className="flex flex-col gap-6">
        <SegmentedControl<Source>
          label="Source"
          value={source}
          onChange={(s) => {
            setSource(s);
            setFieldError('');
          }}
          options={[
            { value: 'zip', label: 'ZIP file' },
            { value: 'git', label: 'Git URL' },
          ]}
        />

        {error && <ErrorBanner title="The scan didn’t start" message={error} />}

        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
          {source === 'zip' ? (
            <div className="flex flex-col gap-2">
              {/* The input stays focusable (sr-only, not display:none) so keyboard users can open the file picker. */}
              <input
                id="zip-file"
                type="file"
                accept=".zip,application/zip"
                className="peer sr-only"
                disabled={loading}
                aria-describedby={
                  fieldError ? 'zip-file-error' : 'zip-file-hint'
                }
                aria-invalid={fieldError ? true : undefined}
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
              <label
                htmlFor="zip-file"
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={cn(
                  'flex cursor-pointer flex-col items-center gap-3 rounded-card border border-dashed px-6 py-10 text-center',
                  'transition-colors duration-100 ease-out ui-hover:bg-navy-600',
                  'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-lime',
                  dragging
                    ? 'border-lime bg-navy-600'
                    : file
                      ? 'border-good/60 bg-good-tint'
                      : 'border-navy-500 bg-navy-900',
                  fieldError && 'border-critical'
                )}
              >
                <span className="flex size-12 items-center justify-center rounded-full border border-navy-500 bg-navy-700">
                  {file ? (
                    <CheckCircle2 size={22} aria-hidden className="text-good" />
                  ) : (
                    <FolderArchive
                      size={22}
                      aria-hidden
                      className="text-cloud-muted"
                    />
                  )}
                </span>
                <span className="font-mono text-body-md text-cloud [overflow-wrap:anywhere]">
                  {file ? file.name : 'Choose a ZIP, or drop it here'}
                </span>
                <span
                  id="zip-file-hint"
                  className="font-mono text-body-sm text-cloud-muted"
                >
                  {file
                    ? `${(file.size / MB).toFixed(1)} MB. Choose again to replace it.`
                    : `Up to ${MAX_ZIP_MB} MB. Leave out node_modules and build output.`}
                </span>
              </label>
              {fieldError && (
                <p
                  id="zip-file-error"
                  role="alert"
                  className="font-mono text-body-sm text-critical"
                >
                  {fieldError}
                </p>
              )}
            </div>
          ) : (
            <Input
              label="Repository URL"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              placeholder="https://github.com/org/repository"
              leadingIcon={<GitBranch size={16} aria-hidden />}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setFieldError('');
              }}
              error={fieldError || undefined}
              hint="Public repositories. For private GitHub repos, connect GitHub on the Add project page."
              disabled={loading}
            />
          )}

          <Input
            label="Project name (optional)"
            placeholder="e.g. Payments API"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            hint="Shown in your project list. Defaults to the file or repository name."
            disabled={loading}
          />

          <Button type="submit" size="lg" fullWidth loading={loading}>
            {loading
              ? source === 'zip'
                ? 'Uploading…'
                : 'Fetching the repository…'
              : 'Start scan'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default function UploadPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page pt-10" aria-busy="true">
          <span className="sr-only">Loading…</span>
        </div>
      }
    >
      <UploadContent />
    </Suspense>
  );
}
