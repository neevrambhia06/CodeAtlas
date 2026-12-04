'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronDown,
  FileDown,
  GitBranch,
  RefreshCw,
  Share2,
  Check,
} from 'lucide-react';
import { Button, buttonClasses } from '@/components/ui/Button';
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown';
import { RelativeTime } from '@/components/ui/RelativeTime';
import { cn } from '@/lib/cn';
import { downloadExport, type ExportFormat, type Report } from '@/lib/report';
import { rescan, scanHref } from '@/lib/scans';

/** Fired when Re-scan is pressed; the scan log listens for it. */
export const RESCAN_EVENT = 'codeatlas:rescan';

const exportOptions: { format: ExportFormat; label: string }[] = [
  { format: 'markdown', label: 'Markdown (.md)' },
  { format: 'html', label: 'HTML page' },
  { format: 'csv', label: 'Findings as CSV' },
  { format: 'json', label: 'Raw JSON' },
];

/** Repo, branch/commit when known, scan time, and Re-scan / Export / Share. */
export function ReportHeader({ report }: { report: Report }) {
  const router = useRouter();
  const [rescanning, setRescanning] = useState(false);
  const [notice, setNotice] = useState<{
    tone: 'good' | 'critical';
    text: string;
  } | null>(null);

  const onRescan = async () => {
    setRescanning(true);
    setNotice(null);
    // The scan log replays this scan's steps while the new one starts.
    window.dispatchEvent(new Event(RESCAN_EVENT));
    try {
      router.push(scanHref(await rescan(report.repoId)));
    } catch {
      setRescanning(false);
      setNotice({
        tone: 'critical',
        text: 'Couldn’t start the re-scan. Try again in a moment.',
      });
    }
  };

  const onExport = async (format: ExportFormat) => {
    setNotice(null);
    try {
      await downloadExport(report.jobId, report.name, format);
    } catch {
      setNotice({
        tone: 'critical',
        text: 'The export didn’t download. Try again in a moment.',
      });
    }
  };

  const onShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: `${report.name} report`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setNotice({
        tone: 'good',
        text: 'Link copied. Anyone in your organization can open it.',
      });
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError')
        setNotice({
          tone: 'critical',
          text: 'Couldn’t copy the link. Copy it from the address bar.',
        });
    }
  };

  return (
    <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h1 className="min-w-0 font-display text-display-md font-bold break-words text-cloud">
            {report.name}
          </h1>
          {(report.branch || report.commit) && (
            <span className="inline-flex items-center gap-2 rounded-full border border-navy-500 bg-navy-700 py-1 pr-3 pl-2.5 font-mono text-code-sm text-cloud">
              <GitBranch
                size={14}
                aria-hidden
                className="shrink-0 text-cloud-muted"
              />
              {report.branch && (
                <span>
                  <span className="sr-only">Branch </span>
                  {report.branch}
                </span>
              )}
              {report.branch && report.commit && (
                <span aria-hidden className="h-3.5 w-px bg-cloud-muted/40" />
              )}
              {report.commit && (
                <code className="text-cloud-muted">
                  <span className="sr-only">Commit </span>
                  {report.commit.slice(0, 7)}
                </code>
              )}
            </span>
          )}
        </div>
        <p className="mt-2 font-mono text-body-sm text-cloud-muted">
          {report.scannedAt ? (
            <>
              Scanned <RelativeTime date={report.scannedAt} />
            </>
          ) : (
            'Scan time unknown'
          )}
          {report.fileCount > 0 &&
            `, ${report.fileCount.toLocaleString()} files`}
        </p>
      </div>

      <div className="flex flex-col gap-2 print:hidden lg:items-end">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={onRescan}
            loading={rescanning}
            leadingIcon={<RefreshCw size={16} aria-hidden />}
          >
            Re-scan
          </Button>
          <Dropdown
            label="Export report"
            align="end"
            trigger={
              <>
                <FileDown size={16} aria-hidden />
                Export
                <ChevronDown size={14} aria-hidden />
              </>
            }
            triggerClassName={cn(
              buttonClasses({ variant: 'secondary' }),
              'gap-2'
            )}
          >
            <MenuItem onSelect={() => window.print()}>
              PDF (print or save)
            </MenuItem>
            <MenuSeparator />
            {exportOptions.map((o) => (
              <MenuItem key={o.format} onSelect={() => onExport(o.format)}>
                {o.label}
              </MenuItem>
            ))}
          </Dropdown>
          <Button
            variant="ghost"
            onClick={onShare}
            leadingIcon={
              notice?.tone === 'good' ? (
                <Check size={16} aria-hidden />
              ) : (
                <Share2 size={16} aria-hidden />
              )
            }
          >
            Share
          </Button>
        </div>
        <p className="min-h-5 font-mono text-body-sm" aria-live="polite">
          {notice && (
            <span
              className={notice.tone === 'good' ? 'text-good' : 'text-critical'}
            >
              {notice.text}
            </span>
          )}
        </p>
      </div>
    </header>
  );
}
