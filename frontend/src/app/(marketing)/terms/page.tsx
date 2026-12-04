import type { Metadata } from 'next';
import { LegalPage } from '@/components/content/LegalPage';

export const metadata: Metadata = {
  title: 'Terms of service',
  description:
    'The rules for using CodeAtlas: your account, the code you scan, and what reports can and can’t promise.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return <LegalPage slug="terms" />;
}
