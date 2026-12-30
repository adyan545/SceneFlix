import React, { useEffect, useState } from 'react';
import { getDatabase, ref, onValue, set } from 'firebase/database';

export const VOICES = [
  { name: 'Classic', pitch: 0.92, rate: 1.02 },
  { name: 'Deep', pitch: 0.6, rate: 0.95 },
  { name: 'Bright', pitch: 1.4, rate: 1.05 },
  { name: 'Calm', pitch: 1, rate: 0.85 },
  { name: 'Fast', pitch: 1.05, rate: 1.3 },
  { name: 'Robot', pitch: 0.2, rate: 0.9 },
];
const BGS = ['Default', 'Circuit', 'Radar', 'Scanline', 'Stars', 'Pulse'];
const read = () => { try { return JSON.parse(localStorage.getItem('sf_jarvis_style') || '{}'); } catch { return {}; } };

export function applyVoice(utterance, style) {
  const v = VOICES[style.voice] || VOICES[0];
  utterance.pitch = v.pitch; utterance.rate = v.rate; utterance.lang = 'en-US';
  const all = window.speechSynthesis.getVoices().filter((x) => x.lang.startsWith('en'));
  if (all.length) utterance.voice = all[(style.voice || 0) % all.length];
}

export function useJarvisStyle(isOwner) {
  const [shared, setShared] = useState({});
  const [mine, setMine] = useState(read);
  useEffect(() => onValue(ref(getDatabase(), 'sceneflix/jarvisDefault'), (s) => setShared(s.val() || {})), []);
  const style = { voice: 0, bg: 0, ...shared, ...(isOwner ? {} : mine) };
  const change = (patch) => {
    if (isOwner) {
      const next = { ...style, ...patch };
      setShared(next);
      set(ref(getDatabase(), 'sceneflix/jarvisDefault'), next).catch(() => {});
    } else {
      const next = { ...mine, ...patch };
      setMine(next);
      try { localStorage.setItem('sf_jarvis_style', JSON.stringify(next)); } catch {}
    }
  };
  return [style, change];
}

export function JarvisSettings({ style, change, isOwner }) {
  const [open, setOpen] = useState(false);
  const chip = (on) => `px-2 py-1.5 rounded-lg text-[11px] font-bold border ${on ? 'bg-cyan-600 border-cyan-300 text-white' : 'bg-black border-white/15 text-zinc-300'}`;
  const hear = (i) => {
    change({ voice: i });
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance('Hello, I am Jarvis.');
    applyVoice(u, { voice: i });
    window.speechSynthesis.speak(u);
  };
  return (
    <>
      <button type="button" aria-label="Jarvis settings" onClick={() => setOpen(!open)} className="p-2 text-cyan-300 text-lg">⚙</button>
      {open && (
        <div className="absolute left-3 right-3 top-20 z-10 rounded-2xl border border-cyan-400/40 bg-black/95 p-3 space-y-2">
          <p className="text-xs font-black text-white">Voice</p>
          <div className="grid grid-cols-3 gap-1.5">{VOICES.map((v, i) => <button key={v.name} type="button" onClick={() => hear(i)} className={chip(style.voice === i)}>{v.name}</button>)}</div>
          <p className="text-xs font-black text-white">Chat background</p>
          <div className="grid grid-cols-3 gap-1.5">{BGS.map((n, i) => <button key={n} type="button" onClick={() => change({ bg: i })} className={chip(style.bg === i)}>{n}</button>)}</div>
          {isOwner && <p className="text-[10px] text-amber-300">Your choice becomes the default for everyone.</p>}
        </div>
      )}
    </>
  );
}
