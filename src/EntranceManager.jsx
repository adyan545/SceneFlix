import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ShieldScene } from './ShieldEntrance.jsx';

export const ENTRANCES = [
  { id: 'shield', name: 'Captain America Shield', desc: 'Spinning vibranium shield hits the logo' },
  { id: 'thunder', name: 'Thunder Strike', desc: 'A real lightning bolt strikes the logo' },
  { id: 'repulsor', name: 'Repulsor Blast', desc: 'Energy beam blasts the logo' },
  { id: 'web', name: 'Web Slinger', desc: 'Webs yank the logo down and back' },
  { id: 'portal', name: 'Sorcerer Portal', desc: 'Spark portal swallows and returns the logo' },
  { id: 'glass', name: 'Glass Shatter', desc: 'Impact cracks the whole screen' },
  { id: 'meteor', name: 'Meteor Strike', desc: 'Fireball crashes into the logo' },
  { id: 'claws', name: 'Claw Slash', desc: 'Steel claws slice across the screen' },
  { id: 'snap', name: 'Dust Snap', desc: 'Logo turns to ash and reforms' },
  { id: 'quake', name: 'Earthquake Smash', desc: 'Ground cracks and slams the logo' }
];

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
    const A = { target, vw, vh, rect, s, cx, cy, audio, fx, at, tween, every, shake, flash, dim, line, ring, cloneLogo, restore, popLogo, finish, mk, svg: () => svgRef.current, root: () => rootRef.current, host: () => hostRef.current };
    (SCRIPTS[id] || SCRIPTS.thunder)(A);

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

