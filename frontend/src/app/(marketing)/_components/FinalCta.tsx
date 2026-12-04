import { MapUnfold } from '@/components/ui/AtlasArt';
import { GitHubIcon } from '@/components/ui/BrandIcons';
import { Button } from '@/components/ui/Button';
import { Contours } from '@/components/ui/Contours';
import { githubSignInHref } from '@/lib/site-links';
import { LandingSection } from './LandingSection';
import { SectionHeading } from './SectionHeading';

/**
 * The last stop on the route: the map unfolds into the A. Replaces the
 * Stitch photo band (no photo exists yet; it left an empty gap).
 */
/** `index` numbers its SEC label on pages other than the landing page. */
export function FinalCta({ index = 7 }: { index?: number }) {
  return (
    <LandingSection
      labelledBy="cta-title"
      index={index}
      name="Get started"
      backdrop={
        // Contours on the illustration's side only, clear of the text.
        <Contours
          flip
          className="[mask-image:linear-gradient(to_bottom,transparent_45%,black_75%)] md:[mask-image:linear-gradient(to_right,transparent_35%,black_65%)]"
        />
      }
    >
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-2 md:gap-12">
        <div>
          <SectionHeading id="cta-title">
            Your codebase. <span className="text-lime">Mapped.</span>
          </SectionHeading>
          <p className="mt-4 max-w-[48ch] font-mono text-body-lg text-cloud-muted">
            Connect GitHub and run your first scan.
          </p>
          <Button
            href={githubSignInHref}
            size="lg"
            leadingIcon={<GitHubIcon size={18} />}
            className="mt-8"
          >
            Connect GitHub
          </Button>
        </div>
        <MapUnfold className="mx-auto w-full max-w-md md:max-w-none" />
      </div>
    </LandingSection>
  );
}
