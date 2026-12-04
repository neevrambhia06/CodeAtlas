import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, ShieldAlert } from 'lucide-react';
import { FooterArt } from '@/components/ui/AtlasArt';
import { Card } from '@/components/ui/Card';
import { Contours } from '@/components/ui/Contours';
import { TerminalCard } from '@/components/ui/TerminalCard';
import { cn, focusRing } from '@/lib/cn';
import { securityEmail } from '@/lib/site-links';
import { FinalCta } from '../_components/FinalCta';
import { LandingSection } from '../_components/LandingSection';
import { PageHero } from '../_components/PageHero';
import { SectionHeading } from '../_components/SectionHeading';
import { ContactForm } from './_components/ContactForm';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Questions about CodeAtlas, help with a scan, or a security report: send us a message.',
  alternates: { canonical: '/contact' },
};

const link = cn(
  'rounded-sm text-cloud underline decoration-lime/60 underline-offset-4 ui-hover:decoration-lime',
  focusRing
);

export default function ContactPage() {
  return (
    <>
      <PageHero
        name="Contact"
        title="Get in touch."
        lede="Questions, help with a scan, or a security report. A person reads every message."
        visual={
          <TerminalCard
            title="POST /contact"
            className="md:ml-auto md:max-w-lg"
            lines={[
              { text: '$ curl -X POST /contact \\', tone: 'prompt' },
              { text: '    -d topic=support \\', tone: 'muted' },
              {
                text: '    -d message="Scan stuck on reading files"',
                tone: 'muted',
              },
              { text: '202 Accepted', tone: 'good' },
              { text: '{ "received": true }', tone: 'cloud' },
            ]}
          />
        }
      />

      <LandingSection
        labelledBy="form-title"
        index={1}
        name="Message"
        tone="deep"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
          <div className="min-w-0">
            <SectionHeading id="form-title">Send a message.</SectionHeading>
            <div className="mt-8">
              <ContactForm />
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <Card padding="none" className="relative overflow-hidden">
              <div
                aria-hidden
                className="relative h-40 border-b border-navy-500 bg-navy-900"
              >
                <Contours className="[mask-image:radial-gradient(circle_at_50%_55%,black_20%,transparent_75%)]" />
                <FooterArt
                  label="Contact"
                  className="absolute top-1/2 left-1/2 w-36 -translate-x-1/2 -translate-y-1/2"
                />
              </div>
              <div className="flex gap-3 p-5">
                <Clock
                  size={18}
                  aria-hidden
                  className="mt-0.5 shrink-0 text-cloud"
                />
                <div>
                  <h2 className="font-lcd text-label-md text-cloud">
                    Response time
                  </h2>
                  <p className="mt-1.5 font-mono text-body-md text-cloud-muted">
                    We aim to reply within two working days. Security reports
                    are read first.
                  </p>
                </div>
              </div>
            </Card>

            <Card padding="none">
              <div className="flex gap-3 p-5">
                <ShieldAlert
                  size={18}
                  aria-hidden
                  className="mt-0.5 shrink-0 text-cloud"
                />
                <div>
                  <h2 className="font-lcd text-label-md text-cloud">
                    Found a security problem?
                  </h2>
                  {securityEmail ? (
                    <p className="mt-1.5 font-mono text-body-md text-cloud-muted">
                      Email{' '}
                      <a href={`mailto:${securityEmail}`} className={link}>
                        {securityEmail}
                      </a>
                      . Please don’t test against other people’s data.
                    </p>
                  ) : (
                    <p className="mt-1.5 font-mono text-body-md text-cloud-muted">
                      Use this form and choose{' '}
                      <strong className="text-cloud">Security report</strong>. A
                      dedicated address for disclosures is on its way.
                    </p>
                  )}
                </div>
              </div>
            </Card>

            <p className="px-1 font-mono text-body-sm text-cloud-muted">
              Looking for how something works? Try the{' '}
              <Link href="/docs" className={link}>
                docs
              </Link>{' '}
              first.
            </p>
          </div>
        </div>
      </LandingSection>

      <FinalCta index={2} />
    </>
  );
}
