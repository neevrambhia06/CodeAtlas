import { MessageCircleQuestion } from 'lucide-react';
import { AtlasA } from '@/components/ui/AtlasArt';
import { GitHubIcon } from '@/components/ui/BrandIcons';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FaqList } from '@/components/ui/FaqList';
import { languageList, maxSnippetChars } from '@/lib/product-facts';
import { socialLinks } from '@/lib/site-links';
import { LandingSection } from './LandingSection';
import { SectionHeading } from './SectionHeading';

// Answers describe what the product does today (checked against the backend).
const faqs = [
  {
    q: 'Is my code stored?',
    a: `No. Your source is deleted as soon as it has been parsed. A report keeps its findings and short evidence snippets (up to ${maxSnippetChars} characters each), so you can see why each finding was flagged.`,
  },
  {
    q: 'Which languages?',
    a: `${languageList}. SQL and schema files are read too, to map your data layer.`,
  },
  {
    q: 'Private repos?',
    a: 'Yes: upload the repository as a ZIP and it is scanned like any other, then deleted after parsing. Picking private repos straight from GitHub isn’t available yet.',
  },
  {
    q: 'How accurate is it?',
    a: 'Every finding comes with its evidence (the file, the line and the reasoning) and a confidence level of high, medium or low. Treat it as a careful first review and check the evidence before you act on it.',
  },
  {
    q: 'Can my team use it?',
    a: 'Each account has its own workspace today. Shared team workspaces with invites aren’t available yet.',
  },
];

// Questions go to the public repo's issues: the one contact channel that exists today.
const askHref = `${socialLinks[0].href}/issues`;

export function Faq() {
  return (
    <LandingSection
      id="faq"
      labelledBy="faq-title"
      index={6}
      name="FAQ"
      tone="deep"
    >
      <div className="grid grid-cols-1 gap-8 md:grid-cols-[1fr_2fr] md:gap-12">
        <SectionHeading id="faq-title">FAQ.</SectionHeading>

        <div className="md:row-span-2">
          <FaqList items={faqs} name="faq" />
        </div>

        {/* After the answers on phones; under the heading on wider screens. */}
        <div className="flex flex-col gap-8 md:col-start-1 md:row-start-2">
          <div className="relative">
            <span
              aria-hidden
              className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-radial from-navy-600 to-transparent to-70%"
            />
            <Card padding="md" className="flex flex-col items-start gap-4">
              <MessageCircleQuestion
                size={20}
                aria-hidden
                className="text-cloud-muted"
              />
              <div>
                <h3 className="font-lcd text-label-lg text-cloud">
                  Still have questions?
                </h3>
                <p className="mt-1.5 font-mono text-body-sm text-cloud-muted">
                  Ask on GitHub and we’ll answer there, in the open.
                </p>
              </div>
              <Button
                href={askHref}
                variant="secondary"
                leadingIcon={<GitHubIcon size={16} />}
              >
                Ask on GitHub
              </Button>
            </Card>
          </div>
          <AtlasA className="mx-auto hidden w-full max-w-64 md:block" />
        </div>
      </div>
    </LandingSection>
  );
}
