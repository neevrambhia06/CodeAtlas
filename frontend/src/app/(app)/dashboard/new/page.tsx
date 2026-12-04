import type { Metadata } from 'next';
import { PasteRepoUrl } from './_components/PasteRepoUrl';
import { RecentReports } from './_components/RecentReports';
import { RepoPicker } from './_components/RepoPicker';
import { flags } from '@/lib/flags';

export const metadata: Metadata = {
  title: 'Pick a repository',
};

export default function PickRepoPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <header className="max-w-3xl">
        <h1 className="font-display text-display-md font-bold text-balance text-cloud md:text-display-lg">
          Pick a project. We’ll read every line.
        </h1>
        <p className="mt-4 max-w-[62ch] font-mono text-body-md text-cloud-muted md:text-body-lg">
          Choose a repository and CodeAtlas maps its capabilities, security
          flaws and missing logic, each pinned to a file and line.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
        {/* Until GitHub listing ships, pasting a URL is the way in: put it first on phones (and in tab order). */}
        {flags.githubRepos && <RepoPicker />}
        <aside
          className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-1"
          aria-label={
            flags.githubRepos ? 'Other ways to start' : 'Start a scan'
          }
        >
          <PasteRepoUrl />
          <RecentReports />
        </aside>
        {!flags.githubRepos && (
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <RepoPicker />
          </div>
        )}
      </div>
    </div>
  );
}
