import type { Metadata } from 'next';
import { LegalPage } from '@/components/content/LegalPage';

export const metadata: Metadata = {
  title: 'Privacy policy',
  description:
    'What CodeAtlas collects when you sign in and scan code, why, who else sees it, and how long it’s kept.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return <LegalPage slug="privacy" />;
}
