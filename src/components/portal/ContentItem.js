'use client';
import { useState } from 'react';
import { contentUrl, openContent, fmtDate, fileSize } from '@/lib/api';

const ICON = { VIDEO: '▶', AUDIO: '♪', IMAGE: '▣', FILE: '⎙', LINK: '↗', NOTE: '✎' };
const LABEL = { VIDEO: 'Video', AUDIO: 'Audio', IMAGE: 'Image', FILE: 'File', LINK: 'Link', NOTE: 'Note' };

export function TypeIcon({ type }) {
  return <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-base text-brand-700" aria-hidden>{ICON[type] || '•'}</span>;
}

const isEmbeddableVideo = (url) => /youtube\.com|youtu\.be|vimeo\.com/.test(url || '');
const embedUrl = (url) => {
  const yt = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  return vm ? `https://player.vimeo.com/video/${vm[1]}` : url;
};

// One piece of study material: plays video/audio and shows images right in the page.
export default function ContentItem({ c, onError, meta, actions }) {
  const [media, setMedia] = useState(null);
  const [busy, setBusy] = useState(false);
  const playable = c.filePath && ['VIDEO', 'AUDIO', 'IMAGE'].includes(c.type);

  async function toggle() {
    if (media) return setMedia(null);
    setBusy(true);
    try { setMedia(await contentUrl(c.id)); } catch (e) { onError?.(e.message); } finally { setBusy(false); }
  }

  return (
    <li className="p-4">
      <div className="flex items-start gap-3">
        <TypeIcon type={c.type} />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-neutral-950">{c.title}</p>
          <p className="text-xs text-slate-500">
            {LABEL[c.type]}{c.fileSize ? ` · ${fileSize(c.fileSize)}` : ''}{meta ? ` · ${meta}` : ` · ${fmtDate(c.createdAt)}`}
          </p>
          {c.description && <p className="mt-1 text-sm text-slate-600">{c.description}</p>}
          {c.type === 'NOTE' && c.body && <p className="mt-2 rounded-md bg-slate-50 p-3 text-sm whitespace-pre-wrap text-slate-700">{c.body}</p>}
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-1">
          {playable && <button className="btn-outline btn-sm" disabled={busy} data-loading={busy || undefined} onClick={toggle}>{media ? 'Close' : busy ? 'Loading…' : c.type === 'IMAGE' ? 'View' : 'Play'}</button>}
          {c.filePath && <button className="btn-ghost btn-sm" onClick={() => openContent(c.id, { download: playable }).catch((e) => onError?.(e.message))}>{playable ? 'Download' : 'Open'}</button>}
          {c.url && <a className="btn-ghost btn-sm" href={c.url} target="_blank" rel="noreferrer">Open link</a>}
          {actions}
        </div>
      </div>
      {media && (
        <div className="mt-3 overflow-hidden rounded-md bg-neutral-950">
          {c.type === 'VIDEO' && <video src={media.url} controls controlsList="nodownload" className="max-h-[70vh] w-full" />}
          {c.type === 'AUDIO' && <audio src={media.url} controls className="w-full bg-white" />}
          {/* eslint-disable-next-line @next/next/no-img-element -- signed, short-lived URL */}
          {c.type === 'IMAGE' && <img src={media.url} alt={c.title} className="mx-auto max-h-[70vh] w-auto bg-white" />}
        </div>
      )}
      {!c.filePath && c.type === 'VIDEO' && isEmbeddableVideo(c.url) && (
        <div className="mt-3 aspect-video overflow-hidden rounded-md bg-neutral-950">
          <iframe src={embedUrl(c.url)} title={c.title} className="h-full w-full" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
        </div>
      )}
    </li>
  );
}
