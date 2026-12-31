import React, { useEffect, useState } from 'react';
import { getDatabase, ref, onValue, set } from 'firebase/database';

// Real Gemini voices.
export const VOICES = [
  { name: 'Jarvis', voice: 'Charon' },
  { name: 'Male', voice: 'Puck' },
  { name: 'Female', voice: 'Kore' },
  { name: 'Deep', voice: 'Fenrir' },
  { name: 'Soft', voice: 'Aoede' },
];
const API = (import.meta.env.VITE_JARVIS_API_URL || '/api/jarvis').replace(/jarvis\/?$/, 'tts');
let player, turn = 0;

export function stopVoice() {
  turn += 1;
  window.sfJarvisTalking = false;
  player?.pause();
  window.speechSynthesis?.cancel();
}

export async function speakJarvis(text, style, onFail) {
  stopVoice();
  const mine = turn;
  const v = VOICES[style.voice] || VOICES[0];
  window.sfJarvisTalking = true;
  const done = () => { if (mine === turn) window.sfJarvisTalking = false; };
  const clean = String(text).slice(0, 600);
  const first = clean.match(/^.{15,160}?[.!?](\s|$)/s)?.[0] || clean;
  const chunks = [first, clean.slice(first.length)].filter((c) => c.trim());
  const fetchAudio = async (part) => {
    const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(9000), body: JSON.stringify({ text: part, voice: v.voice }) });
    const data = await res.json();
    if (!data.audio) throw new Error(data.error);
    return data.audio;
  };
  const playAudio = async (audio) => {
    const raw = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
    let parts = [raw];
    if (String.fromCharCode(...raw.slice(0, 4)) !== 'RIFF') {
      const h = new DataView(new ArrayBuffer(44));
      const tag = (o, t) => [...t].forEach((c, i) => h.setUint8(o + i, c.charCodeAt(0)));
      tag(0, 'RIFF'); h.setUint32(4, 36 + raw.length, true); tag(8, 'WAVEfmt '); h.setUint32(16, 16, true);
      h.setUint16(20, 1, true); h.setUint16(22, 1, true); h.setUint32(24, 24000, true); h.setUint32(28, 48000, true);
      h.setUint16(32, 2, true); h.setUint16(34, 16, true); tag(36, 'data'); h.setUint32(40, raw.length, true);
      parts = [h.buffer, raw];
    }
    player = new Audio(URL.createObjectURL(new Blob(parts, { type: 'audio/wav' })));
    await player.play();
    await new Promise((resolve) => { player.onended = resolve; player.onpause = resolve; });
  };
  let spoken = 0;
  try {
    const queue = chunks.map(fetchAudio);
    queue.forEach((q) => q.catch(() => {}));
    for (const next of queue) {
      const audio = await next;
      if (mine !== turn) return;
      await playAudio(audio);
      spoken += 1;
    }
    done();
  } catch {
    done();
    if (mine !== turn) return;
    onFail?.();
    if (window.speechSynthesis) window.speechSynthesis.speak(new SpeechSynthesisUtterance(chunks.slice(spoken).join('')));
  }
}

const BGS = ['Default', 'Core', 'Radar', 'Hex grid', 'Waveform', 'Pulse'];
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
  const [voiceNote, setVoiceNote] = useState('');
  const hear = (i) => {
    change({ voice: i });
    setVoiceNote('');
    speakJarvis(`Hello, I am your ${VOICES[i].name} voice.`, { voice: i }, () => setVoiceNote('AI voice is unavailable right now, using the device voice.'));
  };
  return (
    <>
      <button type="button" aria-label="Jarvis settings" onClick={() => setOpen(!open)} className="p-2 text-cyan-300 text-lg">⚙</button>
      {open && (
        <div className="absolute left-3 right-3 top-20 z-10 rounded-2xl border border-cyan-400/40 bg-black/95 p-3 space-y-2">
          <p className="text-xs font-black text-white">Voice</p>
          <div className="grid grid-cols-3 gap-1.5">{VOICES.map((v, i) => <button key={v.name} type="button" onClick={() => hear(i)} className={chip(style.voice === i)}>{v.name}</button>)}</div>
          {voiceNote && <p className="text-[10px] text-amber-300">{voiceNote}</p>}
          <p className="text-xs font-black text-white">Chat background</p>
          <div className="grid grid-cols-3 gap-1.5">{BGS.map((n, i) => <button key={n} type="button" onClick={() => change({ bg: i })} className={chip(style.bg === i)}>{n}</button>)}</div>
          {isOwner && <p className="text-[10px] text-amber-300">Your choice becomes the default for everyone.</p>}
        </div>
      )}
    </>
  );
}
