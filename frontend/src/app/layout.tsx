import type { Metadata } from 'next';
import { Space_Grotesk, VT323, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import ClickSparkProvider from '@/components/ClickSparkProvider';
import { RouteFocus } from '@/components/layouts/RouteFocus';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

// Fallback for "LCD Font" (labels, buttons, numbers) until the licensed file lands.
const vt323 = VT323({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-vt323',
  display: 'swap',
});

// Body and code.
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  ),
  title: {
    default: 'CodeAtlas | AI Software Reasoning Engine',
    template: '%s | CodeAtlas',
  },
  description:
    'Uncover the business logic in your code. Architecture mapping, capability discovery, user journeys, and logic gap detection.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      // Dark-only (docs/ui-redesign-plan.md). `dark` keeps not-yet-restyled
      // pages on their dark palette, which globals.css maps onto the navy tokens.
      className={`dark ${spaceGrotesk.variable} ${vt323.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className={`font-body bg-navy-800 text-cloud antialiased min-h-screen selection:bg-lime selection:text-on-lime`}
        suppressHydrationWarning
      >
        <RouteFocus />
        <ClickSparkProvider>{children}</ClickSparkProvider>
      </body>
    </html>
  );
}
