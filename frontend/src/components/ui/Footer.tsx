import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { cn, focusRing } from '@/lib/cn';
import { footerColumns, footerTiles, socialLinks } from '@/lib/site-links';
import { FooterArt } from './AtlasArt';
import { GitHubIcon } from './BrandIcons';
import { EditorialImage } from './EditorialImage';

/**
 * Marketing footer: five image-card links, four link columns, the giant
 * CODEATLAS word running edge to edge, and a bottom bar.
 */
export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="overflow-hidden border-t border-navy-500 bg-navy-900">
      <nav
        aria-label="Footer"
        className="container-page flex flex-col gap-14 pt-16 md:gap-16"
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-5">
          {footerTiles.map((tile, index) => {
            return (
              <li
                key={tile.label}
                className={cn(
                  index === footerTiles.length - 1 && 'col-span-2 sm:col-span-1'
                )}
              >
                <Link
                  href={tile.href}
                  prefetch={tile.planned ? false : undefined}
                  className={cn(
                    'group relative flex h-28 items-end overflow-hidden rounded-card border border-navy-500 p-4 md:h-44 md:p-5',
                    'transition-colors duration-150 ease-out ui-hover:border-cloud-muted',
                    focusRing
                  )}
                >
                  <EditorialImage
                    src={tile.image}
                    alt=""
                    sizes="(min-width: 1024px) 240px, (min-width: 640px) 33vw, 50vw"
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-navy-900/55 transition-colors duration-150 ease-out group-hover:bg-navy-900/35"
                  />
                  {/* Each placeholder tile gets its own small drawing until the photos arrive. */}
                  {!tile.image && (
                    <FooterArt
                      label={tile.label}
                      className="absolute top-3 right-3 w-14 transition-transform duration-150 ease-out group-hover:-translate-y-0.5 motion-reduce:transition-none md:top-5 md:right-5 md:w-20"
                    />
                  )}
                  <span className="relative flex w-full items-center justify-between font-lcd text-label-lg text-cloud">
                    {tile.label}
                    <ArrowUpRight
                      aria-hidden
                      size={18}
                      className="transition-transform duration-150 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 md:gap-8">
          {footerColumns.map((column) => (
            <div key={column.title} className="flex flex-col gap-4">
              <h2 className="font-lcd text-label-md text-cloud">
                {column.title}
              </h2>
              <ul className="flex flex-col lg:gap-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      prefetch={link.planned ? false : undefined}
                      className={cn(
                        'inline-flex min-h-11 min-w-11 items-center rounded-sm font-mono text-body-sm text-cloud-muted transition-colors duration-100 ease-out ui-hover:text-cloud lg:min-h-0',
                        focusRing
                      )}
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <FooterWordmark />

      <div className="border-t border-navy-500">
        <div className="container-page flex flex-col-reverse items-start gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono text-body-sm text-cloud-muted">
            © {year} CodeAtlas. All rights reserved.
          </p>
          <ul className="flex items-center gap-5">
            {socialLinks.map((social) => (
              <li key={social.href}>
                <a
                  href={social.href}
                  aria-label={social.label}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(
                    'flex size-11 items-center justify-center rounded-full text-cloud-muted transition-colors duration-100 ease-out ui-hover:text-cloud',
                    focusRing
                  )}
                >
                  <GitHubIcon size={18} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

/**
 * The giant word. SVG text with textLength, so it runs exactly edge to edge
 * at every width whatever font ends up loading (Space Rabbit or the
 * fallback), and fades towards the bottom bar.
 */
function FooterWordmark() {
  return (
    <div aria-hidden className="mt-14 select-none md:mt-20">
      <svg
        viewBox="0 0 1440 196"
        className="block h-auto w-full"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="footer-wordmark-fade" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="0%"
              style={{ stopColor: 'var(--color-cloud)', stopOpacity: 1 }}
            />
            <stop
              offset="65%"
              style={{ stopColor: 'var(--color-cloud)', stopOpacity: 0.85 }}
            />
            <stop
              offset="100%"
              style={{ stopColor: 'var(--color-cloud)', stopOpacity: 0.2 }}
            />
          </linearGradient>
        </defs>
        <text
          x="8"
          y="188"
          textLength="1424"
          lengthAdjust="spacingAndGlyphs"
          fill="url(#footer-wordmark-fade)"
          className="font-display font-bold"
          style={{ fontSize: 252, letterSpacing: '-0.04em' }}
        >
          CODEATLAS
        </text>
      </svg>
    </div>
  );
}
