'use client';

import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Link from 'next/link';
import { LogoIcon } from '@/components/LogoIcon';

export function FooterReveal() {
  const containerRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end end'],
  });

  const opacity = useTransform(scrollYProgress, [0.6, 1], [0, 1]);
  const scale = useTransform(scrollYProgress, [0.6, 1], [0.94, 1]);
  const y = useTransform(scrollYProgress, [0.6, 1], [40, 0]);

  return (
    <div ref={containerRef} className="relative">
      {/* Sticky footer that reveals underneath */}
      <motion.footer
        style={{ opacity, scale, y }}
        className="sticky bottom-0 z-0 bg-slate-900 dark:bg-black pt-20 pb-12 px-6 overflow-hidden text-white"
      >
        {/* Large wordmark with stagger reveal */}
        <div className="max-w-6xl mx-auto mb-16 overflow-hidden">
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-4 mb-2"
          >
            <LogoIcon size={32} monochrome className="text-primary" />
            <span className="font-heading font-bold text-5xl md:text-7xl text-white tracking-tight">
              CodeAtlas
            </span>
          </motion.div>
          <motion.p
            initial={{ y: 40, opacity: 0 }}
            whileInView={{ y: 0, opacity: 0.8 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="text-slate-400 text-lg md:text-xl font-light max-w-lg"
          >
            Software that understands software.
          </motion.p>
        </div>

        {/* Link columns */}
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-10 md:gap-16 mb-16">
            {/* Product */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-[0.2em] mb-5">
                Product
              </h4>
              <ul className="space-y-3.5">
                {[
                  { label: 'Workspace Dashboard', href: '/dashboard' },
                  { label: 'Analyze Repository', href: '/dashboard/upload' },
                  { label: 'Architecture Map', href: '/dashboard/graph' },
                  { label: 'Capabilities', href: '/dashboard/capabilities' },
                  { label: 'Reports & Export', href: '/dashboard/reports' },
                ].map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="group relative text-sm text-slate-400 hover:text-white transition-colors duration-200 inline-flex items-center gap-2"
                    >
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Developers */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-[0.2em] mb-5">
                Developers
              </h4>
              <ul className="space-y-3.5">
                {[
                  { label: 'GitHub Repository', href: 'https://github.com/neevrambhia06/CodeAtlas', external: true },
                  { label: 'XML Sitemap', href: '/docs/sitemap.xml', external: true },
                  { label: 'REST API Specs', href: '/dashboard/reports' },
                ].map((link) => (
                  <li key={link.label}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative text-sm text-slate-400 hover:text-white transition-colors duration-200 inline-flex items-center gap-2"
                      >
                        <span>{link.label}</span>
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="group relative text-sm text-slate-400 hover:text-white transition-colors duration-200 inline-flex items-center gap-2"
                      >
                        <span>{link.label}</span>
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Workspace & Account */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-[0.2em] mb-5">
                Account
              </h4>
              <ul className="space-y-3.5">
                {[
                  { label: 'Sign In', href: '/login' },
                  { label: 'Create Account', href: '/register' },
                  { label: 'User Profile', href: '/profile' },
                  { label: 'Organization Settings', href: '/settings' },
                ].map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="group relative text-sm text-slate-400 hover:text-white transition-colors duration-200 inline-flex items-center gap-2"
                    >
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Legal */}
            <motion.div
              initial={{ y: 30, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <h4 className="text-[11px] font-bold text-slate-300 uppercase tracking-[0.2em] mb-5">
                Architecture
              </h4>
              <ul className="space-y-3.5">
                {[
                  { label: 'Logic Gaps', href: '/dashboard/gaps' },
                  { label: 'User Journeys', href: '/dashboard/journeys' },
                  { label: 'Analysis History', href: '/dashboard/history' },
                ].map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="group relative text-sm text-slate-400 hover:text-white transition-colors duration-200 inline-flex items-center gap-2"
                    >
                      <span>{link.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>

          {/* Bottom bar */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-slate-800 gap-4"
          >
            <span className="text-xs text-slate-500 font-light">
              &copy; {new Date().getFullYear()} CodeAtlas. AI Software Reasoning Engine. All rights reserved.
            </span>
            <div className="flex items-center gap-6">
              <a
                href="https://github.com/neevrambhia06/CodeAtlas"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-400 hover:text-white transition-colors duration-200"
                aria-label="GitHub"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                </svg>
              </a>
            </div>
          </motion.div>
        </div>
      </motion.footer>
    </div>
  );
}
