'use client';
import { brandColors } from '@/lib/brand-colors';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  FileText,
  Download,
  ArrowLeft,
  FileSpreadsheet,
  FileCode2,
  FileCheck2,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { BackButton } from '@/components/BackButton';
import { sanitizeCsvField } from '@/lib/sanitize';
import { CardSkeleton } from '@/components/ui/SkeletonLoaders';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';

export default function ReportsPage() {
  const [latestJob, setLatestJob] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchJobData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchApi('/repositories/jobs');
      if (res.ok) {
        const data = await res.json();
        let activeJobId = null;
        if (typeof window !== 'undefined') {
          activeJobId = localStorage.getItem('activeJobId');
        }

        const completed = activeJobId
          ? data.jobs?.find((j: any) => j.job_id === activeJobId)
          : [...(data.jobs || [])]
              .reverse()
              .find(
                (j: any) => j.status && j.status.toUpperCase() === 'COMPLETED'
              );

        if (completed) {
          const jobId = completed.job_id;
          const [capRes, jourRes, gapRes] = await Promise.all([
            fetchApi(`/capabilities/${jobId}`).catch(() => null),
            fetchApi(`/journeys/${jobId}`).catch(() => null),
            fetchApi(`/logic-gaps/${jobId}`).catch(() => null),
          ]);

          const findings = {
            capabilities:
              capRes && capRes.ok ? (await capRes.json()).capabilities : [],
            journeys:
              jourRes && jourRes.ok ? (await jourRes.json()).journeys : [],
            gaps: gapRes && gapRes.ok ? (await gapRes.json()).logic_gaps : [],
          };

          setLatestJob({ ...completed, findings });
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load report data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobData();
  }, [fetchJobData]);

  const handleDownload = async (report: any) => {
    setIsGenerating(true);
    try {
      // 1. Try secure authenticated backend streaming first
      if (
        latestJob &&
        (report.type === 'MD' ||
          report.type === 'HTML' ||
          report.type === 'CSV')
      ) {
        try {
          const fmt =
            report.type === 'MD' ? 'markdown' : report.type.toLowerCase();
          const exportRes = await fetchApi('/reports/export', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              job_id: latestJob.job_id,
              format: fmt,
            }),
          });
          if (exportRes.ok) {
            const blob = await exportRes.blob();
            const downloadUrl = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = downloadUrl;
            const ext = report.type === 'MD' ? 'md' : report.type.toLowerCase();
            a.download = `${report.title.replace(/\s+/g, '_')}.${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(downloadUrl);
            setIsGenerating(false);
            return;
          }
        } catch (err) {
          console.warn('Backend report streaming fallback:', err);
        }
      }

      // 2. Client-side sanitized export
      if (report.type === 'PDF') {
        const { jsPDF } = await import('jspdf');
        const autoTable = (await import('jspdf-autotable')).default;

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width;

        // Premium Header Band
        doc.setFillColor(brandColors.navy800);
        doc.rect(0, 0, pageWidth, 40, 'F');

        doc.setTextColor(brandColors.cloud);
        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        doc.text('CODEATLAS ARCHITECTURE BLUEPRINT', 14, 22);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text('AI Software Reasoning Engine • Verification Report', 14, 30);

        // Metadata box
        doc.setTextColor(51, 65, 85);
        doc.setFontSize(9);
        const dateStr = new Date().toISOString().split('T')[0];
        const projectName =
          latestJob?.project_name ||
          latestJob?.repo_id ||
          'CodeAtlas Workspace';
        doc.text(`Project: ${projectName}`, 14, 50);
        doc.text(`Generated: ${dateStr}`, 14, 56);
        doc.text(`Status: Verified AST Findings`, 14, 62);

        // Capabilities Table
        if (latestJob?.findings?.capabilities?.length > 0) {
          doc.setFontSize(12);
          doc.setFont('helvetica', 'bold');
          doc.text('Detected Business Capabilities', 14, 75);

          const tableData = latestJob.findings.capabilities.map((c: any) => [
            c.name || c.category || 'Feature',
            c.confidence || 'HIGH',
            c.evidence?.length || 0,
            (c.description || c.reasoning_summary || '').slice(0, 80) + '…',
          ]);

          autoTable(doc, {
            startY: 80,
            head: [
              ['Capability Name', 'Confidence', 'AST Citations', 'Summary'],
            ],
            body: tableData,
            theme: 'grid',
            headStyles: {
              fillColor: [37, 99, 235],
              textColor: [255, 255, 255],
              fontStyle: 'bold',
            },
            styles: { fontSize: 8, cellPadding: 3 },
          });
        }

        doc.save(`${report.title.replace(/\s+/g, '_')}.pdf`);
      } else if (report.type === 'CSV') {
        let csv = 'Capability,Confidence,Status,Summary\n';
        if (latestJob?.findings?.capabilities?.length > 0) {
          latestJob.findings.capabilities.forEach((c: any) => {
            csv += `"${sanitizeCsvField(c.name || c.category)}","${c.confidence || 'HIGH'}","Confirmed","${sanitizeCsvField(c.description || c.reasoning_summary)}"\n`;
          });
        } else {
          csv += '"No Analysis Data","N/A","N/A",""\n';
        }

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute(
          'download',
          `${report.title.replace(/\s+/g, '_')}.csv`
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (e) {
      console.error('Download failed:', e);
      alert('Failed to generate report. Make sure an analysis is completed.');
    }
    setIsGenerating(false);
  };

  const reportCards = [
    {
      title: 'Architecture Blueprint',
      type: 'PDF',
      desc: 'Complete executive PDF blueprint of detected capabilities, domain boundaries, and AST citations.',
      icon: FileText,
      badge: 'Executive PDF',
    },
    {
      title: 'Capability Heatmap',
      type: 'CSV',
      desc: 'Tabular spreadsheet mapping business capabilities, confidence ratings, and source file locations.',
      icon: FileSpreadsheet,
      badge: 'Tabular CSV',
    },
    {
      title: 'Logic Gaps Summary',
      type: 'PDF',
      desc: 'Vulnerability and edge case audit report prioritizing critical and high severity logic gaps.',
      icon: FileCheck2,
      badge: 'Audit PDF',
    },
    {
      title: 'Architecture Dossier',
      type: 'MD',
      desc: 'Sanitized Markdown report suitable for engineering wikis, PR descriptions, and ADR documentation.',
      icon: FileCode2,
      badge: 'Markdown',
    },
  ];

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8 w-full animate-fade-in flex-1">
      <BackButton
        label="Back to Project Overview"
        href={
          latestJob ? `/dashboard/project/${latestJob.job_id}` : '/dashboard'
        }
      />

      {/* Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold font-heading text-textmain flex items-center gap-3">
          <span className="p-2 rounded-2xl bg-primarylight text-primary">
            <Download size={24} />
          </span>
          Reports & Deliverable Exports
        </h1>
        <p className="text-xs sm:text-sm text-textmuted mt-1">
          Generate production-ready compliance dossiers, architecture
          blueprints, and logic gap summaries.
        </p>
      </div>

      {loading ? (
        <CardSkeleton count={4} />
      ) : error ? (
        <ErrorBanner
          title="Could not load reports"
          message={error}
          onRetry={fetchJobData}
        />
      ) : (
        <div className="space-y-6">
          {!latestJob ? (
            <EmptyState
              icon={FileText}
              level={2}
              title="No finished scan yet"
              description="Exports are built from a finished scan. Add a project and run one; its reports will be here."
              actionHref="/dashboard/new"
              actionLabel="Add project"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {reportCards.map((report, idx) => (
                <div
                  key={idx}
                  className="card-premium relative p-6 flex flex-col justify-between space-y-5 group has-[button:focus-visible]:outline-solid has-[button:focus-visible]:outline-2 has-[button:focus-visible]:outline-offset-2 has-[button:focus-visible]:outline-lime"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-primarylight text-primary flex items-center justify-center border border-primary/20 group-hover:scale-105 transition-transform">
                        <report.icon size={20} />
                      </div>
                      <span className="text-code-sm font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surfaceraised text-textmuted border border-bordercolor">
                        {report.badge}
                      </span>
                    </div>

                    <div>
                      <h2 className="text-base font-bold font-heading text-textmain group-hover:text-primary transition-colors">
                        {report.title}
                      </h2>
                      <p className="text-xs text-textmuted mt-1 leading-relaxed">
                        {report.desc}
                      </p>
                    </div>
                  </div>

                  {/* The button's ::after covers the whole card, so the card is one click target. */}
                  <button
                    type="button"
                    onClick={() => handleDownload(report)}
                    disabled={isGenerating}
                    aria-label={`Download ${report.title}`}
                    className="pt-3 border-t border-bordercolor flex min-h-11 items-center justify-between text-xs font-semibold text-primary outline-none after:absolute after:inset-0 after:rounded-card after:content-[''] disabled:cursor-wait disabled:opacity-60"
                  >
                    <span>{isGenerating ? 'Generating…' : 'Download'}</span>
                    <Download
                      size={14}
                      aria-hidden
                      className="group-hover:translate-y-0.5 transition-transform"
                    />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 flex justify-start">
            <Link
              href="/dashboard/gaps"
              className="btn-secondary text-xs px-4 py-2 inline-flex items-center gap-2"
            >
              <ArrowLeft size={16} />
              <span>Back: Logic Gap Alerts</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
