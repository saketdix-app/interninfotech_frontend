// One place for the institute's public details: used by SEO tags, structured data, footer and contact bar.
export const SITE = {
  name: 'INTERNINFOTECH',
  legalName: 'Intern Infotech',
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.interninfotech.com').replace(/\/$/, ''),
  description:
    'Job-oriented IT training in Indore: AWS Cloud, System Engineering, Python, Full Stack, DevOps, AI/ML and Cybersecurity, plus custom training for colleges and companies.',
  phone: '+91 98260 64440',
  phoneHref: 'tel:+919826064440',
  whatsapp: 'https://wa.me/919826064440?text=Hi%20INTERNINFOTECH%2C%20I%20want%20course%20details',
  email: 'contact@interninfotech.com',
  address: {
    street: '404, 4th Floor, Vibrant Business Tower, Geeta Bhavan Square, AB Road',
    city: 'Indore',
    region: 'Madhya Pradesh',
    postalCode: '452001',
    country: 'IN',
  },
  social: {
    instagram: 'https://www.instagram.com/interninfotech1/',
    linkedin: 'https://in.linkedin.com/company/interninfotech',
  },
  // Google Business Profile. Update rating and count by hand when they change (Google has no free live feed).
  google: {
    rating: 4.9,
    reviews: 14,
    asOf: '2026-12-18',
    url: 'https://maps.google.com/?cid=11549312160970078486',
  },
  locale: 'en_IN',
  timeZone: 'Asia/Kolkata',
};

// JSON-LD for the institute as a whole (EducationalOrganization + LocalBusiness).
export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': ['EducationalOrganization', 'LocalBusiness'],
    '@id': `${SITE.url}/#organization`,
    name: SITE.name,
    alternateName: SITE.legalName,
    url: SITE.url,
    logo: `${SITE.url}/logo.png`,
    image: `${SITE.url}/opengraph-image`,
    description: SITE.description,
    telephone: SITE.phone,
    email: SITE.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE.address.street,
      addressLocality: SITE.address.city,
      addressRegion: SITE.address.region,
      postalCode: SITE.address.postalCode,
      addressCountry: SITE.address.country,
    },
    hasMap: SITE.google.url,
    sameAs: Object.values(SITE.social),
  };
}

// Escape "<" so course text can never close the script tag.
export const jsonLdScript = (data) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') });
