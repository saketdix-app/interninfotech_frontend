import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Share card shown when a link is posted on WhatsApp, LinkedIn, X or Facebook.
export const alt = 'INTERNINFOTECH: job-ready IT training in Indore';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const logo = await readFile(join(process.cwd(), 'public/logo-on-dark.png'));
  const logoSrc = `data:image/png;base64,${logo.toString('base64')}`;
  const tracks = ['AWS Cloud', 'DevOps', 'Full Stack', 'Python', 'AI / ML', 'Cybersecurity'];
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0b0f14', color: '#fff', padding: '64px 72px' }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img src={logoSrc} width={381} height={60} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05, letterSpacing: -2, maxWidth: 980 }}>We turn learners into job-ready IT professionals.</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 36 }}>
            {tracks.map((t) => (
              <div key={t} style={{ display: 'flex', fontSize: 26, padding: '8px 18px', borderRadius: 999, background: '#16314c', color: '#b5d5f5' }}>{t}</div>
            ))}
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 26, color: '#9aa6b4' }}>
          <span>Classroom training · Indore, India</span>
          <span style={{ color: '#4998e3' }}>interninfotech.com</span>
        </div>
      </div>
    ),
    size,
  );
}
