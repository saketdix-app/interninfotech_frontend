'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useApi, Modal, Field, Alert } from '@/components/portal/ui';

const CHANNELS = [['WHATSAPP', 'WhatsApp'], ['EMAIL', 'Email'], ['PORTAL', 'Portal notification']];

// Message students by WhatsApp, email and/or the portal. Pass studentIds to message a picked list.
export default function Composer({ studentIds, onClose, onSent }) {
  const picked = studentIds?.length ? studentIds : null;
  const [audience, setAudience] = useState(picked ? 'SELECTED' : 'ALL');
  const [batchIds, setBatchIds] = useState([]);
  const [channels, setChannels] = useState(['WHATSAPP', 'EMAIL', 'PORTAL']);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [reach, setReach] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: batches } = useApi('/batches?active=1');

  useEffect(() => {
    if (audience === 'BATCHES' && !batchIds.length) { setReach(null); return; }
    const t = setTimeout(() => {
      api('/broadcasts/preview', { method: 'POST', body: { audience, batchIds, studentIds: picked || [] } }).then(setReach, () => setReach(null));
    }, 250);
    return () => clearTimeout(t);
  }, [audience, batchIds, picked]);

  const toggle = (list, set, v) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function send(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      const b = await api('/broadcasts', { method: 'POST', body: { audience, batchIds, studentIds: picked || [], channels, subject, message } });
      onSent?.(b);
    } catch (e2) { setErr(e2.message); setBusy(false); }
  }

  return (
    <Modal open onClose={onClose} title="Send a message to students" wide>
      <form onSubmit={send} className="space-y-4">
        <div>
          <span className="label">Send to</span>
          <div className="flex flex-wrap gap-2">
            {[...(picked ? [['SELECTED', `${picked.length} selected student${picked.length > 1 ? 's' : ''}`]] : []), ['ALL', 'All active students'], ['BATCHES', 'Students in batches']].map(([v, l]) => (
              <label key={v} className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${audience === v ? 'border-brand-500 bg-brand-50' : 'border-slate-200'}`}>
                <input type="radio" name="aud" checked={audience === v} onChange={() => setAudience(v)} /> {l}
              </label>
            ))}
          </div>
          {audience === 'BATCHES' && (
            <div className="mt-2 grid max-h-40 gap-1 overflow-y-auto rounded-lg border border-slate-200 p-2 sm:grid-cols-2">
              {(batches || []).map((b) => (
                <label key={b.id} className="flex items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-slate-50">
                  <input type="checkbox" checked={batchIds.includes(b.id)} onChange={() => toggle(batchIds, setBatchIds, b.id)} /> {b.name} <span className="text-xs text-slate-400">({b._count.students})</span>
                </label>
              ))}
              {!batches?.length && <p className="p-2 text-sm text-slate-400">No active batches.</p>}
            </div>
          )}
        </div>
        <div>
          <span className="label">Send by</span>
          <div className="flex flex-wrap gap-4">
            {CHANNELS.map(([v, l]) => (
              <label key={v} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={channels.includes(v)} onChange={() => toggle(channels, setChannels, v)} /> {l}</label>
            ))}
          </div>
          {reach && (
            <p className="mt-2 text-xs text-slate-500">
              {reach.recipients} student{reach.recipients === 1 ? '' : 's'}.
              {channels.includes('WHATSAPP') && ` WhatsApp reaches ${reach.whatsapp} (only students who turned WhatsApp on).`}
              {channels.includes('EMAIL') && ` Email reaches ${reach.email}.`}
            </p>
          )}
        </div>
        <Field label="Subject"><input className="input" required maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Class rescheduled to 11 AM" /></Field>
        <Field label="Message">
          <textarea className="input" required rows={5} maxLength={3000} value={message} onChange={(e) => setMessage(e.target.value)} />
          <span className="mt-1 block text-right text-xs text-slate-400">{message.length}/3000</span>
        </Field>
        <Alert>{err}</Alert>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy || !channels.length || (reach && reach.recipients === 0)}>{busy ? 'Sending…' : `Send${reach ? ` to ${reach.recipients}` : ''}`}</button>
        </div>
      </form>
    </Modal>
  );
}
