// Shared interface text in one place, so another language (for example Hindi) can be added later
// by adding a dictionary here. Usage: t('nav.courses'). Missing keys fall back to English, then the key.
const en = {
  'nav.courses': 'Courses',
  'nav.companies': 'Companies',
  'nav.colleges': 'Colleges & Universities',
  'nav.individuals': 'Individuals',
  'nav.contact': 'Contact Us',
  'nav.enquire': 'Enquire now',
  'portal.dashboard': 'Dashboard',
  'portal.leads': 'Leads',
  'portal.learn': 'My learning',
  'portal.myExams': 'My exams',
  'portal.exams': 'Exams',
  'portal.myInterviews': 'My interviews',
  'portal.placements': 'Placements',
  'portal.batches': 'Batches',
  'portal.content': 'Study material',
  'portal.students': 'Students',
  'portal.messages': 'Messages',
  'portal.payments': 'Payments',
  'portal.fees': 'Fees & receipts',
  'portal.courses': 'Courses',
  'portal.users': 'Users & approvals',
  'portal.activity': 'Activity log',
  'portal.integrations': 'Integrations',
  'portal.notifications': 'Notifications',
  'portal.settings': 'My settings',
};

const DICTS = { en };
export const LOCALE = 'en';
export const t = (key, locale = LOCALE) => DICTS[locale]?.[key] ?? en[key] ?? key;
