import type { Metadata } from 'next';
import { Space_Grotesk, Manrope, DM_Sans } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import ClickSparkProvider from '@/components/ClickSparkProvider';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CodeAtlas | AI Software Reasoning Engine',
  description: 'Uncover the business logic in your code. Architecture mapping, capability discovery, user journeys, and logic gap detection.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.theme === 'dark' || (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${manrope.variable} ${dmSans.variable} font-body bg-bgbase text-textmain antialiased min-h-screen selection:bg-primary/20 selection:text-primary transition-colors duration-200`}
        suppressHydrationWarning
      >
        <ClickSparkProvider>
          <Navbar />
          {children}
        </ClickSparkProvider>
      </body>
    </html>
  );
}
