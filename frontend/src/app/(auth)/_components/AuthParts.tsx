import type { ReactNode } from 'react';
import { GitHubIcon, GoogleIcon } from '@/components/ui/BrandIcons';
import { Button } from '@/components/ui/Button';
import { googleSignInHref } from '@/lib/auth';
import { githubSignInHref } from '@/lib/site-links';

export function AuthHeader({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div>
      <h1 className="font-display text-headline-lg font-bold text-cloud md:text-display-md">
        {title}
      </h1>
      {children && (
        <p className="mt-2 font-mono text-body-md text-cloud-muted">
          {children}
        </p>
      )}
    </div>
  );
}

/**
 * GitHub first (the main way in), Google second so existing Google
 * accounts aren't locked out. Both start the backend's OAuth flow.
 */
export function OAuthButtons({
  recommendGitHub = false,
}: {
  recommendGitHub?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Button
        href={githubSignInHref}
        variant="inverse"
        size="lg"
        fullWidth
        leadingIcon={<GitHubIcon size={18} />}
        trailingIcon={
          recommendGitHub ? (
            <span className="ml-1 rounded-full bg-navy-800 px-2 py-0.5 font-lcd text-label-sm text-cloud">
              Recommended
            </span>
          ) : undefined
        }
      >
        Continue with GitHub
      </Button>
      <Button
        href={googleSignInHref}
        variant="secondary"
        size="lg"
        fullWidth
        leadingIcon={<GoogleIcon size={16} />}
      >
        Continue with Google
      </Button>
    </div>
  );
}

export function AuthDivider({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-4" role="presentation">
      <span className="h-px flex-1 bg-navy-500" />
      <span className="font-mono text-body-sm text-cloud-muted">
        {children}
      </span>
      <span className="h-px flex-1 bg-navy-500" />
    </div>
  );
}
