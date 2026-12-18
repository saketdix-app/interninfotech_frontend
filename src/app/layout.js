import { Inter, Manrope } from 'next/font/google';
import { SITE } from '@/lib/site';
import ServiceWorker from '@/components/ServiceWorker';
import WebVitals from '@/components/WebVitals';
import './globals.css';

// Inter for body text and UI, Manrope for headings. Latin subset only, swapped in without blocking text.
const inter = Inter({ variable: '--font-inter', subsets: ['latin'], display: 'swap' });
const manrope = Manrope({ variable: '--font-manrope', subsets: ['latin'], weight: ['600', '700', '800'], display: 'swap' });

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: 'INTERNINFOTECH | IT Training Institute in Indore',
    template: '%s | INTERNINFOTECH',
  },
  description: SITE.description,
  applicationName: SITE.name,
  alternates: { canonical: '/', languages: { 'en-IN': '/' } },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    locale: SITE.locale,
    url: '/',
    title: 'INTERNINFOTECH | IT Training Institute in Indore',
    description: SITE.description,
  },
  twitter: { card: 'summary_large_image', title: 'INTERNINFOTECH | IT Training Institute in Indore', description: SITE.description },
  appleWebApp: { capable: true, title: 'InternInfotech', statusBarStyle: 'black-translucent' },
  formatDetection: { telephone: false },
};

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0b0f14' },
    { media: '(prefers-color-scheme: dark)', color: '#0b0f14' },
  ],
  viewportFit: 'cover',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${manrope.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="skip-link">Skip to content</a>
        {children}
        <ServiceWorker />
        <WebVitals />
      </body>
    </html>
  );
}
