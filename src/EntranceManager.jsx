import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldScene } from './ShieldEntrance.jsx';

export const ENTRANCES = [
  { id: 'shield', name: 'Captain America', desc: 'Vibranium shield thrown from below hits the logo' },
  { id: 'thor', name: 'Thor', desc: 'Mjolnir crashes in with a real lightning strike' },
  { id: 'ironman', name: 'Iron Man', desc: 'HUD lock-on, arc reactor, repulsor blast' },
  { id: 'spiderman', name: 'Spider-Man', desc: 'Web-shot yanks the logo down, then back' },
  { id: 'strange', name: 'Doctor Strange', desc: 'Mystic mandala portal swallows the logo' },
  { id: 'hulk', name: 'Hulk', desc: 'Gamma smash, ground cracks and shockwave' },
  { id: 'wolverine', name: 'Wolverine', desc: 'Adamantium claws slash across the screen' },
  { id: 'thanos', name: 'Thanos', desc: 'Infinity Stones, the snap, logo turns to dust' },
  { id: 'scarlet', name: 'Scarlet Witch', desc: 'Chaos magic lifts and twists the logo' },
  { id: 'marvel', name: 'Captain Marvel', desc: 'Photon blast power surge' }
];
const LEGACY = { thunder: 'thor', repulsor: 'ironman', web: 'spiderman', portal: 'strange', quake: 'hulk', claws: 'wolverine', snap: 'thanos', glass: 'scarlet', meteor: 'marvel' };
export const normalizeEntranceId = (id) => (id ? LEGACY[id] || id : id);

let DONE = false;
const rnd = (a, b) => a + Math.random() * (b - a);
const eIn = (k) => k * k;
const eOut = (k) => 1 - (1 - k) * (1 - k);
const eInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

/* ---------------- audio synth ---------------- */
function makeAudio() {
  let ctx = null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { ctx = new AC(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); }
  } catch {}
  const now = () => ctx.currentTime;
  const nbuf = (dur, brown) => {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  };
  const noise = ({ dur = 0.3, vol = 0.5, type = 'bandpass', f0 = 1000, f1 = 1000, q = 1, at = 0, attack = 0.01, brown = false }) => {
    if (!ctx) return;
    try {
      const t = now() + at;
      const s = ctx.createBufferSource(); s.buffer = nbuf(dur, brown);
      const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(t);
    } catch {}
  };
  const tone = ({ f0 = 440, f1 = f0, dur = 0.3, vol = 0.3, type = 'sine', at = 0, attack = 0.005, trem = 0 }) => {
    if (!ctx) return;
    try {
      const t = now() + at;
      const o = ctx.createOscillator(); o.type = type;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      if (trem) {
        const l = ctx.createOscillator(); l.frequency.value = trem;
        const lg = ctx.createGain(); lg.gain.value = vol * 0.5;
        l.connect(lg); lg.connect(g.gain); l.start(t); l.stop(t + dur);
      }
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
    } catch {}
  };
  const A = {
    whoosh: (dur = 0.6, vol = 0.5, at = 0) => noise({ dur, vol, f0: 300, f1: 2800, q: 1.2, at, attack: dur * 0.7 }),
    rise: (dur = 0.9, vol = 0.5, at = 0) => noise({ dur, vol, f0: 200, f1: 3500, q: 1.5, at, attack: dur * 0.9 }),
    boom: (vol = 0.9, at = 0) => { tone({ f0: 120, f1: 38, dur: 0.7, vol, at }); noise({ dur: 1.2, vol: vol * 0.8, type: 'lowpass', f0: 600, f1: 60, brown: true, at }); },
    thud: (vol = 0.55, at = 0) => tone({ f0: 140, f1: 52, dur: 0.22, vol, at }),
    thunder: (vol = 0.9, at = 0) => { noise({ dur: 0.1, vol, type: 'highpass', f0: 2000, f1: 800, at }); noise({ dur: 3, vol, type: 'lowpass', f0: 900, f1: 80, brown: true, at: at + 0.03 }); },
    zap: (vol = 0.5, at = 0) => { tone({ f0: 2400, f1: 200, dur: 0.18, vol, type: 'sawtooth', at }); noise({ dur: 0.25, vol: vol * 0.8, type: 'highpass', f0: 3000, f1: 1500, at }); },
    crackle: (dur = 0.8, vol = 0.3, at = 0) => { for (let i = 0; i < dur * 28; i++) noise({ dur: 0.02, vol: vol * rnd(0.3, 1), type: 'highpass', f0: rnd(2000, 6000), f1: 1500, at: at + Math.random() * dur }); },
    charge: (dur = 0.9, vol = 0.3, at = 0) => tone({ f0: 180, f1: 2200, dur, vol, type: 'sine', at, attack: dur * 0.9, trem: 22 }),
    clang: (at = 0) => { [880, 1318, 2430, 4700, 7800].forEach((f, i) => tone({ f0: f, f1: f * 0.995, dur: 1.1 - i * 0.12, vol: 0.5 / (i + 1.2), at })); noise({ dur: 0.08, vol: 0.7, type: 'highpass', f0: 1500, f1: 800, at }); },
    snikt: (at = 0) => { [2100, 3320, 5200, 7400].forEach((f, i) => tone({ f0: f, f1: f * 0.99, dur: 0.7 - i * 0.1, vol: 0.3 / (i + 1), at, type: 'triangle' })); noise({ dur: 0.1, vol: 0.4, type: 'highpass', f0: 4000, f1: 2500, at }); },
    slash: (at = 0) => noise({ dur: 0.22, vol: 0.55, f0: 1500, f1: 7000, q: 0.8, at, attack: 0.04 }),
    glass: (at = 0) => { noise({ dur: 0.35, vol: 0.8, type: 'highpass', f0: 6000, f1: 2500, at }); [3200, 4700, 6100].forEach((f, i) => tone({ f0: f, f1: f * 0.98, dur: 0.5 - i * 0.1, vol: 0.18, at: at + i * 0.012 })); },
    tinkle: (at = 0) => { for (let i = 0; i < 12; i++) tone({ f0: rnd(3500, 8000), dur: 0.12, vol: 0.08, at: at + Math.random() * 0.8 }); },
    thwip: (at = 0) => noise({ dur: 0.16, vol: 0.5, f0: 3200, f1: 500, q: 2, at, attack: 0.01 }),
    creak: (dur = 0.7, at = 0) => tone({ f0: 90, f1: 150, dur, vol: 0.16, type: 'sawtooth', at, attack: 0.2, trem: 30 }),
    shimmer: (dur = 1.2, at = 0) => [1200, 1800, 2700].forEach((f) => tone({ f0: f, f1: f * 1.02, dur, vol: 0.07, at, attack: dur * 0.5, trem: 9 })),
    swell: (dur = 1.2, rev = false, at = 0) => noise({ dur, vol: 0.45, type: 'lowpass', f0: rev ? 200 : 2500, f1: rev ? 2500 : 200, brown: true, at, attack: rev ? dur * 0.9 : 0.05 }),
    rumble: (dur = 1.5, vol = 0.5, at = 0) => noise({ dur, vol, type: 'lowpass', f0: 160, f1: 50, brown: true, at, attack: dur * 0.4 }),
    pop: (at = 0) => tone({ f0: 900, f1: 200, dur: 0.12, vol: 0.4, type: 'triangle', at }),
    snap: (at = 0) => tone({ f0: 1800, f1: 600, dur: 0.1, vol: 0.35, type: 'triangle', at }),
    beep: (at = 0, f = 1900) => tone({ f0: f, f1: f, dur: 0.08, vol: 0.22, type: 'square', at }),
    hum: (dur = 1.2, vol = 0.12, at = 0) => tone({ f0: 110, f1: 118, dur, vol, type: 'sine', at, attack: dur * 0.4, trem: 6 }),
    fsnap: (at = 0) => { noise({ dur: 0.05, vol: 0.9, type: 'highpass', f0: 3000, f1: 1800, at }); tone({ f0: 2200, f1: 1100, dur: 0.07, vol: 0.4, type: 'triangle', at }); tone({ f0: 320, f1: 110, dur: 0.12, vol: 0.5, at }); noise({ dur: 0.7, vol: 0.12, type: 'lowpass', f0: 1800, f1: 200, at: at + 0.04, attack: 0.02 }); },
    roar: (dur = 1.3, vol = 0.7, at = 0) => {
      if (!ctx) return;
      try {
        const t = now() + at;
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(78, t); o.frequency.linearRampToValueAtTime(52, t + dur);
        const ws = ctx.createWaveShaper(); const cur = new Float32Array(256);
        for (let i = 0; i < 256; i++) { const x = (i / 128) - 1; cur[i] = Math.tanh(x * 5); }
        ws.curve = cur;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2;
        bp.frequency.setValueAtTime(380, t); bp.frequency.linearRampToValueAtTime(700, t + dur * 0.4); bp.frequency.linearRampToValueAtTime(260, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.12); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(ws); ws.connect(bp); bp.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
      } catch {}
      noise({ dur, vol: vol * 0.5, type: 'lowpass', f0: 900, f1: 150, brown: true, at });
    },
    close: () => { try { ctx && ctx.close(); } catch {} }
  };
  return A;
}

