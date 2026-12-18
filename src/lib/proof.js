// Proof shown on the home page. Everything here is real and links to where it was published.
// Add new highlights at the top. Add student quotes only with the student's consent.
import { SITE } from './site';

export const HIGHLIGHTS = [
  { tag: 'College workshop', date: '2026-12-15', title: 'Workshop completed at Dhamnod College', text: 'A hands-on IT session with students, run together with the college.', href: 'https://www.instagram.com/interninfotech1/reel/Dg9-sjGImiR/' },
  { tag: 'Placement', date: '2026-10-30', title: 'Another student placed', text: 'From learning skills to building a career: one more of our students got the job.', href: 'https://www.instagram.com/interninfotech1/p/DfJcESjIdBt/' },
  { tag: 'Free workshop', date: '2026-12-14', title: 'Online Ethical Hacking workshop', text: 'A free introduction to cybersecurity taught by industry trainers.', href: 'https://www.instagram.com/interninfotech1/p/Dg9QXaKTLF8/' },
  { tag: 'Campus life', date: '2026-11-09', title: 'Diwali at our Indore centre', text: 'Students and trainers celebrating together at the institute.', href: 'https://www.instagram.com/interninfotech1/p/DfjMP00iPoS/' },
];

// Story highlight albums on Instagram, shown as quick links.
export const ALBUMS = ['Mock interviews', 'Industry visits', 'College workshops', 'Classes', 'Students', 'Celebrations'];

// Student quotes: [{ quote, name, role }] Leave empty until students agree to be quoted; the block hides itself.
export const QUOTES = [];

export const SOCIAL = [
  { key: 'instagram', label: 'Instagram', handle: '@interninfotech1', href: SITE.social.instagram, text: 'Classes, workshops, placements and campus life.' },
  { key: 'linkedin', label: 'LinkedIn', handle: 'INTERN INFOTECH', href: SITE.social.linkedin, text: 'Company news, hiring and training updates.' },
];
