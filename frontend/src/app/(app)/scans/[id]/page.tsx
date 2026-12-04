import type { Metadata } from 'next';
import { ScanProgress } from './_components/ScanProgress';

export const metadata: Metadata = {
  title: 'Scanning',
  robots: { index: false },
};

export default function ScanPage() {
  return <ScanProgress />;
}
