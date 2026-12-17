import { Inter, Manrope } from 'next/font/google';
import './globals.css';

// Inter for body text and UI, Manrope for headings.
const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });
const manrope = Manrope({ variable: '--font-manrope', subsets: ['latin'], weight: ['500', '600', '700', '800'] });

export const metadata = {
  title: {
    default: 'INTERNINFOTECH | IT Training Institute in Indore',
    template: '%s | INTERNINFOTECH',
  },
  description:
    'Job-oriented IT training in Indore: AWS Cloud, System Engineering, Python, Full Stack, DevOps, AI/ML and Cybersecurity, plus custom training for colleges and companies.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} ${manrope.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
