// Web app manifest: lets students and staff add the portal to their phone's home screen.
export default function manifest() {
  return {
    name: 'INTERNINFOTECH Portal',
    short_name: 'InternInfotech',
    description: 'Study material, exams, fees and leads for INTERNINFOTECH students and staff.',
    id: '/portal',
    start_url: '/portal',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0b0f14',
    theme_color: '#0b0f14',
    lang: 'en-IN',
    categories: ['education', 'productivity'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'My learning', url: '/portal/learn' },
      { name: 'Fees & receipts', url: '/portal/fees' },
      { name: 'Leads', url: '/portal/leads' },
    ],
  };
}
