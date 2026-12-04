'use client';
import { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  ThumbsUp,
  Flag,
  FileCode,
  Sparkles,
} from 'lucide-react';
import { sanitizeSnippet } from '@/lib/sanitize';

export interface EvidenceItem {
  evidence_id?: string;
  source_type?: string;
  reference: string;
  snippet_or_description?: string;
  line_start?: number;
  line_end?: number;
}

export interface EvidenceFinding {
  finding_id?: string;
  id?: string;
  title?: string;
  name?: string;
  category?: string;
  confidence?: string | number;
  confidence_score?: number;
  reasoning_summary?: string;
  description?: string;
  status?: string;
  evidence?: EvidenceItem[];
}

interface EvidencePanelProps {
  finding?: EvidenceFinding | null;
  isOpen?: boolean;
  onClose?: () => void;
  // Feedback callback
  onFeedback?: (
    findingId: string,
    feedback: 'accurate' | 'false_positive'
  ) => void;
}

export default function EvidencePanel({
  finding,
  isOpen,
  onClose,
  onFeedback,
}: EvidencePanelProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [feedbackGiven, setFeedbackGiven] = useState<
    'accurate' | 'false_positive' | null
  >(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Reset feedback state when finding changes
  useEffect(() => {
    setFeedbackGiven(null);
    setToastMessage(null);
  }, [finding]);

  // Handle ESC key to close drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && onClose && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!finding) return null;

  const rawScore =
    finding.confidence_score !== undefined
      ? finding.confidence_score
      : typeof finding.confidence === 'number'
        ? finding.confidence
        : finding.confidence === 'HIGH'
          ? 0.95
          : finding.confidence === 'MEDIUM'
            ? 0.7
            : 0.4;

  const isHigh = rawScore >= 0.8;
  const isMedium = rawScore >= 0.5 && rawScore < 0.8;

  const scoreBadge = isHigh
    ? 'bg-success/10 text-success border-success/30'
    : isMedium
      ? 'bg-warning/10 text-warning border-warning/30'
      : 'bg-error/10 text-error border-error/30';

  const scoreLabel = isHigh
    ? 'High Confidence'
    : isMedium
      ? 'Medium Confidence'
      : 'Low Confidence';
  const confidencePercent = Math.round(rawScore * 100);

  const title =
    finding.title ||
    finding.name ||
    finding.category ||
    'Architecture Node Finding';
  const category = finding.category || 'Business Logic';
  const reasoning =
    finding.reasoning_summary ||
    finding.description ||
    'Verified via AST syntax analysis.';
  const evidenceList = finding.evidence || [];

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleFeedback = (type: 'accurate' | 'false_positive') => {
    setFeedbackGiven(type);
    const msg =
      type === 'accurate'
        ? '✓ Marked as Accurate. Recorded in reasoning ledger.'
        : '⚑ Marked as False Positive. Flagged for review.';
    setToastMessage(msg);
    if (onFeedback && (finding.finding_id || finding.id)) {
      onFeedback(finding.finding_id || finding.id!, type);
    }
    setTimeout(() => setToastMessage(null), 3000);
  };

  const content = (
    <div className="flex flex-col h-full bg-surface text-textmain">
      {/* Drawer Header */}
      <div className="p-6 border-b border-bordercolor flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-code-sm font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-primarylight text-primary border border-primary/20">
              {category}
            </span>
            <span
              className={`text-code-sm font-bold px-2 py-0.5 rounded-full border ${scoreBadge}`}
            >
              {scoreLabel} ({confidencePercent}%)
            </span>
          </div>
          <h2 className="text-xl font-bold font-heading text-textmain leading-tight">
            {title}
          </h2>
        </div>

        {onClose && (
          <button
            onClick={onClose}
            type="button"
            aria-label="Close evidence panel"
            className="p-2 rounded-xl text-textmuted hover:text-textmain hover:bg-surfaceraised transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none shrink-0"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Drawer Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Reasoning Section */}
        <section className="bg-surfaceraised border border-bordercolor rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-2 text-primary font-heading font-bold text-sm">
            <Sparkles size={16} />
            <span>Reasoning & Inferred Logic</span>
          </div>
          <p className="text-sm text-textmain leading-relaxed">
            {sanitizeSnippet(reasoning)}
          </p>
        </section>

        {/* Evidence Citations */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold font-display uppercase tracking-wider text-textdim flex items-center gap-1.5">
              <FileCode size={14} className="text-secondary" />
              <span>Verifiable AST Citations ({evidenceList.length})</span>
            </h3>
            <span className="text-code-sm text-textdim font-mono">
              Never-Guess Rule Enforced
            </span>
          </div>

          {evidenceList.length === 0 ? (
            <div className="border border-dashed border-bordercolor rounded-xl p-6 text-center text-xs text-textmuted">
              No direct file citations attached to this finding.
            </div>
          ) : (
            <div className="space-y-3">
              {evidenceList.map((ev, idx) => {
                const lineInfo =
                  ev.line_start && ev.line_end
                    ? `Lines ${ev.line_start}–${ev.line_end}`
                    : ev.reference.match(/:(\d+)(-\d+)?$/)
                      ? ev.reference.match(/:(\d+)(-\d+)?$/)![0]
                      : 'Symbol definition';

                return (
                  <div
                    key={idx}
                    className="border border-bordercolor hover:border-borderstrong rounded-2xl p-4 bg-surface transition-all shadow-xs"
                  >
                    {/* Path & Line citation */}
                    <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-bordercolor">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-secondary shrink-0"></span>
                        <span
                          className="font-mono text-xs font-semibold text-textmain truncate"
                          title={ev.reference}
                        >
                          {ev.reference}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-code-sm font-mono font-medium px-2 py-0.5 rounded bg-surfaceraised text-textmuted">
                          {lineInfo}
                        </span>
                        <button
                          onClick={() => handleCopy(ev.reference, idx)}
                          type="button"
                          title="Copy file path"
                          className="p-1 rounded text-textmuted hover:text-textmain hover:bg-surfaceraised transition-colors"
                        >
                          {copiedIndex === idx ? (
                            <Check size={14} className="text-success" />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Syntax-Highlighted Code Viewer / Description */}
                    {ev.snippet_or_description && (
                      <div className="mt-2 font-mono text-xs bg-navy-900 text-cloud p-3.5 rounded-input overflow-x-auto border border-navy-500">
                        <pre className="text-code-sm leading-relaxed">
                          <code>
                            {sanitizeSnippet(ev.snippet_or_description)}
                          </code>
                        </pre>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Drawer Footer: User Verification & Accuracy Feedback */}
      <div className="p-5 border-t border-bordercolor bg-surfaceraised/50 space-y-3">
        {toastMessage && (
          <div className="text-xs font-semibold px-3 py-2 rounded-xl bg-primary/10 text-primary border border-primary/20 text-center animate-fade-in">
            {toastMessage}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="text-xs text-textmuted font-medium">
            Verify Engine Reasoning:
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleFeedback('accurate')}
              type="button"
              disabled={feedbackGiven !== null}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border ${
                feedbackGiven === 'accurate'
                  ? 'bg-good text-navy-800 border-good shadow-sm'
                  : 'bg-surface text-textmain border-bordercolor hover:border-success hover:text-success'
              }`}
            >
              <ThumbsUp size={14} />
              <span>Accurate</span>
            </button>

            <button
              onClick={() => handleFeedback('false_positive')}
              type="button"
              disabled={feedbackGiven !== null}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border ${
                feedbackGiven === 'false_positive'
                  ? 'bg-critical text-navy-800 border-critical shadow-sm'
                  : 'bg-surface text-textmain border-bordercolor hover:border-error hover:text-error'
              }`}
            >
              <Flag size={14} />
              <span>False Positive</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // If used as a slide-over drawer
  if (isOpen !== undefined) {
    if (!isOpen) return null;

    return (
      <div
        className="fixed inset-0 z-50 overflow-hidden bg-navy-900/70 backdrop-blur-xs animate-fade-in flex justify-end"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Evidence Panel"
      >
        <div
          className="w-full max-w-xl h-full shadow-2xl transition-transform duration-300 ease-out transform translate-x-0"
          onClick={(e) => e.stopPropagation()}
        >
          {content}
        </div>
      </div>
    );
  }

  // Legacy inline container
  return (
    <div className="bg-surface border border-bordercolor rounded-2xl p-6 shadow-sm animate-fade-in">
      {content}
    </div>
  );
}
