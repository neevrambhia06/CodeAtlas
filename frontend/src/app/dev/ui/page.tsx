import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Showcase } from './Showcase';

export const metadata: Metadata = {
  title: 'Component library | CodeAtlas',
  robots: { index: false, follow: false },
};

/** Dev-only showcase of components/ui. 404s in production builds. */
export default function DevUiPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <Showcase />;
}
