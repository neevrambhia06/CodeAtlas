import type { Metadata } from 'next';
import { Badge } from '@/components/ui/Badge';
import { GitHubIcon } from '@/components/ui/BrandIcons';
import { Button } from '@/components/ui/Button';
import { CapabilityTag } from '@/components/ui/CapabilityTag';
import { Card } from '@/components/ui/Card';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { FindingRow } from '@/components/ui/FindingRow';
import { ScoreRing } from '@/components/ui/ScoreRing';
import { demoReport } from '@/lib/demo-report';
import { flags } from '@/lib/flags';
import { githubSignInHref } from '@/lib/site-links';

export const metadata: Metadata = {
  title: 'Sample report',
  description: `A sample CodeAtlas report for ${demoReport.repo}: capabilities, security flaws and missing logic.`,
  alternates: { canonical: '/demo' },
};

/** Static sample report. Same data as the landing preview; no backend calls. */
export default function DemoReportPage() {
  return (
    <div className="container-page pt-32 pb-24 md:pt-40 md:pb-32">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <Badge tone="info" size="sm">
            Sample report
          </Badge>
          <h1 className="mt-4 font-display text-display-md font-bold break-all text-cloud md:text-display-lg">
            {demoReport.repo}
          </h1>
          <p className="mt-3 font-mono text-body-md text-cloud-muted">
            Branch {demoReport.branch}, written in{' '}
            {demoReport.languages.join(' and ')}. Made-up code, real report
            format.
          </p>
        </div>
        {flags.scores && (
          <ScoreRing
            value={demoReport.scores.overall}
            label="Overall health"
            size="md"
            highlight
          />
        )}
      </div>

      <section aria-labelledby="capabilities-title" className="mt-14">
        <h2
          id="capabilities-title"
          className="font-display text-headline-lg font-bold text-cloud"
        >
          Capabilities
        </h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {demoReport.capabilities.map((capability) => (
            <li key={capability.name}>
              <CapabilityTag {...capability} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="findings-title" className="mt-14">
        <h2
          id="findings-title"
          className="font-display text-headline-lg font-bold text-cloud"
        >
          Findings
        </h2>
        <ul className="mt-5 flex flex-col gap-4">
          {demoReport.findings.map((finding) => (
            <li key={finding.id}>
              <Card className="flex flex-col gap-4">
                <FindingRow {...finding} />
                <p className="max-w-[72ch] font-mono text-body-md text-cloud-muted">
                  {finding.description}
                </p>
                {finding.snippet && (
                  <CodeBlock
                    code={finding.snippet.code}
                    startLine={finding.snippet.startLine}
                    highlight={{ [finding.snippet.highlightLine]: 'critical' }}
                    filename={`${finding.file}:${finding.line}`}
                  />
                )}
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-16 flex flex-col items-start gap-4 rounded-card border border-navy-500 bg-navy-700 p-6 md:flex-row md:items-center md:justify-between md:p-8">
        <p className="font-display text-headline-md font-bold text-cloud">
          Run this on your own code.
        </p>
        <Button href={githubSignInHref} leadingIcon={<GitHubIcon size={16} />}>
          Connect GitHub
        </Button>
      </div>
    </div>
  );
}
