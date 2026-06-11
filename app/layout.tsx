import type { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/components/theme';

export const metadata: Metadata = {
  title: 'SiteLens — AI Website Intelligence & Deep Audit',
  description:
    'Crawl any website and get a deep audit: SEO, performance, accessibility, security, technologies, Shopify analysis, and AI recommendations.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
