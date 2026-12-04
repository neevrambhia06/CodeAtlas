'use client';
import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { CodeAtlasLoader } from '@/components/CodeAtlasLoader';

export default function UploadProgress() {
  const { id } = useParams();
  const router = useRouter();
  const [status, setStatus] = useState('QUEUED');
  const [projectName, setProjectName] = useState('Repository Analysis');
  const [error, setError] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const stopPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  // Elapsed timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let failureCount = 0;

    const fetchStatus = async () => {
      try {
        const res = await fetchApi(`/repositories/jobs/${id}`);

        if (res.ok) {
          failureCount = 0;
          const data = await res.json();
          const backendStatus = (data.status || '').toUpperCase();
          setStatus(backendStatus || 'PROCESSING');
          if (data.project_name) setProjectName(data.project_name);

          if (backendStatus === 'COMPLETED') {
            stopPolling();
            localStorage.setItem('activeJobId', id as string);
            setTimeout(() => router.push('/dashboard/capabilities'), 1500);
          } else if (
            backendStatus === 'FAILED' ||
            backendStatus === 'TIMEOUT' ||
            backendStatus === 'CANCELLED'
          ) {
            stopPolling();
            setError('Analysis could not be completed. Your project data is safe. Please retry.');
          }
        }
      } catch (err: any) {
        if (err.status === 401) {
          stopPolling();
          return;
        }
        failureCount++;
      }

      if (failureCount >= 5) {
        stopPolling();
        setError('Lost connection to the analysis server. Please check your network and retry.');
        setStatus('FAILED');
      }
    };

    pollingRef.current = setInterval(fetchStatus, 2500);
    fetchStatus();

    return () => stopPolling();
  }, [id, router]);

  const stages = [
    { key: 'QUEUED', label: 'Queued', desc: 'Job scheduled in worker pool' },
    { key: 'PARSING', label: 'AST Parsing', desc: 'Polyglot directory walking & symbols extraction' },
    { key: 'REASONING', label: 'AI Reasoning', desc: 'Extracting capabilities, journeys & logic gaps' },
    { key: 'COMPLETED', label: 'Completed', desc: 'Knowledge graph constructed & indexed' },
  ];

  const getStageIndex = () => {
    if (status === 'QUEUED') return 0;
    if (status === 'PARSING' || status === 'PARSED') return 1;
    if (status === 'REASONING' || status === 'ANALYZING' || status === 'PROCESSING') return 2;
    if (status === 'COMPLETED') return 3;
    return 1;
  };

  const currentStageIndex = getStageIndex();
  const progressPercent = Math.min(
    100,
    status === 'COMPLETED' ? 100 : Math.max(15, (currentStageIndex + 1) * 25 - 5)
  );

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto min-h-[calc(100vh-140px)] flex flex-col items-center justify-center animate-fade-in space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primarylight text-primary text-xs font-semibold">
          <Sparkles size={14} />
          <span>Real-Time Engine Pipeline</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold font-heading text-textmain">
          {status === 'COMPLETED' ? 'Analysis Complete!' : 'Analyzing Repository'}
        </h1>
        <p className="text-sm text-textmuted max-w-md mx-auto">
          {projectName} • Elapsed time: {elapsedSeconds}s
        </p>
      </div>

      {/* Progress & Card */}
      <div className="card-premium p-8 md:p-10 w-full space-y-8">
        {/* Animated Visual Loader */}
        <div className="flex justify-center">
          <CodeAtlasLoader stage={status} />
        </div>

        {/* Live Multi-Stage Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-primary font-heading">
              Current Stage: {stages[currentStageIndex]?.label || status}
            </span>
            <span className="font-display font-bold text-textmain">{progressPercent}%</span>
          </div>
          <div className="w-full h-3 bg-surfaceraised rounded-full overflow-hidden border border-bordercolor">
            <div
              className="h-full bg-gradient-to-r from-primary to-secondary transition-all duration-500 rounded-full"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
        </div>

        {/* 4-Stage Stepper */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-bordercolor">
          {stages.map((stg, idx) => {
            const isDone = currentStageIndex > idx || status === 'COMPLETED';
            const isCurrent = currentStageIndex === idx && status !== 'COMPLETED';

            return (
              <div
                key={stg.key}
                className={`p-3.5 rounded-xl border transition-all ${
                  isDone
                    ? 'border-success/30 bg-success/5 text-success'
                    : isCurrent
                    ? 'border-primary bg-primary/10 text-primary shadow-xs'
                    : 'border-bordercolor bg-surface text-textdim'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  {isDone ? (
                    <CheckCircle2 size={16} className="text-success shrink-0" />
                  ) : isCurrent ? (
                    <span className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0"></span>
                  ) : (
                    <span className="w-4 h-4 rounded-full border border-bordercolor flex items-center justify-center text-[10px] font-mono shrink-0">
                      {idx + 1}
                    </span>
                  )}
                  <span className="text-xs font-bold font-heading truncate">{stg.label}</span>
                </div>
                <p className="text-[10px] text-textmuted line-clamp-2 leading-tight">{stg.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Error Container */}
        {error && (
          <div className="bg-error/10 border border-error/20 text-error rounded-2xl p-5 text-center space-y-4">
            <p className="text-sm font-medium">{error}</p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => window.location.reload()}
                type="button"
                className="btn-primary text-xs px-4 py-2"
              >
                <RotateCcw size={14} />
                <span>Retry Analysis</span>
              </button>
              <Link href="/dashboard/upload" className="btn-secondary text-xs px-4 py-2">
                New Upload
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
