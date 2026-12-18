import { SITE } from '@/lib/site';

// robots.txt: index the public website, keep the portal and sign-in pages out of search results.
export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/portal', '/login', '/signup'] }],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
