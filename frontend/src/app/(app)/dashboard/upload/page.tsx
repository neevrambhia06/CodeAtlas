'use client';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  FolderArchive,
  GitBranch,
  ArrowRight,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { SplitButton } from '@/components/SplitButton';
import { BackButton } from '@/components/BackButton';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

function UploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<'zip' | 'git'>('zip');
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [projectName, setProjectName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'git' || tabParam === 'zip') {
      setTab(tabParam);
    }
  }, [searchParams]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith('.zip')) {
        setFile(droppedFile);
        setError('');
      } else {
        setError('Please drop a valid .zip repository archive.');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (tab === 'zip' && !file) {
      setError('Please select or drop a ZIP repository archive.');
      return;
    }
    if (tab === 'git' && !url) {
      setError('Please enter a Git repository URL (e.g. https://github.com/org/repo).');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('analysis_type', 'full');
    if (projectName) formData.append('project_name', projectName);

    if (tab === 'zip' && file) {
      formData.append('file', file);
    } else if (tab === 'git') {
      formData.append('repository_url', url);
    }

    try {
      const res = await fetchApi('/repositories/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        const errorMessage = data.error?.message || data.detail || 'Upload failed';
        throw new Error(errorMessage);
      }

      const data = await res.json();
      router.push(`/dashboard/upload/progress/${data.job_id}`);
    } catch (err: any) {
      setError(err.message || 'An error occurred during repository ingestion.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-10 w-full max-w-3xl mx-auto space-y-8 animate-fade-in">
      <BackButton label="Back to Dashboard" href="/dashboard" />

      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primarylight text-primary text-xs font-semibold">
          <Sparkles size={14} />
          <span>Automated Repository Ingestion</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold font-heading text-textmain">
          Upload Repository
        </h1>
        <p className="text-sm text-textmuted max-w-md mx-auto">
          Upload a ZIP archive or connect a remote Git repository to begin automated multi-language AST extraction.
        </p>

        <div className="pt-4 flex justify-center">
          <SplitButton activeTab={tab} onSelect={(selectedTab) => setTab(selectedTab)} />
        </div>
      </div>

      {/* Upload Form Card */}
      <div className="card-premium p-6 md:p-10 space-y-6">
        {error && <ErrorBanner message={error} />}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-2 font-heading">
              Project Name (Optional)
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g., Core Payment Gateway"
              className="w-full px-4 py-2.5 rounded-xl border border-bordercolor bg-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 text-sm text-textmain outline-none transition-colors"
              disabled={loading}
            />
          </div>

          {tab === 'zip' ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-10 md:p-14 text-center transition-all ${
                isDragging
                  ? 'border-primary bg-primarylight/40 scale-101'
                  : file
                  ? 'border-success/50 bg-success/5'
                  : 'border-bordercolor hover:border-primary/50 bg-surfaceraised/40'
              }`}
            >
              <input
                type="file"
                accept=".zip"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
                id="file-upload"
                disabled={loading}
              />
              <label htmlFor="file-upload" className="cursor-pointer block space-y-3">
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto text-xl border transition-colors shadow-xs ${
                    file
                      ? 'bg-success/10 text-success border-success/30'
                      : 'bg-surface text-primary border-bordercolor'
                  }`}
                >
                  {file ? <CheckCircle2 size={24} /> : <FolderArchive size={24} />}
                </div>

                <div>
                  <div className="text-sm font-bold font-heading text-textmain">
                    {file ? file.name : 'Drag and drop your repository .zip here'}
                  </div>
                  <div className="text-xs text-textmuted mt-1">
                    {file
                      ? `${(file.size / (1024 * 1024)).toFixed(2)} MB • Ready for reasoning`
                      : 'or click to browse from your computer'}
                  </div>
                </div>

                <div className="text-[11px] text-textdim font-mono">
                  Supported: TypeScript, JavaScript, Python, Go, Java, Rust (Max 2GB)
                </div>
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-textmuted mb-2 font-heading">
                  Git Repository URL
                </label>
                <div className="relative">
                  <GitBranch size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-textdim" />
                  <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://github.com/organization/repository"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-bordercolor bg-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 text-sm text-textmain outline-none transition-colors"
                    disabled={loading}
                  />
                </div>
                <p className="text-[11px] text-textdim mt-1.5">
                  Public and authenticated private repositories supported.
                </p>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-3 text-sm rounded-xl shadow-md"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                <span>Dispatching Analysis Job…</span>
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span>Start Reasoning Analysis</span>
                <ArrowRight size={16} />
              </span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function UploadPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-textmuted">Loading upload interface…</div>}>
      <UploadContent />
    </Suspense>
  );
}
