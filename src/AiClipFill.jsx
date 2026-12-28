import React, { useRef, useState } from 'react';

const API = (import.meta.env.VITE_JARVIS_API_URL || '/api/jarvis').replace(/jarvis\/?$/, 'clipfill');

// Shrink the photo before upload so the AI answers faster. The photo is only read, never saved.
const shrink = async (file) => {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1024 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8).split(',')[1];
};

export default function AiClipFill({ onFill }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef(null);
  const send = async (body) => {
    setBusy(true); setStatus('AI is filling the form…');
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok || !data.fields) throw new Error(data.error || 'No details found');
      setOpen(false); setStatus(''); onFill(data.fields);
    } catch (e) { setStatus(`Could not fill: ${e.message}`); }
    setBusy(false);
  };
  const photo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try { await send({ image: await shrink(file) }); } catch { setStatus('This photo could not be opened'); }
  };
  const voice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return setStatus('Voice input is not supported in this browser');
    const r = new SR();
    r.lang = 'en-IN';
    r.onresult = (e) => send({ text: e.results[0][0].transcript });
    r.onerror = () => setStatus('Could not hear you. Please try again.');
    setStatus('Listening… say the name, quality, FPS, size and link');
    r.start();
  };
  const btn = 'text-xs font-black px-3 py-2 rounded-xl text-white disabled:opacity-50';
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <button type="button" onClick={() => setOpen(!open)} className={`${btn} bg-violet-600`}>✨ Add Clip with AI</button>
      {open && (
        <>
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className={`${btn} bg-zinc-800`}>📷 Photo</button>
          <button type="button" disabled={busy} onClick={voice} className={`${btn} bg-zinc-800`}>🎤 Speak</button>
          <input ref={input} type="file" accept="image/*" hidden onChange={photo} />
          {status && <p className="w-full text-right text-[11px] text-zinc-300">{status}</p>}
        </>
      )}
    </div>
  );
}