/* ---------------- particle engine ---------------- */
function makeFx(canvas, vw, vh) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = vw * dpr; canvas.height = vh * dpr;
  const c = canvas.getContext('2d');
  c.scale(dpr, dpr);
  let ps = [];
  let raf = 0;
  let last = performance.now();
  const emit = (x, y, n, o = {}) => {
    for (let i = 0; i < n; i++) {
      if (ps.length > 900) break;
      const a = rnd(o.a0 ?? 0, o.a1 ?? Math.PI * 2);
      const sp = rnd(o.s0 ?? 50, o.s1 ?? 200);
      ps.push({
        x: x + rnd(-(o.jx || 0), o.jx || 0), y: y + rnd(-(o.jy || 0), o.jy || 0),
        vx: Math.cos(a) * sp + (o.vx || 0), vy: Math.sin(a) * sp + (o.vy || 0),
        g: o.g ?? 0, drag: o.drag ?? 0.5, life: rnd(o.l0 ?? 0.4, o.l1 ?? 1), age: 0,
        size: rnd(o.z0 ?? 1.5, o.z1 ?? 4), color: o.color || '255,200,100', grow: o.grow || 0,
        add: o.add !== false, streak: o.streak || 0
      });
    }
  };
  const loop = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    c.clearRect(0, 0, vw, vh);
    ps = ps.filter((p) => p.age < p.life);
    for (const p of ps) {
      p.age += dt;
      p.vy += p.g * dt;
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const k = 1 - p.age / p.life;
      const sz = Math.max(0.3, p.size * (1 + p.grow * (1 - k)));
      c.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
      if (p.streak) {
        c.globalAlpha = Math.max(0, k);
        c.strokeStyle = `rgb(${p.color})`;
        c.lineWidth = sz;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - p.vx * p.streak, p.y - p.vy * p.streak);
        c.stroke();
      } else {
        c.globalAlpha = Math.max(0, k) * 0.28;
        c.fillStyle = `rgb(${p.color})`;
        c.beginPath(); c.arc(p.x, p.y, sz * 2.4, 0, 6.2832); c.fill();
        c.globalAlpha = Math.max(0, k);
        c.beginPath(); c.arc(p.x, p.y, sz, 0, 6.2832); c.fill();
      }
    }
    c.globalAlpha = 1;
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return { emit, stop: () => cancelAnimationFrame(raf) };
}

/* ---------------- jagged lines ---------------- */
function jag(x1, y1, x2, y2, depth = 6, spread = 40) {
  let pts = [[x1, y1], [x2, y2]];
  let off = spread;
  for (let d = 0; d < depth; d++) {
    const n = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i]; const [bx, by] = pts[i + 1];
      n.push(pts[i], [(ax + bx) / 2 + rnd(-off, off), (ay + by) / 2 + rnd(-off, off)]);
    }
    n.push(pts[pts.length - 1]);
    pts = n; off *= 0.55;
  }
  return pts;
}
const pathOf = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');

