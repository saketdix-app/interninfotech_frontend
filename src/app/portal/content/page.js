'use client';
import { useState } from 'react';
import { api, fmtDate, openContent, uploadWithProgress, fileSize } from '@/lib/api';
import { useApi, PageHeader, Loading, Alert, Empty, Modal, Field, withUser } from '@/components/portal/ui';
import { TypeIcon } from '@/components/portal/ContentItem';

const TYPES = [
  ['VIDEO', 'Video', 'Upload MP4 / MOV / WebM, or paste a YouTube link', 'video/*'],
  ['AUDIO', 'Audio', 'MP3, M4A, WAV recordings', 'audio/*'],
  ['IMAGE', 'Image', 'PNG or JPEG (diagrams, slides, notices)', 'image/png,image/jpeg,image/webp'],
  ['FILE', 'Document', 'PDF, PPT, Word, Excel, ZIP', '.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.zip,.txt,.csv'],
  ['LINK', 'Web link', 'Any website or online resource', ''],
  ['NOTE', 'Note', 'Text note or announcement', ''],
];
const TYPE_LABEL = Object.fromEntries(TYPES.map(([v, l]) => [v, l]));

function ContentPage() {
  const { data, error, loading, reload } = useApi('/content');
  const { data: allBatches } = useApi('/batches');
  const { data: storage } = useApi('/content/storage');
  const batches = (allBatches || []).filter((b) => b.isActive);
  const [type, setType] = useState('');
  const [uploading, setUploading] = useState(false);
  const [assigning, setAssigning] = useState(null);
  const [err, setErr] = useState('');

  const del = async (c) => {
    if (!confirm(`Delete "${c.title}"? Students will no longer see it.`)) return;
    try { await api(`/content/${c.id}`, { method: 'DELETE' }); reload(); } catch (e) { setErr(e.message); }
  };

  return (
    <>
      <PageHeader title="Study material" subtitle="Upload videos, audio, images, documents, links and notes, then share them with one or more batches.">
        <button className="btn-primary" onClick={() => setUploading(true)}>+ Upload material</button>
      </PageHeader>
      {storage && !storage.s3 && <div className="mb-4"><Alert tone="warning">Files are being saved on this server because Amazon S3 is not set up yet. Add the AWS keys and bucket to backend/.env to store uploads in S3.</Alert></div>}
      <div className="mb-4 flex flex-wrap gap-1">
        {[['', 'All'], ...TYPES.map(([v, l]) => [v, l])].map(([v, l]) => (
          <button key={l} onClick={() => setType(v)} className={`rounded-full px-3 py-1 text-sm font-medium ${type === v ? 'bg-neutral-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'}`}>{l}</button>
        ))}
      </div>
      <Alert>{error || err}</Alert>
      {loading && !data ? <Loading /> : !data?.length ? <Empty>Nothing uploaded yet.</Empty> : (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>Title</th><th>Type</th><th>Shared with</th><th>Uploaded</th><th></th></tr></thead>
            <tbody>
              {data.filter((c) => !type || c.type === type).map((c) => (
                <tr key={c.id}>
                  <td><div className="flex items-center gap-3"><TypeIcon type={c.type} /><div><p className="font-medium">{c.title}</p>{c.description && <p className="text-xs text-slate-500">{c.description}</p>}</div></div></td>
                  <td>{TYPE_LABEL[c.type]}{c.fileName && <p className="max-w-44 truncate text-xs text-slate-500">{c.fileName}{c.fileSize ? ` · ${fileSize(c.fileSize)}` : ''}</p>}{c.storage === 's3' && <p className="text-xs text-brand-700">Stored in S3</p>}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {c.batches.map((b) => <span key={b.batch.id} className={`badge ${b.batch.isActive ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-500 line-through'}`}>{b.batch.name}</span>)}
                      {!c.batches.length && <span className="text-xs text-amber-600">Not shared</span>}
                    </div>
                  </td>
                  <td className="text-xs text-slate-500">{c.uploadedBy.name}<br />{fmtDate(c.createdAt)}</td>
                  <td className="text-right whitespace-nowrap">
                    {c.filePath && <button className="btn-ghost btn-sm" onClick={() => openContent(c.id).catch((e) => setErr(e.message))}>Open</button>}
                    <button className="btn-ghost btn-sm" onClick={() => setAssigning(c)}>Batches</button>
                    <button className="btn-ghost btn-sm text-red-600" onClick={() => del(c)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {uploading && <UploadForm batches={batches} maxMb={storage?.maxMb || 1024} onClose={() => setUploading(false)} onSaved={() => { setUploading(false); reload(); }} />}
      {assigning && <AssignForm content={assigning} batches={batches} onClose={() => setAssigning(null)} onSaved={() => { setAssigning(null); reload(); }} />}
    </>
  );
}

function BatchPicker({ batches, value, onChange }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  if (!batches.length) return <p className="text-sm text-slate-500">No active batches. Create or activate one under Batches first.</p>;
  return (
    <div className="grid max-h-48 gap-1 overflow-y-auto rounded-lg border border-slate-200 p-2 sm:grid-cols-2">
      {batches.map((b) => (
        <label key={b.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-slate-50">
          <input type="checkbox" checked={value.includes(b.id)} onChange={() => toggle(b.id)} /> {b.name}
        </label>
      ))}
    </div>
  );
}

function UploadForm({ batches, maxMb, onClose, onSaved }) {
  const [f, setF] = useState({ title: '', description: '', type: 'VIDEO', url: '', body: '' });
  const [file, setFile] = useState(null);
  const [batchIds, setBatchIds] = useState([]);
  const [err, setErr] = useState('');
  const [progress, setProgress] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const meta = TYPES.find(([v]) => v === f.type);
  const needsFile = ['AUDIO', 'IMAGE', 'FILE'].includes(f.type);
  const canFile = needsFile || f.type === 'VIDEO';

  function pick(e) {
    const picked = e.target.files[0];
    if (picked && picked.size > maxMb * 1048576) { setErr(`This file is ${fileSize(picked.size)}. The limit is ${maxMb} MB.`); e.target.value = ''; return; }
    setErr(''); setFile(picked || null);
    if (picked && !f.title) setF((x) => ({ ...x, title: picked.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') }));
  }

  async function save(e) {
    e.preventDefault();
    if (f.type === 'VIDEO' && !file && !f.url) return setErr('Upload a video file or paste a video link');
    setErr(''); setProgress(0);
    const form = new FormData();
    Object.entries(f).forEach(([k, v]) => v && form.append(k, v));
    form.append('batchIds', JSON.stringify(batchIds));
    if (file && canFile) form.append('file', file);
    try { await uploadWithProgress('/content', form, setProgress); onSaved(); } catch (e2) { setErr(e2.message); setProgress(null); }
  }

  return (
    <Modal open onClose={progress === null ? onClose : () => {}} title="Upload study material" wide>
      <form onSubmit={save} className="space-y-4">
        <div>
          <span className="label">What are you adding?</span>
          <div className="grid gap-2 sm:grid-cols-3">
            {TYPES.map(([v, l, hint]) => (
              <button type="button" key={v} onClick={() => { setF({ ...f, type: v }); setFile(null); }}
                className={`flex items-start gap-2 rounded-md border p-3 text-left text-sm transition ${f.type === v ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500' : 'border-slate-200 hover:border-slate-300'}`}>
                <TypeIcon type={v} />
                <span><span className="block font-semibold text-neutral-950">{l}</span><span className="block text-xs text-slate-500">{hint}</span></span>
              </button>
            ))}
          </div>
        </div>
        {canFile && (
          <Field label={`${f.type === 'VIDEO' ? 'Video file' : 'File'} (max ${maxMb >= 1024 ? `${maxMb / 1024} GB` : `${maxMb} MB`})`}>
            <input className="input" type="file" accept={meta[3] || undefined} required={needsFile} onChange={pick} />
          </Field>
        )}
        {file && f.type === 'IMAGE' && (
          // eslint-disable-next-line @next/next/no-img-element -- local preview of the picked file
          <img src={URL.createObjectURL(file)} alt="Preview" className="max-h-48 rounded-md border border-slate-200" />
        )}
        {f.type === 'VIDEO' && !file && <Field label="…or a video link"><input className="input" type="url" value={f.url} onChange={set('url')} placeholder="https://www.youtube.com/watch?v=..." /></Field>}
        {f.type === 'LINK' && <Field label="Link"><input className="input" type="url" required value={f.url} onChange={set('url')} placeholder="https://" /></Field>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title"><input className="input" required value={f.title} onChange={set('title')} /></Field>
          <Field label="Short description"><input className="input" value={f.description} onChange={set('description')} /></Field>
        </div>
        {f.type === 'NOTE' && <Field label="Note"><textarea className="input" rows={5} required value={f.body} onChange={set('body')} /></Field>}
        <div>
          <span className="label">Share with batches</span>
          <BatchPicker batches={batches} value={batchIds} onChange={setBatchIds} />
          <p className="mt-1 text-xs text-slate-500">Students in these batches are notified in the portal, and by email and WhatsApp if they have turned those on.</p>
        </div>
        {progress !== null && (
          <div>
            <div className="flex justify-between text-xs text-slate-500"><span>{progress < 100 ? 'Uploading…' : 'Saving to storage…'}</span><span>{progress}%</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} /></div>
          </div>
        )}
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose} disabled={progress !== null}>Cancel</button>
          <button className="btn-primary" disabled={progress !== null}>{progress !== null ? 'Uploading…' : 'Upload'}</button>
        </div>
      </form>
    </Modal>
  );
}

function AssignForm({ content, batches, onClose, onSaved }) {
  const [batchIds, setBatchIds] = useState(content.batches.map((b) => b.batch.id));
  const [err, setErr] = useState('');
  const save = async () => {
    try { await api(`/content/${content.id}/batches`, { method: 'PUT', body: { batchIds } }); onSaved(); } catch (e) { setErr(e.message); }
  };
  return (
    <Modal open onClose={onClose} title={`Share "${content.title}"`}>
      <BatchPicker batches={batches} value={batchIds} onChange={setBatchIds} />
      <Alert>{err}</Alert>
      <div className="mt-4 flex justify-end gap-2">
        <button className="btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn-primary" onClick={save}>Save</button>
      </div>
    </Modal>
  );
}

export default withUser(ContentPage);
