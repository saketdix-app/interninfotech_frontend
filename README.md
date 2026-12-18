# INTERNINFOTECH Platform — Website & Portal

Public website and role-based portal for the INTERNINFOTECH training institute, built with Next.js. It talks to the API in the companion repository **[interninfotech_backend](https://github.com/saketdix-app/interninfotech_backend)**.

![Website home](src/shots/p-site-.png)

## What's inside

### Public website
- Home, course catalogue and a page per course (`/courses`, `/courses/[slug]`), loaded from the API
- **Enquiry forms** for individuals, colleges (`/college-programs`) and companies (`/corporate-training`), plus `/contact`; every enquiry becomes a lead in the CRM
- **Certificate verification** at `/verify` and `/verify/<code>`
- Sign-up (`/signup`) and login (`/login`)

### Portal (`/portal`), by role
| Role | Pages |
|---|---|
| **Student** | Dashboard with courses, batches and balance; *My learning* (video, audio, image and document viewer); *Fees & receipts*; *My exams* and certificates; *My interviews* (placement interviews and results); notifications; settings (email, phone, parent contacts, WhatsApp / email opt-in) |
| **Faculty** | Batches, study material upload and sharing, messages to their batches |
| **Tele caller** | Own leads as a list or drag-and-drop pipeline board, follow-ups, notes, stage changes |
| **Counsellor** | Leads ready for counselling, enroll in one or more courses with a fee plan, add to batches |
| **Sales / Marketing** | All leads, dashboard insights; marketing sees *Integrations* (Meta, WhatsApp, LinkedIn, webhooks) |
| **Accounts** | Students' fees, installments and due dates, record payments, receipts, reminders, upload existing students |
| **Exam coordinator** | Exams, question upload, assignment, scheduling, results |
| **TPO** (Training and Placement Officer) | *Placements*: students ready for placement (certificate + completed batch) appear on their own; schedule interviews for one or many students; mark selected / not selected / cancelled |
| **Admin** | Everything, plus *Users & approvals* (several roles per person), courses, lead and student bulk upload, *Activity log* |

Portal extras: dashboard KPI cards and charts, **Ctrl/Cmd + K** search across students, leads, batches and receipts, side panels with quick actions, sortable tables with saved filters, bulk actions, CSV export, collapsible menu and **dark mode**.

| Admin dashboard | Leads | Student fees |
|---|---|---|
| ![Admin](src/shots/p-admin.png) | ![Leads](src/shots/p-leads.png) | ![Fees](src/shots/p-student-fees.png) |

## Tech stack

- Next.js 16 (App Router, Turbopack), React 19
- Tailwind CSS 4
- Plain JavaScript (no TypeScript), ESLint
- JWT from the backend kept in `localStorage`, sent as a Bearer token

## Folder structure

```
frontend/
├── public/                  logos, icons, page and course photos (public/images)
├── src/
│   ├── app/
│   │   ├── (site)/          public website: home, courses, colleges, companies, contact, verify
│   │   ├── (auth)/          login and sign-up
│   │   ├── portal/          portal pages: dashboard, leads, students, batches, content, learn,
│   │   │                    fees, payments, exams, my-exams, placements, my-interviews, messages, notifications, users,
│   │   │                    integrations, activity, settings
│   │   ├── layout.js        root layout
│   │   └── globals.css      Tailwind and theme (light / dark)
│   ├── components/
│   │   ├── site/            header, footer, hero, course card, enquiry form
│   │   └── portal/          shell, lead board, composer, enroll modal, fee plan, search, charts, UI kit
│   ├── lib/                 API client, auth helpers, courses, CSV, tables, toasts, image map
│   └── shots/               screenshots used in this README
└── .env.example             environment variables
```

## Prerequisites

- Node.js 20.9 or newer (22 recommended)
- The backend API running (see [interninfotech_backend](https://github.com/saketdix-app/interninfotech_backend))

## Setup and running

```bash
git clone https://github.com/saketdix-app/interninfotech_frontend.git
cd interninfotech_frontend
npm install
cp .env.example .env.local     # point both URLs at your API
npm run dev                    # http://localhost:3000
```

Open http://localhost:3000 for the website and http://localhost:3000/login for the portal. Demo accounts are created by the backend's seed script.

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm start` | Serves the production build |
| `npm run lint` | Lints the code |

## Environment variables

| Variable | Used by | Example |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Browser code (portal, forms, certificate check). Built into the bundle at build time. | `https://api.example.com` |
| `API_URL` | Server-side rendering of course pages | `https://api.example.com` (or an internal address) |

Both default to `http://localhost:4000`. No secrets belong in the frontend: anything starting with `NEXT_PUBLIC_` is visible to every visitor.

## Deployment

- **Vercel** (simplest): import the repo, set `NEXT_PUBLIC_API_URL` and `API_URL`, deploy.
- **Own server**: `npm ci && npm run build && npm start` behind Nginx / Caddy with HTTPS, kept running with PM2 or systemd. Set the variables before `npm run build`, since `NEXT_PUBLIC_API_URL` is baked in at build time.
- On the backend, set `FRONTEND_URL` to this site's domain so CORS allows it.

## Photo credits

Page and course photos in `public/images/` are from [Unsplash](https://unsplash.com) under the [Unsplash License](https://unsplash.com/license). Files are mapped to pages in `src/lib/images.js`. `public/students.jpg` is Intern Infotech's own.

| File | Photographer |
|---|---|
| home.jpg | [javier trueba](https://unsplash.com/@javotrueba) |
| courses.jpg | [Annie Spratt](https://unsplash.com/@anniespratt) |
| companies.jpg | [Smartworks Coworking](https://unsplash.com/@smartworkscoworking) |
| colleges.jpg | [Adhitya Sibikumar](https://unsplash.com/@adhitya_2505) |
| individuals.jpg | [Fotos](https://unsplash.com/@fotospk) |
| contact.jpg | [BaljkanN4](https://unsplash.com/@baljkann4) |
| course-system-engineer.jpg, course-devops.jpg | [Taylor Vick](https://unsplash.com/@tvick) |
| course-full-stack.jpg | [Arnold Francisca](https://unsplash.com/@clark_fransa) |
| course-python.jpg | [Mohammad Rahmani](https://unsplash.com/@afgprogrammer) |
| course-ai-ml.jpg | [Igor Omilaev](https://unsplash.com/@omilaev) |
| course-cybersecurity.jpg | [Adi Goldstein](https://unsplash.com/@adigold1) |

## License

Private project of INTERNINFOTECH. All rights reserved.

## UI and UX standards (December 2026 polish)

- **Buttons:** one set in `globals.css`: `btn-primary`, `btn-dark`, `btn-line`, `btn-outline`, `btn-ghost`, `btn-sm`. Filled buttons use `brand-700` (#2566a6) so white text passes WCAG AA; `brand-500` is for accents and bars only. Add `data-loading` to a button to show a spinner while it works.
- **Site details** (phone, address, social links) live in `src/lib/site.js`. Home page proof (Instagram highlights, optional student quotes) lives in `src/lib/proof.js`; add quotes only with the student's consent.
- **SEO:** `app/opengraph-image.js` (share card), `app/sitemap.js`, `app/robots.js`, JSON-LD for the institute (site layout) and each course. Set `NEXT_PUBLIC_SITE_URL` if the domain changes.
- **Phones:** website has a sticky WhatsApp / Call / Enquire bar. Portal has bottom tabs per role, pull-to-refresh (`refreshAll` in `ui.js` reloads every `useApi`), swipeable lead cards (right to call, left to WhatsApp), and modals open as bottom sheets you can drag down to close. Gesture hooks: `src/lib/gestures.js`.
- **Install as an app:** `app/manifest.js` + `public/sw.js` (offline page only, never caches data).
- **Formats:** money in Indian grouping, dates like "18 Dec 2026", times always in IST with the zone shown; CSV exports use `isoDateTime` ("2026-12-18 16:17"). Phone fields use `components/PhoneInput.js` (country code + number, +91 by default).
- **Text for translation:** shared labels in `src/lib/i18n.js` (`t('nav.courses')`).
- **Speed budget:** `budget.json` (LCP under 2.5 s, CLS under 0.1). Web Vitals print to the console in development; set `NEXT_PUBLIC_VITALS_URL` to collect them in production.
- **Motion:** every animation turns off for users who ask for reduced motion.
