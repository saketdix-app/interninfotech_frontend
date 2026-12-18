import { Suspense, ViewTransition } from 'react';
import Header from '@/components/site/Header';
import Footer from '@/components/site/Footer';
import ContactBar from '@/components/site/ContactBar';
import { organizationJsonLd, jsonLdScript } from '@/lib/site';

export default function SiteLayout({ children }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(organizationJsonLd())} />
      <Suspense fallback={<div className="h-20 bg-neutral-950 lg:h-24" />}>
        <Header />
      </Suspense>
      <main id="main" className="flex-1"><ViewTransition name="page">{children}</ViewTransition></main>
      {/* Space so the phone contact bar never covers the footer. */}
      <div className="h-[calc(64px+env(safe-area-inset-bottom))] bg-neutral-950 md:hidden" aria-hidden="true" />
      <Footer />
      <ContactBar />
    </>
  );
}
