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

const QUESTIONS = [
  ['title', 'What is the clip name?'],
  ['resolution', 'What is the quality?'],
  ['fps', 'What is the F P S?'],
  ['mood', 'What goes in the head track box?'],
  ['duration', 'What is the duration?'],
  ['size', 'What is the file size?'],
  ['url', 'What is the download link? You can paste it.'],
];

export default function AiClipFill({ onFill, label = '✨ Add Clip with AI', keys }) {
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
  const [step, setStep] = useState(-1);
  const [answer, setAnswer] = useState('');
  const list = keys ? QUESTIONS.filter((q) => keys.includes(q[0])) : QUESTIONS;
  const data = useRef({});
  const rec = useRef(null);
  const listen = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return setStatus('Voice is not supported here. Please type your answers.');
    try { rec.current?.abort(); } catch {}
    const r = new SR();
    rec.current = r;
    r.lang = 'en-IN';
    r.onresult = (e) => { setAnswer(e.results[0][0].transcript); setStatus('Check the answer, then tap Next'); };
    r.onerror = () => setStatus('I did not catch that. Tap the mic or type.');
    setStatus('Listening…');
    r.start();
  };
  const ask = (n) => {
    setStep(n); setAnswer(''); setStatus('');
    const synth = window.speechSynthesis;
    if (!synth) return listen();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(list[n][1]);
    u.onend = listen;
    synth.speak(u);
  };
  const stop = () => { try { rec.current?.abort(); } catch {} window.speechSynthesis?.cancel(); };
  const next = () => {
    stop();
    const key = list[step][0];
    let value = answer.trim().replace(/[.]$/, '');
    if (value && !/^skip$/i.test(value)) data.current[key] = key === 'url' ? value.replace(/\s+/g, '') : value.toUpperCase();
    if (step + 1 < list.length) return ask(step + 1);
    setStep(-1); setOpen(false); setStatus(''); onFill(data.current);
  };
  const voice = () => { data.current = {}; ask(0); };
  const btn = 'text-xs font-black px-3 py-2 rounded-xl text-white disabled:opacity-50';
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5">
      <button type="button" onClick={() => setOpen(!open)} className={`${btn} bg-violet-600`}>{label}</button>
      {open && (
        <>
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className={`${btn} bg-zinc-800`}>📷 Photo</button>
          <button type="button" disabled={busy} onClick={voice} className={`${btn} bg-zinc-800`}>🎤 Speak</button>
          <input ref={input} type="file" accept="image/*" hidden onChange={photo} />
          {step >= 0 && (
            <div className="w-full rounded-2xl border border-violet-500/50 bg-zinc-950 p-3 space-y-2">
              <p className="text-xs font-black text-white">{step + 1}/{list.length}: {list[step][1]}</p>
              <input value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Speak, type, or leave empty to skip" className="w-full bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white" />
              <div className="flex justify-end gap-1.5">
                <button type="button" onClick={() => { stop(); setStep(-1); setStatus(''); }} className={`${btn} bg-zinc-800`}>Cancel</button>
                <button type="button" onClick={listen} className={`${btn} bg-zinc-800`}>🎤 Again</button>
                <button type="button" onClick={next} className={`${btn} bg-violet-600`}>Next</button>
              </div>
            </div>
          )}
          {status && <p className="w-full text-right text-[11px] text-zinc-300">{status}</p>}
        </>
      )}
    </div>
  );
}