/* ---------------- the scene ---------------- */
function GenericScene({ id, target, onEnd }) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const svgRef = useRef(null);
  const hostRef = useRef(null);
  const flashRef = useRef(null);
  const dimRef = useRef(null);

  useEffect(() => {
    const vw = window.innerWidth; const vh = window.innerHeight;
    const rect = target.getBoundingClientRect();
    const s = rect.width; const cx = rect.left + rect.width / 2; const cy = rect.top + rect.height / 2;
    const audio = makeAudio();
    const fx = makeFx(canvasRef.current, vw, vh);
    const timers = []; const rafs = []; let dead = false;
    const NS = 'http://www.w3.org/2000/svg';
    const at = (ms, fn) => timers.push(setTimeout(() => { if (dead) return; try { fn(); } catch (e) { console.error('[entrance]', e); } }, ms));
    const tween = (ms, ease, fn, done) => {
      const t0 = performance.now();
      const step = (t) => {
        if (dead) return;
        const k = Math.min(1, (t - t0) / ms);
        try { fn(ease ? ease(k) : k); } catch (e) { console.error('[entrance]', e); }
        if (k < 1) rafs.push(requestAnimationFrame(step)); else if (done) done();
      };
      rafs.push(requestAnimationFrame(step));
    };
    const every = (ms, dur, fn) => {
      const t0 = performance.now();
      const iv = setInterval(() => { if (dead || performance.now() - t0 > dur) { clearInterval(iv); return; } try { fn((performance.now() - t0) / dur); } catch {} }, ms);
      timers.push(iv);
    };
    const shake = (cls, ms) => {
      const r = document.getElementById('root'); if (!r) return;
      r.classList.remove('sf-shake-s', 'sf-shake-l'); void r.offsetWidth; r.classList.add(cls);
      setTimeout(() => r.classList.remove(cls), ms);
    };
    const flash = (power = 1, color = '#fff') => {
      const f = flashRef.current; if (!f) return;
      f.style.background = `radial-gradient(circle at ${(cx / vw) * 100}% ${(cy / vh) * 100}%,${color},rgba(255,255,255,0) 70%)`;
      f.animate([{ opacity: 0 }, { opacity: power, offset: 0.12 }, { opacity: power * 0.3, offset: 0.4 }, { opacity: 0 }], { duration: 480 });
    };
    const dim = (v, ms = 600) => { const d = dimRef.current; if (d) { d.style.transition = `opacity ${ms}ms`; d.style.opacity = String(v); } };
    const mk = (tag, attrs) => { const e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k])); return e; };
    const line = (pts, { w = 3, color = '#fff', glow = '#60a5fa', life = 420, delay = 0 } = {}) => {
      const g = mk('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      const d = pathOf(pts);
      g.appendChild(mk('path', { d, stroke: glow, 'stroke-width': w * 3.2, opacity: '.5', style: 'filter:blur(5px)' }));
      g.appendChild(mk('path', { d, stroke: color, 'stroke-width': w }));
      svgRef.current.appendChild(g);
      g.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 0.35, offset: 0.2 }, { opacity: 0.95, offset: 0.35 }, { opacity: 0 }], { duration: life, delay, fill: 'both' });
      timers.push(setTimeout(() => g.remove(), life + delay + 100));
      return g;
    };
    const ring = (x, y, { size = 80, color = '#fff', dur = 600, scale = 4, w = 3, delay = 0 } = {}) => {
      const r = document.createElement('div');
      r.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;border-radius:50%;border:${w}px solid ${color};box-shadow:0 0 18px ${color};opacity:0;pointer-events:none`;
      rootRef.current.appendChild(r);
      r.animate([{ transform: 'scale(.2)', opacity: 0.9 }, { transform: `scale(${scale})`, opacity: 0 }], { duration: dur, delay, easing: 'ease-out', fill: 'both' });
      timers.push(setTimeout(() => r.remove(), dur + delay + 100));
    };
    const cloneLogo = () => {
      const h = hostRef.current; h.innerHTML = '';
      h.appendChild(target.cloneNode(true));
      h.style.display = 'block'; h.style.transform = ''; h.style.opacity = '1';
      h.style.webkitMaskImage = ''; h.style.maskImage = '';
      target.style.visibility = 'hidden';
      return h;
    };
    const restore = () => { target.style.visibility = ''; const h = hostRef.current; h.style.display = 'none'; h.innerHTML = ''; };
    const popLogo = () => { try { target.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' }); } catch {} };
    const finish = (ms) => at(ms, () => { restore(); onEnd(); });
    const prop = (html, w, h) => {
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px;opacity:0;will-change:transform;pointer-events:none`;
      d.innerHTML = html; rootRef.current.appendChild(d); timers.push(setTimeout(() => d.remove(), 9000)); return d;
    };
    // logo is knocked off the header, falls with bounces, rests, then flies back (ends the scene)
    const knockAndReturn = (dirX = 1) => {
      const floorY = vh - 120 - s; const floor = Math.max(60, floorY - rect.top);
      const dx = Math.min(vw * 0.2, vw - rect.left - s - 10) * dirX; const KN = 1500;
      const h = cloneLogo();
      h.animate([
        { transform: 'translate(0,0) rotate(0deg) scale(1)', offset: 0, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: `translate(${dx * 0.25}px,-90px) rotate(260deg) scale(1.15)`, offset: 0.17, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${dx}px,${floor}px) rotate(640deg) scale(1)`, offset: 0.58, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: `translate(${dx * 1.04}px,${floor - 48}px) rotate(700deg)`, offset: 0.7, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${dx * 1.08}px,${floor}px) rotate(760deg)`, offset: 0.8, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: `translate(${dx * 1.1}px,${floor - 14}px) rotate(780deg)`, offset: 0.9, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: `translate(${dx * 1.11}px,${floor}px) rotate(790deg)`, offset: 1 }
      ], { duration: KN, fill: 'forwards' });
      at(870, () => audio.thud(0.55)); at(1200, () => audio.thud(0.35));
      at(KN + 450, () => {
        audio.whoosh(0.6, 0.4);
        h.animate([
          { transform: `translate(${dx * 1.11}px,${floor}px) rotate(790deg) scale(1)`, offset: 0, easing: 'cubic-bezier(.2,.7,.4,1)' },
          { transform: `translate(${dx * 0.5}px,${floor * 0.35 - 70}px) rotate(1150deg) scale(1.2)`, offset: 0.55, easing: 'cubic-bezier(.5,0,.8,.6)' },
          { transform: 'translate(0,0) rotate(1440deg) scale(1)', offset: 1 }
        ], { duration: 850, fill: 'forwards' });
      });
      at(KN + 450 + 850, () => { restore(); popLogo(); audio.snap(); ring(cx, cy, { color: '#fff', size: 60, scale: 4, dur: 500 }); fx.emit(cx, cy, 14, { s0: 40, s1: 120, color: '255,255,255', l0: 0.2, l1: 0.4, z0: 1, z1: 2 }); });
      at(KN + 450 + 850 + 500, () => { restore(); onEnd(); });
    };
    const A = { target, vw, vh, rect, s, cx, cy, audio, fx, at, tween, every, shake, flash, dim, line, ring, cloneLogo, restore, popLogo, finish, mk, prop, knockAndReturn, svg: () => svgRef.current, root: () => rootRef.current, host: () => hostRef.current };
    (SCRIPTS[id] || SCRIPTS.thor)(A);

    return () => {
      dead = true;
      timers.forEach((t) => { clearTimeout(t); clearInterval(t); });
      rafs.forEach((r) => cancelAnimationFrame(r));
      fx.stop(); audio.close();
      target.style.visibility = '';
      const r = document.getElementById('root');
      if (r) r.classList.remove('sf-shake-s', 'sf-shake-l');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const r0 = target.getBoundingClientRect();
  return (
    <div ref={rootRef} style={{ position: 'fixed', inset: 0, zIndex: 99999, pointerEvents: 'none', overflow: 'hidden' }}>
      <div ref={dimRef} style={{ position: 'absolute', inset: 0, opacity: 0, background: 'radial-gradient(ellipse at 50% -10%,rgba(20,30,60,.9),rgba(2,4,14,.7) 55%,rgba(0,0,10,.6))' }} />
      <svg ref={svgRef} viewBox={`0 0 ${window.innerWidth} ${window.innerHeight}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <div ref={hostRef} style={{ position: 'fixed', display: 'none', left: r0.left, top: r0.top, width: r0.width, height: r0.height, willChange: 'transform', filter: 'drop-shadow(0 8px 8px rgba(0,0,0,.55))' }} />
      <div ref={flashRef} style={{ position: 'absolute', inset: 0, opacity: 0 }} />
    </div>
  );
}

/* ---------------- the 9 MCU entrances ---------------- */
const MJOLNIR = `<svg viewBox="0 0 120 200" width="100%" height="100%"><defs>
<linearGradient id="mj1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fa"/><stop offset=".22" stop-color="#b8c2cc"/><stop offset=".55" stop-color="#6f7a86"/><stop offset=".85" stop-color="#3a424b"/><stop offset="1" stop-color="#262c33"/></linearGradient>
<linearGradient id="mj2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1d2228"/><stop offset=".5" stop-color="#9aa6b2"/><stop offset="1" stop-color="#1d2228"/></linearGradient>
<linearGradient id="mj3" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#25160d"/><stop offset=".45" stop-color="#85593a"/><stop offset="1" stop-color="#25160d"/></linearGradient></defs>
<rect x="6" y="6" width="108" height="74" rx="9" fill="url(#mj1)" stroke="#161a1f" stroke-width="2.5"/>
<rect x="6" y="6" width="20" height="74" rx="9" fill="url(#mj2)"/><rect x="94" y="6" width="20" height="74" rx="9" fill="url(#mj2)"/>
<rect x="30" y="14" width="60" height="58" rx="4" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>
<path d="M38 28h12M38 36h6M58 28h8M70 40h12M44 52h16M72 56h10M60 64h6M84 26h4" stroke="#2b333b" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="16" cy="16" r="2.6" fill="#cfd8e0"/><circle cx="104" cy="16" r="2.6" fill="#cfd8e0"/><circle cx="16" cy="70" r="2.6" fill="#59636e"/><circle cx="104" cy="70" r="2.6" fill="#59636e"/>
<rect x="50" y="80" width="20" height="96" rx="3" fill="url(#mj3)" stroke="#120a05" stroke-width="1.5"/>
<path d="M50 90l20 8M50 102l20 8M50 114l20 8M50 126l20 8M50 138l20 8M50 150l20 8M50 162l20 8" stroke="#140b06" stroke-width="2"/>
<rect x="45" y="174" width="30" height="14" rx="4" fill="url(#mj1)" stroke="#161a1f" stroke-width="2"/>
<path d="M60 188c-14 4-16 10-10 12 6 2 10-4 10-12z" fill="none" stroke="#5a3b24" stroke-width="3"/></svg>`;

const MANDALA = (n) => `<svg viewBox="0 0 200 200" width="100%" height="100%" style="filter:drop-shadow(0 0 6px #ff8a1f) drop-shadow(0 0 16px #ff6a00)"><g fill="none" stroke="#ffb347" stroke-linecap="round">${n === 0
  ? '<circle cx="100" cy="100" r="94" stroke-width="3"/><circle cx="100" cy="100" r="84" stroke-width="1.4" stroke-dasharray="3 5"/><circle cx="100" cy="100" r="72" stroke-width="2"/>' + Array.from({ length: 36 }).map((_, i) => `<line x1="100" y1="${6 + (i % 3 ? 0 : 6)}" x2="100" y2="22" stroke-width="${i % 3 ? 1.2 : 2.2}" transform="rotate(${i * 10} 100 100)"/>`).join('') + '<path d="M100 28l12 20-12 8-12-8z M172 100l-20 12-8-12 8-12z M100 172l-12-20 12-8 12 8z M28 100l20-12 8 12-8 12z" stroke-width="2"/>'
  : '<circle cx="100" cy="100" r="52" stroke-width="2.4"/><polygon points="100,52 148,76 148,124 100,148 52,124 52,76" stroke-width="2"/><polygon points="100,60 140,100 100,140 60,100" stroke-width="1.6"/><circle cx="100" cy="100" r="18" stroke-width="2"/><path d="M100 82v36M82 100h36" stroke-width="1.6"/>'}</g></svg>`;

const CLAWS = `<svg viewBox="0 0 120 220" width="100%" height="100%"><defs><linearGradient id="cl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6772"/><stop offset=".35" stop-color="#f6f9fc"/><stop offset=".6" stop-color="#aab4be"/><stop offset="1" stop-color="#4a525b"/></linearGradient></defs>
${[8, 46, 84].map((x) => `<path d="M${x} 220L${x + 22} 220L${x + 17} 40L${x + 9} 0L${x + 3} 40Z" fill="url(#cl)" stroke="#2a3037" stroke-width="1.2"/><path d="M${x + 9} 6L${x + 11} 210" stroke="rgba(255,255,255,.85)" stroke-width="1.4"/>`).join('')}</svg>`;

const RETICLE = `<svg viewBox="0 0 200 200" width="100%" height="100%" style="filter:drop-shadow(0 0 6px #22d3ee)"><g fill="none" stroke="#67e8f9" stroke-width="2"><circle cx="100" cy="100" r="86" stroke-dasharray="14 8"/><circle cx="100" cy="100" r="60"/><path d="M100 4v26M100 170v26M4 100h26M170 100h26"/><path d="M20 50V20h30M150 20h30v30M180 150v30h-30M50 180H20v-30" stroke-width="3"/></g></svg>`;

const REACTOR = `<svg viewBox="0 0 100 100" width="100%" height="100%"><defs><radialGradient id="ar" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#bff4ff"/><stop offset=".7" stop-color="#27c4ee"/><stop offset="1" stop-color="rgba(20,120,200,0)"/></radialGradient></defs>
<circle cx="50" cy="50" r="48" fill="url(#ar)"/><circle cx="50" cy="50" r="40" fill="#0b1b24" opacity=".85"/>${Array.from({ length: 10 }).map((_, i) => `<rect x="44" y="12" width="12" height="16" rx="2" fill="#9aa7b2" transform="rotate(${i * 36} 50 50)"/>`).join('')}
<circle cx="50" cy="50" r="22" fill="#eaffff"/><circle cx="50" cy="50" r="30" fill="none" stroke="#e8fbff" stroke-width="3"/></svg>`;

const SCRIPTS = {
  thor: (A) => {
    const { cx, cy, s, fx, audio, vw, vh } = A;
    const m = A.prop(MJOLNIR, 78, 130);
    A.at(0, () => { A.dim(1, 500); audio.rumble(1.6, 0.5); });
    A.at(380, () => { A.flash(0.4, '#93c5fd'); audio.thunder(0.4); });
    A.at(900, () => A.flash(0.5, '#bfdbfe'));
    A.at(1250, () => {
      audio.whoosh(0.8, 0.6);
      const sx = vw + 90; const sy = -120;
      m.style.opacity = '1';
      m.animate([
        { transform: `translate(${sx}px,${sy}px) rotate(0deg) scale(.7)`, offset: 0 },
        { transform: `translate(${cx + (sx - cx) * 0.45}px,${cy + (sy - cy) * 0.45 - 30}px) rotate(540deg) scale(1)`, offset: 0.62 },
        { transform: `translate(${cx + s * 0.25}px,${cy - 6}px) rotate(1020deg) scale(1.05)`, offset: 1 }
      ], { duration: 720, easing: 'cubic-bezier(.35,.05,.85,.5)', fill: 'forwards' });
      A.every(36, 700, (k) => { const x = sx + (cx - sx) * k; const y = sy + (cy - sy) * k; A.line(jag(x, y, x + rnd(-45, 45), y + rnd(-45, 45), 3, 8), { w: 1.6, life: 150 }); fx.emit(x, y, 3, { s0: 40, s1: 200, streak: 0.04, color: '170,225,255', l0: 0.2, l1: 0.5, z0: 1, z1: 2 }); });
    });
    A.at(1990, () => {
      audio.thunder(1); audio.zap(0.7); audio.clang();
      A.flash(1.3, '#e0f2fe'); A.shake('sf-shake-l', 1000);
      A.line(jag(cx + rnd(-30, 30), -10, cx, cy, 7, 60), { w: 6, glow: '#38bdf8', life: 800 });
      for (let i = 0; i < 4; i++) A.line(jag(rnd(0, vw), -10, cx + rnd(-90, 90), cy + rnd(-20, 60), 6, 50), { w: 2.2, life: 600 });
      fx.emit(cx, cy, 90, { s0: 150, s1: 560, streak: 0.04, color: '190,230,255', l0: 0.3, l1: 0.9, g: 500, z0: 1.2, z1: 2.6 });
      A.ring(cx, cy, { color: '#7dd3fc', size: 70, scale: 7, dur: 800, w: 4 });
      m.animate([
        { transform: `translate(${cx + s * 0.25}px,${cy - 6}px) rotate(1020deg) scale(1.05)`, offset: 0 },
        { transform: `translate(${cx + vw * 0.35}px,${cy - vh * 0.35}px) rotate(1700deg) scale(.8)`, offset: 1 }
      ], { duration: 800, delay: 120, easing: 'cubic-bezier(.3,.1,.5,1)', fill: 'forwards' });
      A.every(70, 1000, () => { const a = rnd(0, 6.28); const r = rnd(s * 0.4, s * 1.1); A.line(jag(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 8), { w: 1.6, life: 160 }); });
      A.knockAndReturn(1);
    });
    A.at(3900, () => A.dim(0, 800));
  },

  ironman: (A) => {
    const { cx, cy, s, fx, audio, vw } = A;
    const ret = A.prop(RETICLE, 150, 150);
    const reactor = A.prop(REACTOR, 64, 64);
    A.at(0, () => { A.dim(0.5, 500); audio.hum(1.6, 0.14); });
    A.at(300, () => {
      ret.style.left = cx + 'px'; ret.style.top = cy + 'px'; ret.style.opacity = '1';
      ret.animate([{ transform: 'translate(0,0) rotate(0deg) scale(2.4)', opacity: 0 }, { transform: 'translate(0,0) rotate(120deg) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'translate(0,0) rotate(200deg) scale(.9)', opacity: 1 }], { duration: 750, easing: 'ease-out', fill: 'forwards' });
      audio.beep(0, 1500); audio.beep(0.18, 1700); audio.beep(0.36, 1900);
    });
    A.at(900, () => {
      reactor.style.left = '46px'; reactor.style.top = (cy + 110) + 'px'; reactor.style.opacity = '1';
      reactor.animate([{ transform: 'scale(.4)', opacity: 0, filter: 'brightness(3)' }, { transform: 'scale(1)', opacity: 1, filter: 'brightness(1.6)', offset: 0.6 }, { transform: 'scale(1.15)', opacity: 1, filter: 'brightness(2.4)' }], { duration: 700, fill: 'forwards' });
      audio.charge(0.9, 0.3);
      A.every(30, 800, (k) => fx.emit(46, cy + 110, 2, { a0: -0.6, a1: 0.6, s0: 30, s1: 70, vx: 120 * (1 - k), color: '120,230,255', l0: 0.15, l1: 0.3, z0: 2, z1: 5 }));
    });
    A.at(1750, () => {
      audio.boom(0.7); audio.zap(0.6);
      const b = document.createElement('div');
      const bx = 60; const by = cy + 110;
      const len = Math.hypot(cx - s * 0.45 - bx, cy - by); const ang = Math.atan2(cy - by, cx - s * 0.45 - bx);
      b.style.cssText = `position:fixed;left:${bx}px;top:${by - 9}px;height:18px;width:${len}px;transform-origin:left center;transform:rotate(${ang}rad) scaleX(0);border-radius:9px;background:linear-gradient(180deg,rgba(0,200,255,0) 0,rgba(125,235,255,.95) 28%,#fff 50%,rgba(125,235,255,.95) 72%,rgba(0,200,255,0) 100%);box-shadow:0 0 28px 8px rgba(56,189,248,.8),0 0 70px 18px rgba(14,165,233,.45)`;
      A.root().appendChild(b);
      b.animate([{ transform: `rotate(${ang}rad) scaleX(0)`, opacity: 1 }, { transform: `rotate(${ang}rad) scaleX(1)`, opacity: 1, offset: 0.2 }, { transform: `rotate(${ang}rad) scaleX(1) scaleY(1.5)`, opacity: 1, offset: 0.7 }, { transform: `rotate(${ang}rad) scaleX(1) scaleY(.1)`, opacity: 0 }], { duration: 520, fill: 'forwards' });
      setTimeout(() => b.remove(), 700);
      A.at(100, () => {
        const ix = cx - s * 0.4;
        A.flash(1, '#cffafe'); A.shake('sf-shake-l', 700);
        fx.emit(ix, cy, 100, { s0: 120, s1: 520, streak: 0.045, color: '170,240,255', l0: 0.25, l1: 0.7, a0: -1.6, a1: 1.6, g: 200 });
        A.ring(ix, cy, { color: '#a5f3fc', size: 60, scale: 6, dur: 650 });
        ret.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
        A.host() && 0;
        const h = A.cloneLogo();
        h.animate([
          { transform: 'translate(0,0) rotate(0) scale(1)', offset: 0, easing: 'cubic-bezier(.1,.8,.3,1)' },
          { transform: 'translate(70px,34px) rotate(32deg) scale(.88)', offset: 0.22, easing: 'ease-in-out' },
          { transform: 'translate(-9px,-4px) rotate(-8deg) scale(1.04)', offset: 0.55, easing: 'ease-in-out' },
          { transform: 'translate(3px,1px) rotate(2deg) scale(1)', offset: 0.8 },
          { transform: 'translate(0,0) rotate(0) scale(1)' }
        ], { duration: 1500, fill: 'forwards' });
        reactor.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 400, fill: 'forwards' });
      });
    });
    A.at(3500, () => { A.restore(); A.popLogo(); audio.snap(); A.dim(0); });
    A.finish(4100);
  },

  spiderman: (A) => {
    const { cx, cy, s, fx, audio, vw, vh } = A;
    const anchors = [[-10, vh + 10], [vw + 10, vh + 10]];
    const st = { p: 0, ly: 0, sag: 60, alpha: 1 };
    const grp = A.mk('g', { fill: 'none', 'stroke-linecap': 'round' });
    const paths = anchors.map(() => { const p = A.mk('path', { stroke: 'rgba(250,250,255,.95)', 'stroke-width': '2.2', style: 'filter:drop-shadow(0 0 3px rgba(255,255,255,.8))' }); grp.appendChild(p); return p; });
    A.svg().appendChild(grp);
    const draw = () => {
      anchors.forEach((a, i) => {
        const ex = a[0] + (cx - a[0]) * st.p; const ey = a[1] + (cy + st.ly - a[1]) * st.p;
        const mx = (a[0] + ex) / 2; const my = (a[1] + ey) / 2 + st.sag * st.p;
        paths[i].setAttribute('d', `M${a[0]} ${a[1]} Q${mx} ${my} ${ex} ${ey}`);
      });
      grp.style.opacity = String(st.alpha);
    };
    draw();
    A.at(100, () => { // spider-sense tingle
      audio.hum(0.7, 0.1); audio.shimmer(0.8);
      for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.28; A.line([[cx + Math.cos(a) * s * 0.7, cy + Math.sin(a) * s * 0.7], [cx + Math.cos(a) * s * (1.1 + rnd(0, 0.5)), cy + Math.sin(a) * s * (1.1 + rnd(0, 0.5))]], { w: 1.8, color: '#fff', glow: '#fff', life: 600 }); }
    });
    A.at(800, () => { audio.thwip(); audio.thwip(0.05); A.tween(240, eOut, (k) => { st.p = k; draw(); }); });
    A.at(1060, () => {
      A.shake('sf-shake-s', 400); audio.pop();
      const web = A.mk('g', { fill: 'none', stroke: 'rgba(255,255,255,.92)', 'stroke-width': '1.2' });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; web.appendChild(A.mk('line', { x1: cx, y1: cy, x2: cx + Math.cos(a) * s * 0.9, y2: cy + Math.sin(a) * s * 0.9 })); }
      [0.35, 0.6, 0.9].forEach((r) => web.appendChild(A.mk('circle', { cx, cy, r: s * r * 0.9 })));
      A.svg().appendChild(web);
      web.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.8 }], { duration: 2300, fill: 'forwards' });
      setTimeout(() => web.remove(), 2400);
      fx.emit(cx, cy, 24, { s0: 40, s1: 170, color: '255,255,255', l0: 0.2, l1: 0.5, z0: 1, z1: 2.5 });
      A.cloneLogo();
    });
    A.at(1350, () => {
      audio.creak(0.8);
      const h = A.host(); const floor = vh - 150 - cy;
      A.tween(700, eIn, (k) => { st.ly = floor * k; st.sag = 60 * (1 - k); h.style.transform = `translate(0,${st.ly}px) rotate(${k * 30}deg)`; draw(); });
    });
    A.at(2150, () => A.shake('sf-shake-s', 400));
    A.at(2500, () => {
      audio.snap(); audio.whoosh(0.5, 0.4);
      const h = A.host(); const floor = vh - 150 - cy;
      A.tween(600, (k) => { const c1 = 2.4; return 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); }, (k) => { st.ly = floor * (1 - k); st.sag = 120 * k * (1 - k); h.style.transform = `translate(0,${st.ly}px) rotate(${30 * (1 - k)}deg)`; draw(); });
    });
    A.at(3150, () => {
      A.restore(); A.popLogo(); audio.snap();
      A.tween(260, eIn, (k) => { st.p = 1 - k; st.alpha = 1 - k; draw(); });
      fx.emit(cx, cy, 14, { s0: 40, s1: 120, color: '255,255,255', l0: 0.2, l1: 0.4, z0: 1, z1: 2 });
    });
    A.at(3500, () => grp.remove());
    A.finish(3600);
  },

  strange: (A) => {
    const { cx, cy, s, fx, audio } = A;
    const R = s * 2.1;
    const outer = A.prop(MANDALA(0), R, R); const inner = A.prop(MANDALA(1), R, R);
    [outer, inner].forEach((e) => { e.style.left = cx + 'px'; e.style.top = cy + 'px'; });
    const st = { R: 0 };
    const setScale = (k) => { outer.style.opacity = inner.style.opacity = k > 0.02 ? '1' : '0'; outer.style.transform = `scale(${k}) rotate(${spin}deg)`; inner.style.transform = `scale(${k}) rotate(${-spin * 1.4}deg)`; st.R = R / 2 * k * 0.92; };
    let spin = 0; let scaleNow = 0;
    A.every(16, 4200, () => { spin += 1.6; setScale(scaleNow); if (scaleNow > 0.1) for (let i = 0; i < 4; i++) { const a = rnd(0, 6.28); fx.emit(cx + Math.cos(a) * st.R, cy + Math.sin(a) * st.R, 1, { a0: a + 1.57, a1: a + 1.57, s0: 120, s1: 260, streak: 0.05, color: rnd(0, 1) > 0.4 ? '255,160,40' : '255,225,150', l0: 0.25, l1: 0.5, z0: 1, z1: 2.6, drag: 0 }); } });
    A.at(0, () => { audio.shimmer(1.6); audio.crackle(1, 0.2); A.dim(0.4, 500); A.tween(600, eOut, (k) => { scaleNow = k; }); });
    A.at(800, () => { audio.swell(0.8, true); const h = A.cloneLogo(); h.animate([{ transform: 'scale(1) rotate(0)', opacity: 1 }, { transform: 'scale(.05) rotate(540deg)', opacity: 0.2 }], { duration: 650, easing: 'ease-in', fill: 'forwards' }); A.shake('sf-shake-s', 500); });
    A.at(1500, () => { A.tween(300, eIn, (k) => { scaleNow = 1 - k; }); fx.emit(cx, cy, 60, { s0: 80, s1: 340, streak: 0.04, color: '255,190,80', l0: 0.3, l1: 0.8 }); audio.pop(); });
    A.at(2300, () => { audio.shimmer(1.2); A.tween(380, eOut, (k) => { scaleNow = k; }); });
    A.at(2750, () => {
      audio.boom(0.35); audio.pop();
      const h = A.host(); h.style.opacity = '1';
      h.animate([{ transform: 'scale(.05) rotate(-540deg)', opacity: 0.2 }, { transform: 'scale(1.3) rotate(20deg)', opacity: 1, offset: 0.7 }, { transform: 'scale(1) rotate(0)', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
      A.flash(0.6, '#fed7aa'); A.ring(cx, cy, { color: '#fdba74', size: 70, scale: 5, dur: 700 });
      fx.emit(cx, cy, 70, { s0: 120, s1: 440, streak: 0.04, color: '255,190,80', l0: 0.3, l1: 0.8 });
    });
    A.at(3250, () => { A.restore(); A.tween(320, eIn, (k) => { scaleNow = 1 - k; }); A.dim(0); });
    A.at(3700, () => { outer.remove(); inner.remove(); });
    A.finish(3800);
  },

  hulk: (A) => {
    const { cx, cy, s, fx, audio, vw, vh } = A;
    const crack = (pts, delay, w = 3) => {
      const d = pathOf(pts);
      const g = A.mk('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      const dark = A.mk('path', { d, stroke: '#000', 'stroke-width': w, pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1' });
      const glow = A.mk('path', { d, stroke: 'rgba(110,255,120,.75)', 'stroke-width': w * 0.5, pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1', style: 'filter:drop-shadow(0 0 5px #4ade80)' });
      g.appendChild(dark); g.appendChild(glow); A.svg().appendChild(g);
      [dark, glow].forEach((p) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 520, delay, easing: 'cubic-bezier(.1,.8,.2,1)', fill: 'forwards' }));
      g.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 3000, delay, fill: 'both' });
      setTimeout(() => g.remove(), 3300 + delay);
    };
    const dust = (n, col = '120,105,90') => fx.emit(vw / 2, vh, n, { jx: vw / 2, jy: 10, a0: -2.1, a1: -1.0, s0: 40, s1: 220, color: col, add: false, l0: 1, l1: 2.2, z0: 8, z1: 20, grow: 1.4, drag: 0.8 });
    A.at(0, () => { audio.roar(1.4, 0.55); A.dim(0.45, 600); A.shake('sf-shake-s', 800); });
    A.every(60, 1300, () => fx.emit(vw / 2, vh, 2, { jx: vw / 2, a0: -1.8, a1: -1.3, s0: 30, s1: 120, color: '110,255,120', l0: 0.4, l1: 0.9, z0: 1.5, z1: 3 }));
    A.at(900, () => { audio.boom(0.8); A.shake('sf-shake-l', 800); dust(40); crack(jag(vw * 0.5, vh, vw * 0.45, vh * 0.55, 6, 26), 0, 4); A.flash(0.3, '#86efac'); });
    A.at(1650, () => { audio.boom(0.95); audio.roar(0.9, 0.5, 0.1); A.shake('sf-shake-l', 1000); dust(60); crack(jag(vw * 0.45, vh * 0.55, cx + 20, cy + s, 6, 30), 0, 4); crack(jag(vw * 0.45, vh * 0.55, vw * 0.2, vh * 0.4, 5, 24), 80, 3); });
    A.at(2450, () => {
      audio.boom(1); audio.thud(0.7, 0.12); audio.thud(0.5, 0.3); A.shake('sf-shake-l', 1300); A.flash(0.7, '#bbf7d0'); dust(100, '90,110,80');
      A.ring(vw / 2, vh - 80, { color: '#86efac', size: 90, scale: 12, dur: 900, w: 5 });
      A.ring(cx, cy, { color: '#4ade80', size: 60, scale: 6, dur: 700 });
      crack(jag(cx, cy + s * 0.6, cx, cy - 2, 4, 14), 0, 3);
      fx.emit(vw / 2, 0, 80, { jx: vw / 2, a0: 1.2, a1: 1.9, s0: 20, s1: 140, g: 1000, color: '110,95,80', add: false, l0: 0.9, l1: 1.8, z0: 2, z1: 7, drag: 0.1 });
      A.knockAndReturn(1);
    });
    A.at(3900, () => A.dim(0, 800));
  },

  wolverine: (A) => {
    const { cx, cy, s, fx, audio, vw, vh } = A;
    const claws = A.prop(CLAWS, 100, 190);
    A.at(0, () => A.dim(0.5, 400));
    A.at(350, () => {
      audio.snikt();
      claws.style.opacity = '1';
      claws.style.transformOrigin = '50% 100%';
      const bx = vw * 0.78; const by = cy + 170;
      claws.animate([{ transform: `translate(${bx}px,${by}px) rotate(18deg) scaleY(.05)` }, { transform: `translate(${bx}px,${by}px) rotate(18deg) scaleY(1)`, offset: 0.3 }, { transform: `translate(${bx}px,${by}px) rotate(18deg) scaleY(1)` }], { duration: 420, fill: 'forwards', easing: 'cubic-bezier(.1,.9,.3,1)' });
      fx.emit(bx, by - 120, 16, { s0: 50, s1: 200, streak: 0.04, color: '255,255,255', l0: 0.2, l1: 0.5, z0: 1, z1: 2 });
    });
    const slash = (ang, delay) => {
      for (let i = -1; i <= 1; i++) {
        const nx = -Math.sin(ang); const ny = Math.cos(ang);
        const px = cx + nx * i * s * 0.55; const py = cy + ny * i * s * 0.55;
        const L = Math.hypot(vw, vh);
        const p1 = [px - Math.cos(ang) * L, py - Math.sin(ang) * L]; const p2 = [px + Math.cos(ang) * L, py + Math.sin(ang) * L];
        const g = A.mk('g', { fill: 'none', 'stroke-linecap': 'round' });
        const glow = A.mk('line', { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: '#ff7a18', 'stroke-width': 9, opacity: '.55', style: 'filter:blur(5px)', pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1' });
        const core = A.mk('line', { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: '#fff', 'stroke-width': 2.6, pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1' });
        g.appendChild(glow); g.appendChild(core); A.svg().appendChild(g);
        const d = delay + (i + 1) * 55;
        [glow, core].forEach((l) => l.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 160, delay: d, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }));
        g.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 1500, delay: d, fill: 'both' });
        core.animate([{ stroke: '#fff' }, { stroke: '#ffb36b', offset: 0.25 }, { stroke: '#ff5a1a' }], { duration: 1500, delay: d, fill: 'both' });
        setTimeout(() => g.remove(), d + 1700);
        setTimeout(() => audio.slash(), d);
      }
    };
    A.at(1000, () => {
      claws.animate([
        { transform: `translate(${vw * 0.78}px,${cy + 170}px) rotate(18deg) scaleY(1)`, offset: 0 },
        { transform: `translate(${cx + s * 0.9}px,${cy - s * 0.9}px) rotate(-40deg) scaleY(1)`, offset: 0.45 },
        { transform: `translate(${cx - s * 0.9}px,${cy + s * 0.9}px) rotate(-58deg) scaleY(1)`, offset: 1 }
      ], { duration: 240, fill: 'forwards', easing: 'cubic-bezier(.4,0,.2,1)' });
      slash(0.75, 80);
      A.at(260, () => {
        A.shake('sf-shake-s', 450); A.flash(0.45, '#fff');
        fx.emit(cx, cy, 100, { s0: 150, s1: 560, streak: 0.04, color: '255,200,110', l0: 0.25, l1: 0.8, g: 500, z0: 1, z1: 2.2, a0: 0.2, a1: 1.4 });
        A.cloneLogo().animate([{ transform: 'translate(0,0)' }, { transform: 'translate(5px,-5px)' }, { transform: 'translate(-3px,3px)' }, { transform: 'translate(0,0)' }], { duration: 380 });
        claws.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
      });
    });
    A.at(1900, () => {
      slash(-0.75, 0); audio.snikt(0.05);
      A.at(180, () => {
        A.shake('sf-shake-s', 450); A.flash(0.4, '#fff');
        fx.emit(cx, cy, 100, { s0: 150, s1: 560, streak: 0.04, color: '255,200,110', l0: 0.25, l1: 0.8, g: 500, z0: 1, z1: 2.2, a0: 1.7, a1: 2.9 });
        A.host().animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,-5px)' }, { transform: 'translate(3px,3px)' }, { transform: 'translate(0,0)' }], { duration: 380 });
      });
    });
    A.at(3400, () => { A.restore(); A.dim(0); });
    A.finish(3900);
  },

  thanos: (A) => {
    const { cx, cy, s, fx, audio } = A;
    const colors = ['#3b82f6', '#ef4444', '#a855f7', '#facc15', '#fb923c', '#22c55e'];
    const stones = colors.map((c) => { const d = A.prop(`<div style="width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,${c} 38%,rgba(0,0,0,.35) 100%);box-shadow:0 0 18px 6px ${c}"></div>`, 20, 20); return d; });
    const setMask = (h, p) => { const m = `linear-gradient(90deg,transparent ${p * 100 - 12}%,#000 ${p * 100 + 12}%)`; h.style.webkitMaskImage = m; h.style.maskImage = m; };
    const L = A.rect.left; const T = A.rect.top;
    A.at(0, () => { audio.rumble(1.6, 0.5); A.dim(0.5, 500); });
    A.at(250, () => {
      audio.hum(1.4, 0.16);
      stones.forEach((d, i) => { d.style.opacity = '1'; });
      A.tween(1300, eInOut, (k) => {
        stones.forEach((d, i) => {
          const a = (i / 6) * 6.28 + k * 7;
          const r = s * (2.2 - 1.7 * k) ;
          d.style.transform = `translate(${cx + Math.cos(a) * r}px,${cy + Math.sin(a) * r * 0.8}px) scale(${0.7 + k * 0.6})`;
          fx.emit(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8, 1, { s0: 5, s1: 30, color: ['90,150,255', '255,80,80', '190,100,255', '255,220,80', '255,160,70', '80,230,120'][i], l0: 0.25, l1: 0.5, z0: 1.5, z1: 3 });
        });
      });
    });
    A.at(1650, () => { stones.forEach((d) => d.remove()); A.flash(0.9, '#fff'); audio.boom(0.5); audio.fsnap(); A.shake('sf-shake-s', 500); A.ring(cx, cy, { color: '#facc15', size: 50, scale: 6, dur: 600 }); });
    A.at(2050, () => {
      audio.swell(1.4, false);
      const h = A.cloneLogo(); setMask(h, 0);
      A.tween(1400, eInOut, (k) => {
        setMask(h, k);
        const x = L + s * k;
        for (let i = 0; i < 7; i++) { const yy = T + rnd(0, s); const dark = rnd(0, 1) > 0.5; fx.emit(x, yy, 1, { a0: -0.9, a1: 0.2, s0: 20, s1: 150, vx: 100, vy: -30, g: -25, drag: 0.15, color: dark ? '70,40,40' : '230,80,80', add: !dark, l0: 1, l1: 2.4, z0: 1, z1: 2.8 }); }
      });
    });
    A.at(3700, () => {
      audio.swell(1.0, true); A.shake('sf-shake-s', 400);
      const h = A.host(); setMask(h, 1);
      A.every(30, 700, () => { const a = rnd(0, 6.28); const r = rnd(s * 1.2, s * 3.2); fx.emit(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, { a0: a + 3.14, a1: a + 3.14, s0: r * 2.2, s1: r * 2.8, drag: 0, color: '230,80,80', l0: 0.34, l1: 0.42, z0: 1, z1: 2.4 }); });
      A.tween(850, eInOut, (k) => setMask(h, 1 - k));
    });
    A.at(4600, () => { A.restore(); A.popLogo(); audio.pop(); A.flash(0.4, '#fecaca'); A.ring(cx, cy, { color: '#ef4444', size: 60, scale: 4, dur: 600 }); A.dim(0); });
    A.finish(5100);
  },

  scarlet: (A) => {
    const { cx, cy, s, fx, audio, vw, vh } = A;
    let power = 0; let ang = 0;
    A.every(16, 3900, () => {
      ang += 0.09;
      for (let i = 0; i < 6; i++) {
        const a = ang * (1 + i * 0.07) + (i / 6) * 6.28; const r = s * (0.7 + 0.9 * Math.sin(ang * 0.6 + i)) * (0.4 + power);
        fx.emit(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9 + (power > 0.5 ? -26 : 0), 1, { a0: a + 1.57, a1: a + 1.57, s0: 40, s1: 120, color: rnd(0, 1) > 0.3 ? '255,40,70' : '255,150,170', l0: 0.4, l1: 0.9, z0: 2, z1: 5 * (0.4 + power), drag: 0.5 });
      }
    });
    A.at(0, () => { A.dim(0.55, 600); audio.shimmer(2); audio.hum(2, 0.12); A.tween(900, eInOut, (k) => { power = k; }); });
    A.every(220, 3300, () => { if (power > 0.3) { const a = rnd(0, 6.28); A.line(jag(cx + Math.cos(a) * s * 0.3, cy + Math.sin(a) * s * 0.3, cx + Math.cos(a) * s * 1.7, cy + Math.sin(a) * s * 1.7, 4, 12), { w: 2, color: '#ffd1d9', glow: '#ff1744', life: 220 }); audio.zap(0.15); } });
    A.at(1000, () => {
      audio.swell(1, true);
      const h = A.cloneLogo();
      h.animate([
        { transform: 'translate(0,0) rotate(0) scale(1)', filter: 'hue-rotate(0deg) brightness(1)' },
        { transform: 'translate(0,-28px) rotate(180deg) scale(1.2)', filter: 'hue-rotate(-30deg) brightness(1.6)', offset: 0.35 },
        { transform: 'translate(3px,-32px) rotate(540deg) scale(1.25)', filter: 'hue-rotate(20deg) brightness(1.9)', offset: 0.75 },
        { transform: 'translate(0,-30px) rotate(720deg) scale(1.2)', filter: 'hue-rotate(0deg) brightness(1.7)' }
      ], { duration: 1800, easing: 'ease-in-out', fill: 'forwards' });
      A.shake('sf-shake-s', 900);
    });
    A.at(2900, () => {
      audio.boom(0.8); audio.zap(0.6); A.flash(1, '#ffccd5'); A.shake('sf-shake-l', 800);
      A.ring(cx, cy, { color: '#ff3355', size: 60, scale: 8, dur: 800, w: 4 });
      fx.emit(cx, cy, 100, { s0: 120, s1: 520, color: '255,50,80', l0: 0.4, l1: 1, z0: 2, z1: 6 });
      fx.emit(cx, cy, 60, { s0: 150, s1: 600, streak: 0.04, color: '255,200,210', l0: 0.3, l1: 0.8 });
      A.host().animate([{ transform: 'translate(0,-30px) rotate(720deg) scale(1.2)' }, { transform: 'translate(0,0) rotate(1080deg) scale(1)' }], { duration: 450, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'forwards' });
      A.tween(500, eIn, (k) => { power = 1 - k; });
    });
    A.at(3500, () => { A.restore(); A.popLogo(); A.dim(0); });
    A.finish(3900);
  },

  marvel: (A) => {
    const { cx, cy, s, fx, audio, vw } = A;
    const orb = document.createElement('div');
    orb.style.cssText = 'position:fixed;left:0;top:0;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;opacity:0;background:radial-gradient(circle,#fff 0 22%,#fff3b0 38%,#ffb020 62%,rgba(255,80,0,0) 78%);box-shadow:0 0 40px 16px rgba(255,170,30,.8),0 0 90px 30px rgba(255,90,0,.5)';
    A.root().appendChild(orb);
    A.at(0, () => { A.dim(0.45, 500); audio.hum(1.4, 0.16); audio.charge(1, 0.25); });
    A.at(500, () => {
      audio.rise(0.8, 0.55);
      orb.style.opacity = '1';
      const sx = -60; const sy = cy - 160;
      A.tween(820, eIn, (k) => {
        const x = sx + (cx - sx) * k; const y = sy + (cy - sy) * k;
        orb.style.transform = `translate(${x}px,${y}px) scale(${0.6 + k * 0.9})`;
        fx.emit(x, y, 6, { s0: 10, s1: 80, color: '255,200,70', l0: 0.3, l1: 0.8, z0: 3, z1: 9, vx: -140, vy: 60 });
        fx.emit(x, y, 3, { s0: 20, s1: 120, streak: 0.04, color: '255,255,230', l0: 0.15, l1: 0.35, z0: 1.5, z1: 3 });
      });
    });
    A.at(1380, () => {
      orb.remove(); audio.boom(0.9); audio.zap(0.5); A.flash(1.3, '#fff1c2'); A.shake('sf-shake-l', 900);
      A.ring(cx, cy, { color: '#fde047', size: 70, scale: 9, dur: 900, w: 5 }); A.ring(cx, cy, { color: '#fff', size: 50, scale: 6, dur: 650, delay: 80 });
      fx.emit(cx, cy, 120, { s0: 100, s1: 600, color: '255,190,60', l0: 0.4, l1: 1.1, z0: 2, z1: 6 });
      fx.emit(cx, cy, 70, { s0: 150, s1: 700, streak: 0.05, color: '255,245,200', l0: 0.3, l1: 0.8 });
      const h = A.cloneLogo();
      h.animate([
        { transform: 'scale(1)', filter: 'brightness(5) saturate(1.4) drop-shadow(0 0 22px #ffd34a)', offset: 0 },
        { transform: 'scale(1.35)', filter: 'brightness(2.6) drop-shadow(0 0 18px #ffb020)', offset: 0.25 },
        { transform: 'scale(1.05)', filter: 'brightness(1.3) drop-shadow(0 0 10px #ffb020)', offset: 0.45 },
        { transform: 'scale(1.3)', filter: 'brightness(2.4) drop-shadow(0 0 18px #ffd34a)', offset: 0.65 },
        { transform: 'scale(1)', filter: 'brightness(1) drop-shadow(0 0 0 #000)', offset: 1 }
      ], { duration: 1700, fill: 'forwards' });
      A.every(90, 1500, () => { const a = rnd(0, 6.28); A.line(jag(cx, cy, cx + Math.cos(a) * s * 1.3, cy + Math.sin(a) * s * 1.3, 3, 8), { w: 1.8, color: '#fff7cc', glow: '#ffb020', life: 180 }); fx.emit(cx, cy, 3, { s0: 60, s1: 220, streak: 0.04, color: '255,220,120', l0: 0.2, l1: 0.5, z0: 1, z1: 2 }); });
      audio.hum(1.5, 0.2);
    });
    A.at(3200, () => { A.restore(); A.popLogo(); A.dim(0); });
    A.finish(3700);
  }
};

/* ---------------- manager ---------------- */
export default function EntranceManager({ enabled, choice }) {
  const [run, setRun] = useState(null);
  const choiceRef = useRef(choice);
  choiceRef.current = choice;
  const busy = useRef(false);

  useEffect(() => {
    if (!enabled || DONE) return undefined;
    let reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
    if (reduce) { DONE = true; return undefined; }
    const t = setTimeout(() => {
      const id = normalizeEntranceId(choiceRef.current) || 'shield';
      if (id === 'off') { DONE = true; return; }
      const el = document.querySelector('[data-sf-logo-target]');
      if (!el) return;
      DONE = true; busy.current = true;
      setRun({ id, el });
    }, 700);
    return () => clearTimeout(t);
  }, [enabled]);

  useEffect(() => {
    const h = (e) => {
      if (busy.current) return;
      const el = document.querySelector('[data-sf-logo-target]');
      if (!el) return;
      const id = normalizeEntranceId((e.detail && e.detail.id) || choiceRef.current) || 'shield';
      if (id === 'off') return;
      busy.current = true;
      setRun({ id, el });
    };
    window.addEventListener('sf-entrance-preview', h);
    return () => window.removeEventListener('sf-entrance-preview', h);
  }, []);

  if (!run) return null;
  const end = () => { busy.current = false; setRun(null); };
  return createPortal(
    run.id === 'shield' ? <ShieldScene target={run.el} onEnd={end} /> : <GenericScene id={run.id} target={run.el} onEnd={end} />,
    document.body
  );
}