/* ---------------- the 9 scripted entrances ---------------- */
const SCRIPTS = {
  thunder: (A) => {
    const { cx, cy, s, fx, audio } = A;
    A.at(0, () => { A.dim(1); audio.rumble(1.4, 0.4); });
    A.at(350, () => { A.flash(0.35, '#93c5fd'); audio.thunder(0.35); });
    A.at(950, () => A.flash(0.5, '#bfdbfe'));
    A.at(1400, () => {
      const x0 = cx + rnd(-70, 70);
      A.line(jag(x0, -10, cx, cy, 7, 60), { w: 5, glow: '#38bdf8', life: 700 });
      for (let i = 0; i < 3; i++) { const p = jag(x0, -10, cx, cy, 5, 60)[rnd(10, 30) | 0]; A.line(jag(p[0], p[1], p[0] + rnd(-120, 120), p[1] + rnd(60, 200), 5, 30), { w: 2, life: 600 }); }
      A.flash(1.2, '#e0f2fe'); audio.thunder(1); audio.zap(0.6); A.shake('sf-shake-l', 900);
      fx.emit(cx, cy, 70, { s0: 150, s1: 520, streak: 0.04, color: '190,230,255', l0: 0.3, l1: 0.8, g: 500, z0: 1.2, z1: 2.4 });
      A.ring(cx, cy, { color: '#7dd3fc', size: 70, scale: 5, dur: 700 });
      try { A.target.animate([{ transform: 'translate(0,0)', filter: 'brightness(4) drop-shadow(0 0 14px #7dd3fc)' }, { transform: 'translate(-3px,2px)', filter: 'brightness(2.4) drop-shadow(0 0 10px #38bdf8)' }, { transform: 'translate(3px,-2px)', filter: 'brightness(3) drop-shadow(0 0 12px #7dd3fc)' }, { transform: 'translate(-2px,-1px)', filter: 'brightness(1.8)' }, { transform: 'translate(0,0)', filter: 'brightness(1)' }], { duration: 900 }); } catch {}
      A.every(80, 1000, () => {
        const a = rnd(0, 6.28); const r = rnd(s * 0.3, s * 0.9);
        A.line(jag(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 8), { w: 1.6, life: 160 });
        fx.emit(cx, cy, 3, { s0: 60, s1: 220, streak: 0.04, color: '200,235,255', l0: 0.2, l1: 0.5, z0: 1, z1: 1.8 });
      });
      audio.crackle(1, 0.25);
    });
    A.at(2500, () => fx.emit(cx, cy, 26, { s0: 8, s1: 30, vy: -40, drag: 0.2, color: '150,150,160', add: false, l0: 1, l1: 2, z0: 5, z1: 11, grow: 1.5, a0: -2.5, a1: -0.6 }));
    A.at(3200, () => A.dim(0));
    A.finish(3900);
  },

  repulsor: (A) => {
    const { cx, cy, s, fx, audio, vw } = A;
    const beamY = cy;
    A.at(0, () => { audio.charge(0.95, 0.3); A.dim(0.55, 500); });
    A.every(30, 900, (k) => fx.emit(26, beamY, 2, { a0: -3.3, a1: -2.9, s0: 20, s1: 40, vx: 160 * (1 - k), color: '120,230,255', l0: 0.15, l1: 0.3, z0: 2, z1: 5 + k * 5 }));
    A.at(950, () => {
      audio.boom(0.7); audio.zap(0.5);
      const b = document.createElement('div');
      b.style.cssText = `position:fixed;left:0;top:${beamY - 9}px;height:18px;width:${cx - s * 0.45}px;transform-origin:left center;border-radius:9px;background:linear-gradient(180deg,rgba(0,200,255,0) 0,rgba(125,235,255,.9) 28%,#fff 50%,rgba(125,235,255,.9) 72%,rgba(0,200,255,0) 100%);box-shadow:0 0 28px 8px rgba(56,189,248,.8),0 0 70px 18px rgba(14,165,233,.45)`;
      A.root().appendChild(b);
      b.animate([{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: 0.25 }, { transform: 'scaleX(1) scaleY(1.4)', opacity: 1, offset: 0.7 }, { transform: 'scaleX(1) scaleY(.1)', opacity: 0 }], { duration: 520, fill: 'forwards' });
      setTimeout(() => b.remove(), 700);
      const ix = cx - s * 0.45;
      A.at(90, () => {
        A.flash(1, '#cffafe'); A.shake('sf-shake-l', 700);
        fx.emit(ix, cy, 90, { s0: 120, s1: 520, streak: 0.045, color: '170,240,255', l0: 0.25, l1: 0.7, a0: -1.6, a1: 1.6, g: 200 });
        fx.emit(ix, cy, 30, { s0: 40, s1: 140, color: '255,255,255', l0: 0.2, l1: 0.5, z0: 3, z1: 8 });
        A.ring(ix, cy, { color: '#a5f3fc', size: 60, scale: 6, dur: 650 });
        const h = A.cloneLogo();
        h.animate([
          { transform: 'translate(0,0) rotate(0) scale(1)', offset: 0, easing: 'cubic-bezier(.1,.8,.3,1)' },
          { transform: 'translate(70px,34px) rotate(32deg) scale(.88)', offset: 0.22, easing: 'ease-in-out' },
          { transform: 'translate(-9px,-4px) rotate(-8deg) scale(1.04)', offset: 0.55, easing: 'ease-in-out' },
          { transform: 'translate(3px,1px) rotate(2deg) scale(1)', offset: 0.8 },
          { transform: 'translate(0,0) rotate(0) scale(1)' }
        ], { duration: 1500, fill: 'forwards' });
        A.every(60, 900, () => fx.emit(cx, cy, 2, { s0: 20, s1: 90, color: '120,230,255', l0: 0.2, l1: 0.4, z0: 1, z1: 3 }));
      });
    });
    A.at(2700, () => { A.restore(); A.popLogo(); audio.snap(); A.dim(0); });
    A.finish(3300);
  },

  web: (A) => {
    const { cx, cy, s, fx, audio, vw, vh } = A;
    const anchors = [[-10, vh + 10], [vw + 10, vh + 10]];
    const st = { p: 0, ly: 0, sag: 60, alpha: 1 };
    const grp = A.mk('g', { fill: 'none', 'stroke-linecap': 'round' });
    const paths = anchors.map(() => { const p = A.mk('path', { stroke: 'rgba(250,250,255,.92)', 'stroke-width': '2', style: 'filter:drop-shadow(0 0 3px rgba(255,255,255,.7))' }); grp.appendChild(p); return p; });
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
    A.at(300, () => { audio.thwip(); audio.thwip(0.05); A.tween(240, eOut, (k) => { st.p = k; draw(); }); });
    A.at(560, () => {
      A.shake('sf-shake-s', 400); audio.pop();
      const web = A.mk('g', { fill: 'none', stroke: 'rgba(255,255,255,.9)', 'stroke-width': '1.2' });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; web.appendChild(A.mk('line', { x1: cx, y1: cy, x2: cx + Math.cos(a) * s * 0.85, y2: cy + Math.sin(a) * s * 0.85 })); }
      [0.35, 0.6, 0.85].forEach((r) => web.appendChild(A.mk('circle', { cx, cy, r: s * r * 0.9 })));
      A.svg().appendChild(web);
      web.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 0.8 }], { duration: 2300, fill: 'forwards' });
      setTimeout(() => web.remove(), 2400);
      fx.emit(cx, cy, 20, { s0: 40, s1: 160, color: '255,255,255', l0: 0.2, l1: 0.5, z0: 1, z1: 2.5 });
      A.cloneLogo();
    });
    A.at(850, () => {
      audio.creak(0.8);
      const h = A.host(); const floor = vh - 150 - cy;
      A.tween(700, eIn, (k) => { st.ly = floor * k; st.sag = 60 * (1 - k); h.style.transform = `translate(0,${st.ly}px) rotate(${k * 30}deg)`; draw(); });
    });
    A.at(1650, () => A.shake('sf-shake-s', 400));
    A.at(2000, () => {
      audio.snap(); audio.whoosh(0.5, 0.4);
      const h = A.host(); const floor = vh - 150 - cy;
      A.tween(600, (k) => { const c1 = 1.70158 * 1.4; return 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); }, (k) => {
        st.ly = floor * (1 - k); st.sag = 60 * k * (1 - k) * 2; h.style.transform = `translate(0,${st.ly}px) rotate(${30 * (1 - k)}deg)`; draw();
      }, () => { st.ly = 0; });
    });
    A.at(2650, () => {
      A.restore(); A.popLogo(); audio.snap();
      A.tween(260, eIn, (k) => { st.p = 1 - k; st.alpha = 1 - k; draw(); });
      fx.emit(cx, cy, 14, { s0: 40, s1: 120, color: '255,255,255', l0: 0.2, l1: 0.4, z0: 1, z1: 2 });
    });
    A.at(3000, () => grp.remove());
    A.finish(3100);
  },

  portal: (A) => {
    const { cx, cy, s, fx, audio } = A;
    const st = { R: 0 };
    const glow = document.createElement('div');
    glow.style.cssText = `position:fixed;left:${cx}px;top:${cy}px;width:${s * 3}px;height:${s * 3}px;margin:${-s * 1.5}px 0 0 ${-s * 1.5}px;border-radius:50%;opacity:0;background:radial-gradient(circle,rgba(0,0,0,.92) 0 30%,rgba(255,140,30,.35) 48%,rgba(255,90,0,0) 70%)`;
    A.root().appendChild(glow);
    let open = true; let spin = 0;
    A.every(16, 3700, () => {
      if (st.R < 2) return;
      spin += 0.2;
      for (let i = 0; i < 6; i++) {
        const a = rnd(0, 6.28); const r = st.R;
        fx.emit(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1.0, 1, { a0: a + 1.57, a1: a + 1.57, s0: 140, s1: 260, streak: 0.05, color: rnd(0, 1) > 0.4 ? '255,170,50' : '255,230,150', l0: 0.25, l1: 0.5, z0: 1, z1: 2.6, drag: 0 });
      }
    });
    const setR = (r) => { st.R = r; const sc = Math.max(0.01, r / (s * 1.2)); glow.style.opacity = r > 2 ? '1' : '0'; glow.style.transform = `scale(${sc})`; };
    A.at(0, () => { audio.shimmer(1.6); audio.crackle(1, 0.2); A.tween(550, eOut, (k) => setR(s * 1.2 * k)); });
    A.at(750, () => { audio.swell(0.8, true); const h = A.cloneLogo(); h.animate([{ transform: 'scale(1) rotate(0)', opacity: 1 }, { transform: 'scale(.05) rotate(540deg)', opacity: 0.2 }], { duration: 650, easing: 'ease-in', fill: 'forwards' }); A.shake('sf-shake-s', 500); });
    A.at(1450, () => { A.tween(280, eIn, (k) => setR(s * 1.2 * (1 - k))); fx.emit(cx, cy, 50, { s0: 80, s1: 320, streak: 0.04, color: '255,190,80', l0: 0.3, l1: 0.8 }); audio.pop(); });
    A.at(2250, () => { audio.shimmer(1.2); A.tween(350, eOut, (k) => setR(s * 1.2 * k)); });
    A.at(2650, () => {
      audio.boom(0.35); audio.pop();
      const h = A.host(); h.style.opacity = '1';
      h.animate([{ transform: 'scale(.05) rotate(-540deg)', opacity: 0.2 }, { transform: 'scale(1.3) rotate(20deg)', opacity: 1, offset: 0.7 }, { transform: 'scale(1) rotate(0)', opacity: 1 }], { duration: 500, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
      A.flash(0.6, '#fed7aa'); A.ring(cx, cy, { color: '#fdba74', size: 70, scale: 5, dur: 700 });
      fx.emit(cx, cy, 60, { s0: 120, s1: 420, streak: 0.04, color: '255,190,80', l0: 0.3, l1: 0.8 });
    });
    A.at(3150, () => { A.restore(); A.tween(300, eIn, (k) => setR(s * 1.2 * (1 - k))); });
    A.at(3500, () => glow.remove());
    A.finish(3600);
  },

  glass: (A) => {
    const { cx, cy, s, fx, audio, vw, vh } = A;
    A.at(500, () => {
      audio.glass(); A.flash(0.7, '#fff'); A.shake('sf-shake-l', 800);
      const g = A.mk('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      const mainPts = [];
      const N = 15;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 6.28 + rnd(-0.18, 0.18);
        const len = Math.hypot(vw, vh) * rnd(0.55, 1.1);
        const pts = jag(cx, cy, cx + Math.cos(a) * len, cy + Math.sin(a) * len, 6, 18);
        mainPts.push(pts);
        const d = pathOf(pts);
        const shade = A.mk('path', { d, stroke: 'rgba(0,0,0,.55)', 'stroke-width': '3', transform: 'translate(1.5,1.5)', pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1' });
        const lite = A.mk('path', { d, stroke: 'rgba(255,255,255,.95)', 'stroke-width': '1.3', pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1', style: 'filter:drop-shadow(0 0 2px rgba(255,255,255,.8))' });
        g.appendChild(shade); g.appendChild(lite);
        const delay = rnd(0, 120);
        [shade, lite].forEach((p) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: rnd(350, 600), delay, easing: 'cubic-bezier(.1,.8,.2,1)', fill: 'forwards' }));
        for (let b = 0; b < 3; b++) {
          const q = pts[(rnd(8, pts.length - 8)) | 0];
          const ba = a + rnd(-1, 1);
          const bd = pathOf(jag(q[0], q[1], q[0] + Math.cos(ba) * rnd(40, 160), q[1] + Math.sin(ba) * rnd(40, 160), 4, 10));
          const bp = A.mk('path', { d: bd, stroke: 'rgba(255,255,255,.7)', 'stroke-width': '.9', pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1' });
          g.appendChild(bp);
          bp.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 400, delay: 150 + rnd(0, 200), fill: 'forwards' });
        }
      }
      [0.12, 0.22, 0.38].forEach((f) => {
        const r = Math.hypot(vw, vh) * f;
        const pts = mainPts.map((p) => p[Math.min(p.length - 1, Math.floor(p.length * f))]);
        const d = pathOf(pts) + 'Z';
        const rp = A.mk('path', { d, stroke: 'rgba(255,255,255,.55)', 'stroke-width': '.9', fill: 'rgba(255,255,255,.03)' });
        rp.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, delay: 200 + f * 600, fill: 'forwards' });
        g.appendChild(rp);
      });
      A.svg().appendChild(g);
      g.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 2800, fill: 'forwards' });
      setTimeout(() => g.remove(), 2900);
      fx.emit(cx, cy, 40, { s0: 80, s1: 360, streak: 0.03, color: '255,255,255', l0: 0.3, l1: 0.9, g: 700, z0: 0.8, z1: 1.8 });
      A.cloneLogo().animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-4px,3px)' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(0,0)' }], { duration: 400 });
    });
    A.at(1500, () => { audio.tinkle(); fx.emit(vw / 2, 0, 60, { jx: vw / 2, a0: 1.3, a1: 1.8, s0: 20, s1: 120, g: 900, streak: 0.03, color: '230,240,255', l0: 0.6, l1: 1.4, z0: 0.8, z1: 1.6 }); });
    A.at(2300, () => { A.shake('sf-shake-s', 400); audio.glass(0.2); });
    A.at(3000, () => { A.restore(); });
    A.finish(3400);
  },

  meteor: (A) => {
    const { cx, cy, s, fx, audio, vw } = A;
    const head = document.createElement('div');
    head.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;opacity:0;background:radial-gradient(circle,#fff 0 18%,#ffe08a 32%,#ff8a1f 58%,rgba(255,60,0,0) 75%);box-shadow:0 0 40px 14px rgba(255,120,20,.7)';
    A.root().appendChild(head);
    const sx = vw + 80; const sy = -80;
    A.at(100, () => {
      audio.rise(1, 0.55); A.dim(0.4, 500);
      head.style.opacity = '1';
      A.tween(950, eIn, (k) => {
        const x = sx + (cx - sx) * k; const y = sy + (cy - sy) * k;
        head.style.transform = `translate(${x}px,${y}px) scale(${0.5 + k * 0.9})`;
        fx.emit(x, y, 5, { s0: 10, s1: 90, color: '255,140,30', l0: 0.3, l1: 0.8, z0: 3, z1: 8, vx: 160, vy: -70 });
        fx.emit(x, y, 3, { s0: 5, s1: 40, color: '255,230,150', l0: 0.15, l1: 0.35, z0: 2, z1: 4 });
        fx.emit(x, y, 2, { s0: 10, s1: 40, color: '40,40,40', add: false, l0: 0.8, l1: 1.6, z0: 6, z1: 14, vx: 120, vy: -50, grow: 1 });
      });
    });
    A.at(1050, () => {
      head.remove(); audio.boom(1); audio.crackle(1.2, 0.3);
      A.flash(1.2, '#ffd9a0'); A.shake('sf-shake-l', 1100);
      fx.emit(cx, cy, 140, { s0: 80, s1: 620, color: '255,150,30', l0: 0.4, l1: 1.2, z0: 2, z1: 7, g: 200 });
      fx.emit(cx, cy, 60, { s0: 60, s1: 420, color: '255,235,170', l0: 0.2, l1: 0.6, z0: 2, z1: 5 });
      fx.emit(cx, cy, 60, { s0: 120, s1: 700, streak: 0.05, color: '255,200,90', l0: 0.4, l1: 1, g: 900, z0: 1, z1: 2.2 });
      fx.emit(cx, cy, 45, { s0: 20, s1: 160, color: '35,35,35', add: false, l0: 1.2, l1: 2.4, z0: 8, z1: 18, grow: 1.6, a0: -3.4, a1: 0.2, vy: -40 });
      A.ring(cx, cy, { color: '#fdba74', size: 70, scale: 9, dur: 900, w: 4 });
      A.ring(cx, cy, { color: '#fff', size: 50, scale: 6, dur: 650, delay: 80 });
      const h = A.cloneLogo();
      h.animate([
        { transform: 'translate(0,0) rotate(0)', filter: 'brightness(4) sepia(1) saturate(4)', offset: 0 },
        { transform: 'translate(-8px,6px) rotate(-14deg)', filter: 'brightness(2) sepia(.8) saturate(3)', offset: 0.2 },
        { transform: 'translate(5px,-3px) rotate(6deg)', filter: 'brightness(1.4) sepia(.4)', offset: 0.5 },
        { transform: 'translate(0,0) rotate(0)', filter: 'brightness(1)' }
      ], { duration: 1300, fill: 'forwards' });
    });
    A.every(70, 1900, () => A.fx.emit(cx, cy + 4, 3, { s0: 20, s1: 90, a0: -2.2, a1: -0.9, color: '255,160,50', l0: 0.6, l1: 1.4, z0: 1, z1: 2.6, g: -40, vx: 0 }));
    A.at(2000, () => A.every(80, 1500, () => A.fx.emit(cx, cy, 2, { s0: 15, s1: 60, a0: -2.2, a1: -0.9, color: '255,140,40', l0: 0.8, l1: 1.6, z0: 1, z1: 2.4 })));
    A.at(2800, () => { A.restore(); A.dim(0); });
    A.finish(3600);
  },

  claws: (A) => {
    const { cx, cy, s, fx, audio, vw, vh } = A;
    A.at(250, () => { audio.snikt(); A.dim(0.5, 400); fx.emit(cx - 40, cy - 60, 12, { s0: 30, s1: 120, color: '230,240,255', l0: 0.2, l1: 0.4, z0: 1, z1: 2 }); });
    const sweep = (ang, off, delay) => {
      for (let i = -1; i <= 1; i++) {
        const nx = -Math.sin(ang); const ny = Math.cos(ang);
        const px = cx + nx * (i * s * 0.55 + off); const py = cy + ny * (i * s * 0.55 + off);
        const L = Math.hypot(vw, vh);
        const p1 = [px - Math.cos(ang) * L, py - Math.sin(ang) * L];
        const p2 = [px + Math.cos(ang) * L, py + Math.sin(ang) * L];
        const g = A.mk('g', { fill: 'none', 'stroke-linecap': 'round' });
        const glow = A.mk('line', { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: '#ff7a18', 'stroke-width': 9, opacity: '.55', style: 'filter:blur(5px)', pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1' });
        const core = A.mk('line', { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: '#fff', 'stroke-width': 2.6, pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1' });
        g.appendChild(glow); g.appendChild(core); A.svg().appendChild(g);
        const d = delay + (i + 1) * 55;
        [glow, core].forEach((l) => l.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 160, delay: d, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }));
        g.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: 1500, delay: d, fill: 'both' });
        core.animate([{ stroke: '#fff' }, { stroke: '#ffb36b', offset: 0.25 }, { stroke: '#ff5a1a' }], { duration: 1500, delay: d, fill: 'both' });
        setTimeout(() => g.remove(), d + 1700);
        setTimeout(() => { audio.slash(); }, d);
      }
    };
    A.at(750, () => {
      sweep(0.75, 0, 0);
      A.at(180, () => {
        A.shake('sf-shake-s', 450); A.flash(0.45, '#fff');
        fx.emit(cx, cy, 80, { s0: 150, s1: 520, streak: 0.04, color: '255,190,100', l0: 0.25, l1: 0.8, g: 500, z0: 1, z1: 2.2, a0: 0.2, a1: 1.4 });
        const h = A.cloneLogo();
        h.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(5px,-5px)' }, { transform: 'translate(-3px,3px)' }, { transform: 'translate(0,0)' }], { duration: 380 });
      });
    });
    A.at(1500, () => {
      sweep(-0.75, 0, 0);
      A.at(180, () => {
        A.shake('sf-shake-s', 450); A.flash(0.4, '#fff');
        fx.emit(cx, cy, 80, { s0: 150, s1: 520, streak: 0.04, color: '255,190,100', l0: 0.25, l1: 0.8, g: 500, z0: 1, z1: 2.2, a0: 1.7, a1: 2.9 });
        A.host().animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-5px,-5px)' }, { transform: 'translate(3px,3px)' }, { transform: 'translate(0,0)' }], { duration: 380 });
      });
    });
    A.at(3000, () => { A.restore(); A.dim(0); });
    A.finish(3500);
  },

  snap: (A) => {
    const { cx, cy, s, fx, audio } = A;
    const L = A.rect.left; const T = A.rect.top;
    const setMask = (h, p) => { const m = `linear-gradient(90deg,transparent ${p * 100 - 12}%,#000 ${p * 100 + 12}%)`; h.style.webkitMaskImage = m; h.style.maskImage = m; };
    A.at(0, () => { audio.rumble(1.4, 0.45); A.dim(0.35, 500); });
    A.at(600, () => {
      audio.swell(1.4, false); A.shake('sf-shake-s', 500);
      const h = A.cloneLogo(); setMask(h, 0);
      A.tween(1400, eInOut, (k) => {
        setMask(h, k);
        const x = L + s * k;
        for (let i = 0; i < 6; i++) {
          const yy = T + rnd(0, s);
          const dark = rnd(0, 1) > 0.5;
          fx.emit(x, yy, 1, { a0: -0.9, a1: 0.2, s0: 20, s1: 140, vx: 90, vy: -30, g: -25, drag: 0.15, color: dark ? '70,40,40' : '220,70,70', add: !dark, l0: 1, l1: 2.2, z0: 1, z1: 2.8 });
        }
      });
    });
    A.at(2250, () => audio.crackle(0.5, 0.15));
    A.at(2700, () => {
      audio.swell(1.0, true); A.shake('sf-shake-s', 400);
      const h = A.host(); setMask(h, 1);
      A.every(30, 700, () => {
        const a = rnd(0, 6.28); const r = rnd(s * 1.2, s * 3.2);
        const x = cx + Math.cos(a) * r; const y = cy + Math.sin(a) * r;
        fx.emit(x, y, 3, { a0: a + 3.14, a1: a + 3.14, s0: r * 2.2, s1: r * 2.8, drag: 0, color: '230,80,80', l0: 0.34, l1: 0.42, z0: 1, z1: 2.4 });
      });
      A.tween(850, eInOut, (k) => setMask(h, 1 - k));
    });
    A.at(3600, () => { A.restore(); A.popLogo(); audio.pop(); A.flash(0.4, '#fecaca'); A.ring(cx, cy, { color: '#ef4444', size: 60, scale: 4, dur: 600 }); A.dim(0); });
    A.finish(4100);
  },

  quake: (A) => {
    const { cx, cy, s, fx, audio, vw, vh } = A;
    const crack = (pts, delay, w = 3) => {
      const d = pathOf(pts);
      const g = A.mk('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      const dark = A.mk('path', { d, stroke: '#000', 'stroke-width': w, pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1' });
      const edge = A.mk('path', { d, stroke: 'rgba(255,170,90,.5)', 'stroke-width': w * 0.4, pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': '1', transform: 'translate(1,0)' });
      g.appendChild(dark); g.appendChild(edge); A.svg().appendChild(g);
      [dark, edge].forEach((p) => p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 520, delay, easing: 'cubic-bezier(.1,.8,.2,1)', fill: 'forwards' }));
      g.animate([{ opacity: 1 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 3000, delay, fill: 'both' });
      setTimeout(() => g.remove(), 3200 + delay);
    };
    const hop = (h, up, rot) => h.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${rnd(-6, 6)}px,${-up}px) rotate(${rot}deg)`, offset: 0.4, easing: 'ease-in' }, { transform: 'translate(0,0) rotate(0)' }], { duration: 520 });
    const dust = (n) => fx.emit(vw / 2, vh, n, { jx: vw / 2, jy: 10, a0: -2.1, a1: -1.0, s0: 40, s1: 220, color: '120,105,90', add: false, l0: 1, l1: 2.2, z0: 8, z1: 20, grow: 1.4, drag: 0.8 });
    A.at(0, () => { audio.rumble(1.6, 0.5); A.shake('sf-shake-s', 600); });
    A.at(500, () => {
      audio.boom(0.8); A.shake('sf-shake-l', 900); dust(40);
      crack(jag(vw * 0.5, vh, vw * 0.45, vh * 0.55, 6, 26), 0, 4);
      crack(jag(vw * 0.5, vh, vw * 0.7, vh * 0.7, 5, 22), 60, 3);
      const h = A.cloneLogo(); hop(h, 16, 6);
    });
    A.at(1300, () => {
      audio.boom(0.95); audio.thud(0.6, 0.1); A.shake('sf-shake-l', 1000); dust(55);
      crack(jag(vw * 0.45, vh * 0.55, cx + 20, cy + s, 6, 30), 0, 4);
      crack(jag(vw * 0.45, vh * 0.55, vw * 0.2, vh * 0.4, 5, 24), 80, 3);
      fx.emit(vw / 2, 0, 50, { jx: vw / 2, a0: 1.2, a1: 1.9, s0: 20, s1: 120, g: 900, color: '90,80,70', add: false, l0: 0.8, l1: 1.6, z0: 2, z1: 6, drag: 0.1 });
      hop(A.host(), 34, -10);
    });
    A.at(2100, () => {
      audio.boom(1); audio.thud(0.7, 0.12); audio.thud(0.5, 0.3); A.shake('sf-shake-l', 1300); A.flash(0.3, '#ffe0b0'); dust(90);
      crack(jag(cx, cy + s * 0.6, cx, cy - 2, 4, 14), 0, 3);
      fx.emit(vw / 2, 0, 80, { jx: vw / 2, a0: 1.2, a1: 1.9, s0: 20, s1: 140, g: 1000, color: '110,95,80', add: false, l0: 0.9, l1: 1.8, z0: 2, z1: 7, drag: 0.1 });
      A.host().animate([
        { transform: 'translate(0,0) rotate(0)', offset: 0, easing: 'cubic-bezier(.2,.7,.4,1)' },
        { transform: 'translate(10px,-110px) rotate(180deg)', offset: 0.45, easing: 'cubic-bezier(.5,0,.9,.6)' },
        { transform: 'translate(0,0) rotate(360deg)', offset: 0.85 },
        { transform: 'translate(0,-10px) rotate(360deg)', offset: 0.93 },
        { transform: 'translate(0,0) rotate(360deg)' }
      ], { duration: 1000 });
    });
    A.at(3200, () => { A.restore(); });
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
      const id = choiceRef.current || 'shield';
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
      const id = (e.detail && e.detail.id) || choiceRef.current || 'shield';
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
