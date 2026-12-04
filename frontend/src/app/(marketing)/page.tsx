'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FileCode, Network, BrainCircuit, Activity, Eye, LayoutDashboard, ChevronRight, ArrowRight, Zap, Shield, GitBranch, CheckCircle2 } from 'lucide-react';
import DepthCarousel from '@/components/DepthCarousel';
import DepthText from '@/components/DepthText';
import { FooterReveal } from '@/components/FooterReveal';
import { fetchApi } from '@/lib/api';

export default function Landing() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  useEffect(() => {
    fetchApi('/users/me')
      .then((res) => setIsLoggedIn(res.ok))
      .catch(() => setIsLoggedIn(false));
  }, []);

  const pipelineSteps = [
    {
      icon: <FileCode size={22} />,
      label: 'Parse',
      desc: 'AST Extraction',
      detail: 'Every file is parsed into a typed Abstract Syntax Tree — functions, classes, imports, and control flow are captured with full AST fidelity.',
      highlights: ['Multi-language support', 'Tree-sitter precision', 'Type-aware resolution'],
    },
    {
      icon: <Network size={22} />,
      label: 'Graph',
      desc: 'Knowledge Graph',
      detail: 'AST nodes are woven into a unified knowledge graph that encodes call chains, data flows, and cross-module dependencies.',
      highlights: ['Cross-file linking', 'Dependency mapping', 'Dead code detection'],
    },
    {
      icon: <BrainCircuit size={22} />,
      label: 'Reason',
      desc: 'Domain Inference',
      detail: 'A domain-aware LLM walks the graph to infer business intent — labeling each node with the real-world concept it represents.',
      highlights: ['Business logic labeling', 'Intent classification', 'Pattern recognition'],
    },
    {
      icon: <Activity size={22} />,
      label: 'Detect',
      desc: 'Capability Mapping',
      detail: 'Inferred labels are clustered into product capabilities — features your software actually delivers, mapped directly to their code roots.',
      highlights: ['Feature clustering', 'Coverage scoring', 'Gap identification'],
    },
    {
      icon: <Eye size={22} />,
      label: 'Trace',
      desc: 'User Journey Tracking',
      detail: 'We trace end-to-end user journeys across your codebase — from UI triggers through API routes down to database operations.',
      highlights: ['End-to-end flows', 'Critical path analysis', 'Touchpoint mapping'],
    },
    {
      icon: <LayoutDashboard size={22} />,
      label: 'Report',
      desc: 'Insights Dashboard',
      detail: 'Everything surfaces in an interactive dashboard — capabilities, gaps, journeys, and actionable recommendations at a glance.',
      highlights: ['Visual architecture map', 'Exportable reports', 'Priority scoring'],
    },
  ];

  return (
    <main className="relative min-h-screen bg-bgbase text-primary selection:bg-secondary/20 overflow-hidden font-body">
      
      {/* ─── HERO SECTION: Deep Tech SaaS Canvas ─── */}
      <section className="relative z-10 min-h-[92vh] flex flex-col items-center justify-center px-6 overflow-hidden bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white">

        {/* Ambient glow effects */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-[-20%] left-[10%] w-[650px] h-[650px] rounded-full bg-primary opacity-[0.22] blur-[140px]" />
          <div className="absolute bottom-[-10%] right-[10%] w-[550px] h-[550px] rounded-full bg-secondary opacity-[0.18] blur-[120px]" />
          <div className="absolute top-[40%] left-[50%] -translate-x-1/2 w-[800px] h-[400px] rounded-full bg-accent opacity-[0.08] blur-[150px]" />
        </div>

        {/* Grain texture overlay */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E")' }} />

        <div className="relative z-10 max-w-4xl text-center flex flex-col items-center">

          {/* Badge */}
          <div className="inline-flex items-center gap-2.5 mb-8 px-4 py-2 rounded-full border border-secondary/30 bg-secondary/10 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-secondary" />
            </span>
            <span className="text-[11px] font-heading font-bold text-secondary uppercase tracking-[0.2em]">
              Autonomous Software Reasoning Engine
            </span>
          </div>

          {/* Headline */}
          <div className="mb-6 flex flex-col items-center">
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-display font-extrabold text-white leading-[1.08] tracking-tight">
              Understand any
            </h1>
            <DepthText
              text="codebase"
              faceColor="#38BDF8"
              depthColor="#2563EB"
              fontSize="clamp(3rem, 11vw, 5.5rem)"
              fontWeight={900}
              layers={32}
              depth={2.2}
              tilt={6}
              smoothing={0.12}
              autoOrbit={true}
              orbitSpeed={0.3}
              shadow={true}
              className="font-display"
            />
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-display font-extrabold text-white leading-[1.08] tracking-tight">
              in minutes
            </h1>
          </div>

          {/* Subtitle */}
          <p className="text-base sm:text-lg md:text-xl text-slate-300 max-w-2xl leading-relaxed font-normal mb-10">
            CodeAtlas reconstructs full system architecture, maps cross-module user journeys, and detects hidden logic gaps in any Git repository.
          </p>

          {/* Call to Actions (8-point spacing, 16px shape) */}
          <div className="flex flex-col sm:flex-row gap-4 items-center w-full sm:w-auto">
            <Link
              href={isLoggedIn ? '/dashboard/upload' : '/login'}
              className="w-full sm:w-auto group flex items-center justify-center gap-3 px-8 py-4 bg-primary text-white rounded-2xl font-heading font-bold text-sm tracking-wide hover:bg-primary-hover transition-all duration-300 shadow-[0_12px_28px_-6px_rgba(37,99,235,0.4)] hover:scale-[1.02] active:scale-[0.98]"
            >
              Analyze a Repository
              <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform duration-300" />
            </Link>
            <a
              href="https://github.com/neevrambhia06/CodeAtlas"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 border border-slate-700 bg-slate-800/60 text-slate-200 rounded-2xl font-heading font-semibold text-sm tracking-wide hover:border-slate-500 hover:bg-slate-800 transition-all duration-300"
            >
              <GitBranch size={15} />
              View on GitHub
            </a>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-60">
          <span className="text-[10px] text-slate-400 uppercase tracking-[0.3em] font-bold">Scroll</span>
          <div className="w-[1.5px] h-6 bg-gradient-to-b from-secondary to-transparent" />
        </div>
      </section>

      {/* ─── SOCIAL PROOF METRICS STRIP ─── */}
      <section className="py-7 px-6 bg-surface border-b border-bordercolor">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-center gap-8 md:gap-16">
          {[
            { value: 'AST-Backed', label: 'Deterministic Parsing' },
            { value: 'Graph-Native', label: 'Call Chain Reasoning' },
            { value: 'Domain-Aware', label: 'LLM Intelligence' },
            { value: '100% Client-Side', label: 'React Flow Canvas' },
          ].map((item, i) => (
            <div key={i} className="text-center">
              <div className="font-display text-base font-bold text-primary tracking-tight">{item.value}</div>
              <div className="text-[11px] font-heading text-textmuted uppercase tracking-[0.15em] mt-0.5">{item.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── PROBLEM → SOLUTION (16px cards, 8-pt grid) ─── */}
      <section className="py-24 px-6 bg-bgbase">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-heading font-bold text-secondary uppercase tracking-[0.2em]">The Architectural Challenge</span>
            <h2 className="text-3xl md:text-5xl font-display font-extrabold text-primary mt-3 tracking-tight leading-tight">
              Codebases are complex black boxes.<br />
              <span className="text-textmuted font-medium text-2xl md:text-4xl">Understanding them shouldn&apos;t take weeks.</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* The Old Way */}
            <div className="relative p-8 md:p-10 rounded-2xl bg-surface border border-error/20 overflow-hidden shadow-sm space-y-4">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-error to-error/0" />
              <span className="text-xs font-heading font-bold text-error uppercase tracking-[0.2em]">Without CodeAtlas</span>
              <h3 className="text-xl font-display font-bold text-primary">Weeks of grepping through spaghetti code.</h3>
              <p className="text-textmuted leading-relaxed text-sm">
                Tracing dead-end API routes, deciphering stale README files, onboarding delayed by tribal knowledge, and critical logic bugs hiding between decoupled services.
              </p>
              <div className="pt-2 flex flex-col gap-2 text-xs text-textmuted font-medium">
                <span className="flex items-center gap-2 text-error">✕ Manual trace of every endpoint</span>
                <span className="flex items-center gap-2 text-error">✕ Outdated architecture diagrams</span>
                <span className="flex items-center gap-2 text-error">✕ Undetected unhandled error states</span>
              </div>
            </div>

            {/* The CodeAtlas Way */}
            <div className="relative p-8 md:p-10 rounded-2xl bg-surface border border-primary/30 overflow-hidden shadow-md space-y-4 dark:bg-surface">
              <div className="absolute top-0 left-0 w-full h-[3px] bg-gradient-to-r from-primary to-secondary" />
              <span className="text-xs font-heading font-bold text-secondary uppercase tracking-[0.2em]">With CodeAtlas</span>
              <h3 className="text-xl font-display font-bold text-primary">An instant architectural blueprint.</h3>
              <p className="text-textmuted leading-relaxed text-sm">
                We extract an AST-backed Knowledge Graph, infer the business domain with LLMs, and map exactly where payment flows, authentication, and user journeys execute.
              </p>
              <div className="pt-2 flex flex-col gap-2 text-xs font-medium">
                <span className="flex items-center gap-2 text-success">✓ Interactive React Flow canvas with Dagre layout</span>
                <span className="flex items-center gap-2 text-success">✓ Automated product capability clustering</span>
                <span className="flex items-center gap-2 text-success">✓ Logic gap alerts with exact AST line citations</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS: Depth Carousel Pipeline ─── */}
      <section className="py-24 px-6 bg-surface border-y border-bordercolor">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-heading font-bold text-secondary uppercase tracking-[0.2em]">Execution Pipeline</span>
            <h2 className="text-3xl md:text-5xl font-display font-extrabold text-primary mt-3 tracking-tight">
              Six stages to total software clarity
            </h2>
            <p className="text-textmuted mt-3 max-w-xl mx-auto leading-relaxed text-sm">
              We never guess with fuzzy embeddings alone. We parse the typed AST first, then apply domain-aware LLM reasoning directly to the graph topology.
            </p>
          </div>

          <div className="h-[520px]">
            <DepthCarousel
              items={pipelineSteps.map((step, idx) => ({
                content: (
                  <div className="relative flex flex-col w-full h-full justify-start items-start text-left p-7 pt-9 bg-slate-900 text-white rounded-2xl border border-slate-800">
                    {/* Step number badge */}
                    <div className="absolute top-4 right-4 w-7 h-7 rounded-full text-xs font-display font-bold flex items-center justify-center bg-primary/20 text-secondary border border-secondary/30">
                      {idx + 1}
                    </div>

                    {/* Icon */}
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-primary text-white shadow-md shadow-primary/30">
                      {step.icon}
                    </div>

                    {/* Titles */}
                    <h3 className="text-lg font-display font-bold tracking-tight text-white mb-0.5">
                      {step.label}
                    </h3>
                    <span className="text-xs font-heading font-semibold uppercase tracking-widest text-secondary mb-3">
                      {step.desc}
                    </span>

                    {/* Description */}
                    <p className="text-xs leading-relaxed text-slate-300 mb-4">
                      {step.detail}
                    </p>

                    {/* Highlights */}
                    <ul className="space-y-1.5 mt-auto">
                      {step.highlights.map((h, hi) => (
                        <li key={hi} className="flex items-center gap-2 text-xs text-slate-400">
                          <CheckCircle2 size={12} className="text-secondary shrink-0" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
                label: step.label,
              }))}
              cardWidth={310}
              cardHeight={420}
              radius={16}
              tint="#0F172A"
              depth={190}
              spread={100}
              tilt={18}
              tiltDirection="right"
              perspective={1200}
              visibleCards={3}
              falloff={0.25}
              blur={4}
              duration={600}
              ease="power3.out"
              autoplay
              autoplayDelay={2600}
              loop
              showControls
              showIndicators
            />
          </div>
        </div>
      </section>

      {/* ─── CAPABILITIES BENTO GRID ─── */}
      <section className="py-24 px-6 bg-bgbase">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-heading font-bold text-secondary uppercase tracking-[0.2em]">Platform Core</span>
            <h2 className="text-3xl md:text-5xl font-display font-extrabold text-primary mt-3 tracking-tight">
              Business-level intelligence from syntax
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {/* Card 1 — Capability Intelligence */}
            <div className="group p-8 rounded-2xl bg-surface border border-bordercolor hover:border-primary transition-all duration-300 hover:shadow-lg space-y-4">
              <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center group-hover:scale-105 transition-transform">
                <Zap size={20} />
              </div>
              <h3 className="text-lg font-display font-bold text-primary">Capability Intelligence</h3>
              <p className="text-textmuted text-xs leading-relaxed">
                Automatically identifies and clusters product features from distributed files into domain business capabilities.
              </p>
              <div className="p-3.5 rounded-xl bg-bgbase border border-bordercolor text-xs">
                <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block mb-1">Detection Example</span>
                <span className="text-textmuted">
                  Groups <code className="text-primary font-mono bg-surface px-1 py-0.5 rounded border border-bordercolor">stripe.ts</code> and <code className="text-primary font-mono bg-surface px-1 py-0.5 rounded border border-bordercolor">/checkout</code> into <strong className="text-primary">Payment Gateways</strong>.
                </span>
              </div>
            </div>

            {/* Card 2 — Journey Reconstruction */}
            <div className="group p-8 rounded-2xl bg-surface border border-bordercolor hover:border-secondary transition-all duration-300 hover:shadow-lg space-y-4">
              <div className="w-11 h-11 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center group-hover:scale-105 transition-transform">
                <GitBranch size={20} />
              </div>
              <h3 className="text-lg font-display font-bold text-primary">Journey Reconstruction</h3>
              <p className="text-textmuted text-xs leading-relaxed">
                Traces end-to-end execution paths deterministically through AST calls, from UI components down to database operations.
              </p>
              <div className="p-3.5 rounded-xl bg-bgbase border border-bordercolor text-xs">
                <span className="text-[10px] font-bold text-secondary uppercase tracking-wider block mb-1">Trace Example</span>
                <span className="text-textmuted">
                  Traces <strong className="text-primary">Add to Cart</strong> → POST <code className="text-primary font-mono bg-surface px-1 py-0.5 rounded border border-bordercolor">/api/cart</code> → <code className="text-primary font-mono bg-surface px-1 py-0.5 rounded border border-bordercolor">cart_items</code> SQL write.
                </span>
              </div>
            </div>

            {/* Card 3 — Logic Gap Detection */}
            <div className="group p-8 rounded-2xl bg-surface border border-bordercolor hover:border-accent transition-all duration-300 hover:shadow-lg space-y-4">
              <div className="w-11 h-11 rounded-xl bg-accent/10 text-accent flex items-center justify-center group-hover:scale-105 transition-transform">
                <Shield size={20} />
              </div>
              <h3 className="text-lg font-display font-bold text-primary">Logic Gap Detection</h3>
              <p className="text-textmuted text-xs leading-relaxed">
                Flags missing business flows, orphan routes, unhandled exceptions, and dead ends with confidence ratings and AST lines.
              </p>
              <div className="p-3.5 rounded-xl bg-bgbase border border-bordercolor text-xs">
                <span className="text-[10px] font-bold text-error uppercase tracking-wider block mb-1">Gap Found</span>
                <span className="text-textmuted">
                  Detects <strong className="text-error">Missing Refund Flow</strong> and unhandled rollback in an E-Commerce repository.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── MACRO VS MICRO COMPARISON ─── */}
      <section className="py-20 px-6 bg-gradient-to-b from-[#0F172A] to-[#1E293B] text-white">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <span className="text-xs font-heading font-bold text-secondary uppercase tracking-[0.2em]">Macro System Vision</span>
          <h2 className="text-3xl md:text-4xl font-display font-extrabold text-white tracking-tight leading-snug">
            Copilot writes the next 50 lines.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary to-accent">
              CodeAtlas reasons about the entire system.
            </span>
          </h2>
          <p className="text-slate-300 text-sm md:text-base leading-relaxed max-w-2xl mx-auto pt-2">
            AI coding assistants lack the global topological context to detect architectural logic gaps, trace multi-tier journeys, or map product capabilities. CodeAtlas provides the macro architectural map developers actually need.
          </p>
        </div>
      </section>

      {/* ─── FINAL CTA ─── */}
      <section className="py-24 px-6 bg-surface border-b border-bordercolor">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <h2 className="text-3xl md:text-5xl font-display font-extrabold text-primary tracking-tight leading-tight">
            Ready to map and understand<br />your software?
          </h2>
          <p className="text-textmuted text-base leading-relaxed max-w-xl mx-auto">
            Upload your codebase or connect your GitHub repository to inspect its architecture, user journeys, and logic gaps in real time.
          </p>
          <div className="flex justify-center gap-4 pt-4 flex-col sm:flex-row items-center">
            <Link
              href={isLoggedIn ? '/dashboard/upload' : '/login'}
              className="w-full sm:w-auto group flex items-center justify-center gap-3 px-8 py-4 bg-primary text-white rounded-2xl font-heading font-bold text-sm tracking-wide hover:bg-primary-hover transition-all duration-300 shadow-[0_12px_28px_-6px_rgba(37,99,235,0.4)] hover:scale-[1.02] active:scale-[0.98]"
            >
              Start Free Analysis
              <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform duration-300" />
            </Link>
            <a
              href="https://github.com/neevrambhia06/CodeAtlas"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 border border-bordercolor bg-bgbase text-primary rounded-2xl font-heading font-semibold text-sm tracking-wide hover:border-primary/40 transition-all duration-300"
            >
              <GitBranch size={15} />
              Explore GitHub
            </a>
          </div>
        </div>
      </section>

      {/* ─── FOOTER REVEAL ─── */}
      <FooterReveal />

    </main>
  );
}
