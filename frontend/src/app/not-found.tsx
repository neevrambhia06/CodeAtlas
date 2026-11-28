import Link from 'next/link';
import { ArrowLeft, Home, Compass, GitGraph, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-bgbase text-primary flex flex-col items-center justify-center p-6 selection:bg-secondary/20">
      {/* Ambient background glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[20%] left-[20%] w-[500px] h-[500px] rounded-full bg-primary/5 blur-[120px] dark:bg-primary/10" />
        <div className="absolute bottom-[20%] right-[20%] w-[500px] h-[500px] rounded-full bg-secondary/5 blur-[120px] dark:bg-secondary/10" />
      </div>

      <div className="relative z-10 max-w-xl w-full text-center">
        {/* 404 Display Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-accent text-xs font-bold uppercase tracking-wider mb-6">
          <AlertTriangle size={14} />
          AST Node Not Found
        </div>

        {/* Large 404 heading in Space Grotesk */}
        <h1 className="text-7xl sm:text-9xl font-display font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary via-secondary to-accent mb-4 select-none">
          404
        </h1>

        <h2 className="text-2xl sm:text-3xl font-heading font-bold text-primary mb-3 tracking-tight">
          Lost in the Architecture?
        </h2>

        <p className="text-textmuted text-base leading-relaxed mb-8 max-w-md mx-auto">
          The requested coordinate or file path does not exist in the current knowledge graph. It may have been refactored, renamed, or unindexed.
        </p>

        {/* Action card with quick routes */}
        <div className="card-premium p-6 mb-8 text-left">
          <div className="text-xs font-bold uppercase tracking-wider text-textmuted mb-4">
            Quick System Navigation
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              href="/dashboard"
              className="flex items-center gap-3 p-3 rounded-xl bg-bgbase border border-bordercolor hover:border-primary hover:text-primary transition-all text-sm font-semibold group"
            >
              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                <Home size={16} />
              </div>
              <div>
                <div className="text-primary font-bold">Dashboard Home</div>
                <div className="text-[11px] text-textmuted font-normal">View your projects</div>
              </div>
            </Link>

            <Link
              href="/dashboard/graph"
              className="flex items-center gap-3 p-3 rounded-xl bg-bgbase border border-bordercolor hover:border-secondary hover:text-secondary transition-all text-sm font-semibold group"
            >
              <div className="w-8 h-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center group-hover:scale-105 transition-transform">
                <GitGraph size={16} />
              </div>
              <div>
                <div className="text-primary font-bold">Architecture Map</div>
                <div className="text-[11px] text-textmuted font-normal">Interactive graph</div>
              </div>
            </Link>

            <Link
              href="/dashboard/capabilities"
              className="flex items-center gap-3 p-3 rounded-xl bg-bgbase border border-bordercolor hover:border-accent hover:text-accent transition-all text-sm font-semibold group"
            >
              <div className="w-8 h-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center group-hover:scale-105 transition-transform">
                <Compass size={16} />
              </div>
              <div>
                <div className="text-primary font-bold">Capabilities</div>
                <div className="text-[11px] text-textmuted font-normal">Domain features</div>
              </div>
            </Link>

            <Link
              href="/dashboard/gaps"
              className="flex items-center gap-3 p-3 rounded-xl bg-bgbase border border-bordercolor hover:border-error hover:text-error transition-all text-sm font-semibold group"
            >
              <div className="w-8 h-8 rounded-lg bg-error/10 text-error flex items-center justify-center group-hover:scale-105 transition-transform">
                <ShieldCheck size={16} />
              </div>
              <div>
                <div className="text-primary font-bold">Logic Gaps</div>
                <div className="text-[11px] text-textmuted font-normal">Security & alerts</div>
              </div>
            </Link>
          </div>
        </div>

        {/* Back CTA */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 btn-primary px-6 py-3 rounded-xl text-sm font-bold shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <ArrowLeft size={16} />
          Return to CodeAtlas Homepage
        </Link>
      </div>
    </div>
  );
}
