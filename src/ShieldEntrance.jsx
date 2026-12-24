import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

// Plays once per app open, no skip button. A spinning shield hits the app logo,
// knocks it off the header, it falls to the bottom and flies back into place.
let SHIELD_DONE = false;
const rnd = (a, b) => a + Math.random() * (b - a);

const STAR = (() => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 34 : 13.6;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(100 + r * Math.cos(a)).toFixed(2)},${(100 + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
})();

function ShieldArt() {
  return (
    <svg viewBox="0 0 200 200" width="100%" height="100%" style={{ display: 'block' }}>
      <defs>
        <linearGradient id="shRim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f5f7fa" />
          <stop offset=".45" stopColor="#9aa3ad" />
          <stop offset="1" stopColor="#4b535c" />
        </linearGradient>
        <radialGradient id="shRed" cx=".35" cy=".3" r="1">
          <stop offset="0" stopColor="#e11d2e" />
          <stop offset="1" stopColor="#7a0716" />
        </radialGradient>
        <radialGradient id="shWhite" cx=".35" cy=".3" r="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#b9bfc7" />
        </radialGradient>
        <radialGradient id="shBlue" cx=".35" cy=".3" r="1">
          <stop offset="0" stopColor="#2f5fd0" />
          <stop offset="1" stopColor="#0a1c5a" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="99" fill="url(#shRim)" />
      <circle cx="100" cy="100" r="93" fill="#2a2f36" />
      <circle cx="100" cy="100" r="91" fill="url(#shRed)" />
      <circle cx="100" cy="100" r="71" fill="#4a0a12" />
      <circle cx="100" cy="100" r="69.5" fill="url(#shWhite)" />
      <circle cx="100" cy="100" r="55" fill="#4a0a12" />
      <circle cx="100" cy="100" r="53.5" fill="url(#shRed)" />
      <circle cx="100" cy="100" r="42" fill="#06103a" />
      <circle cx="100" cy="100" r="40.5" fill="url(#shBlue)" />
      <polygon points={STAR} fill="#f4f6f8" stroke="#aeb6c0" strokeWidth=".6" />
      <circle cx="100" cy="100" r="91" fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="1.2" />
      <path d="M30 70 A76 76 0 0 1 70 30" fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="2" strokeLinecap="round" />
      <path d="M150 168 A76 76 0 0 0 176 140" fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="2" strokeLinecap="round" />
      <path d="M120 40 l14 8 M60 150 l-10 12 M158 96 l10 3" stroke="rgba(0,0,0,.25)" strokeWidth=".8" strokeLinecap="round" />
    </svg>
  );
}

function Shield({ wrapRef, spinRef, D, ghost }) {
  return (
    <div
      ref={wrapRef}
      style={{
        position: 'fixed', left: 0, top: 0, width: D, height: D, margin: `${-D / 2}px 0 0 ${-D / 2}px`,
        opacity: 0, willChange: 'transform', pointerEvents: 'none',
        filter: ghost ? `blur(${ghost}px)` : 'drop-shadow(0 10px 10px rgba(0,0,0,.65))'
      }}
    >
      <div ref={spinRef} style={{ width: '100%', height: '100%', willChange: 'transform' }}>
        <ShieldArt />
      </div>
      {!ghost && (
        <div
          style={{
            position: 'absolute', inset: 0, borderRadius: '50%', pointerEvents: 'none',
            background: 'radial-gradient(circle at 30% 24%,rgba(255,255,255,.6),rgba(255,255,255,0) 42%)',
            boxShadow: 'inset -7px -9px 16px rgba(0,0,0,.5), inset 4px 5px 10px rgba(255,255,255,.28)'
          }}
        />
      )}
    </div>
  );
}

const shakeRoot = (cls, ms) => {
  const r = document.getElementById('root');
  if (!r) return;
  r.classList.remove('sf-shake-s', 'sf-shake-l');
  void r.offsetWidth;
  r.classList.add(cls);
  setTimeout(() => r.classList.remove(cls), ms);
};

function makeAudio() {
  let ctx = null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { ctx = new AC(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); }
  } catch {}
  const noise = (dur) => {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  };
  const whoosh = (dur = 0.6, vol = 0.5) => {
    if (!ctx) return;
    try {
      const s = ctx.createBufferSource(); s.buffer = noise(dur);
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
      f.frequency.setValueAtTime(300, ctx.currentTime);
      f.frequency.exponentialRampToValueAtTime(2800, ctx.currentTime + dur * 0.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(vol, ctx.currentTime + dur * 0.7);
      g.gain.linearRampToValueAtTime(0.001, ctx.currentTime + dur);
      s.connect(f); f.connect(g); g.connect(ctx.destination); s.start();
    } catch {}
  };
  const clang = () => {
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      [880, 1318, 2430, 4700, 7800].forEach((fr, i) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.5 / (i + 1.2), t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 1.1 - i * 0.12);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1.2);
      });
      const s = ctx.createBufferSource(); s.buffer = noise(0.08);
      const g2 = ctx.createGain(); g2.gain.setValueAtTime(0.7, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      s.connect(g2); g2.connect(ctx.destination); s.start(t);
    } catch {}
  };
  const thud = (vol = 0.5) => {
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.16);
      const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.22);
    } catch {}
  };
  const snap = () => {
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.setValueAtTime(1800, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.07);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.12);
    } catch {}
  };
  const close = () => { try { ctx && ctx.close(); } catch {} };
  return { whoosh, clang, thud, snap, close };
}

export function ShieldScene({ target, onEnd }) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const D = Math.min(vw * 0.3, 118);
  const w0 = useRef(null); const s0 = useRef(null);
  const w1 = useRef(null); const s1 = useRef(null);
  const w2 = useRef(null); const s2 = useRef(null);
  const cloneHost = useRef(null);
  const [fx, setFx] = useState(0);
  const [flash, setFlash] = useState(0);
  const [pop, setPop] = useState(0);
  const L = useRef(target.getBoundingClientRect());

  useEffect(() => {
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    const audio = makeAudio();
    const rect = L.current;
    const s = rect.width;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const wraps = [w0.current, w1.current, w2.current];
    const spins = [s0.current, s1.current, s2.current];
    const delays = [0, 38, 76];
    const alphas = [1, 0.35, 0.18];

    const animAll = (fnKeys, spinKeys, opts) => {
      wraps.forEach((w, i) => {
        if (!w || !w.animate) return;
        w.style.opacity = String(alphas[i]);
        w.animate(fnKeys, { ...opts, delay: delays[i], fill: 'both' });
        if (spins[i]) spins[i].animate(spinKeys, { ...opts, delay: delays[i], fill: 'both', easing: 'linear' });
      });
    };

    // 1. shield is thrown from the right, spinning toward the camera
    const sx = Math.min(vw + D * 0.4, cx + vw * 0.45); const sy = vh + D;
    const ex = cx + D * 0.3; const ey = cy;
    const mx = cx + (sx - cx) * 0.5 + 30; const my = cy + (sy - cy) * 0.5;
    const FLIGHT = 640;
    at(250, () => {
      audio.whoosh(0.7, 0.55);
      animAll(
        [
          { transform: `translate(${sx}px,${sy}px) perspective(700px) rotateX(64deg) scale(.5)`, offset: 0 },
          { transform: `translate(${mx}px,${my}px) perspective(700px) rotateX(42deg) scale(.85)`, offset: 0.6 },
          { transform: `translate(${ex}px,${ey}px) perspective(700px) rotateX(6deg) scale(1)`, offset: 1 }
        ],
        [{ transform: 'rotate(0deg)' }, { transform: 'rotate(1500deg)' }],
        { duration: FLIGHT, easing: 'cubic-bezier(.3,.05,.85,.5)' }
      );
    });

    // 2. IMPACT on the logo
    const HIT = 250 + FLIGHT;
    const floorY = vh - 120 - s;
    const floor = Math.max(60, floorY - rect.top);
    const dx = Math.min(vw * 0.2, vw - rect.left - s - 10);
    const KNOCK = 1500;
    at(HIT, () => {
      audio.clang();
      setFx((n) => n + 1);
      setFlash((n) => n + 1);
      shakeRoot('sf-shake-s', 600);
      // swap the real logo for a flying copy
      const host = cloneHost.current;
      if (host) {
        host.innerHTML = '';
        host.appendChild(target.cloneNode(true));
        host.style.display = 'block';
        host.animate(
          [
            { transform: 'translate(0,0) rotate(0deg) scale(1)', offset: 0, easing: 'cubic-bezier(.2,.7,.4,1)' },
            { transform: `translate(${dx * 0.25}px,-90px) rotate(260deg) scale(1.15)`, offset: 0.17, easing: 'cubic-bezier(.5,0,.9,.6)' },
            { transform: `translate(${dx}px,${floor}px) rotate(640deg) scale(1)`, offset: 0.58, easing: 'cubic-bezier(.2,.7,.4,1)' },
            { transform: `translate(${dx * 1.04}px,${floor - 48}px) rotate(700deg)`, offset: 0.7, easing: 'cubic-bezier(.5,0,.9,.6)' },
            { transform: `translate(${dx * 1.08}px,${floor}px) rotate(760deg)`, offset: 0.8, easing: 'cubic-bezier(.2,.7,.4,1)' },
            { transform: `translate(${dx * 1.1}px,${floor - 14}px) rotate(780deg)`, offset: 0.9, easing: 'cubic-bezier(.5,0,.9,.6)' },
            { transform: `translate(${dx * 1.11}px,${floor}px) rotate(790deg)`, offset: 1 }
          ],
          { duration: KNOCK, fill: 'forwards' }
        );
        target.style.visibility = 'hidden';
      }
      // shield ricochets off to the upper right
      animAll(
        [
          { transform: `translate(${ex}px,${ey}px) perspective(700px) rotateX(6deg) scale(1)`, offset: 0 },
          { transform: `translate(${vw + D * 1.5}px,${cy - 260}px) perspective(700px) rotateX(55deg) scale(.6)`, offset: 1 }
        ],
        [{ transform: 'rotate(1500deg)' }, { transform: 'rotate(2400deg)' }],
        { duration: 650, easing: 'cubic-bezier(.2,.6,.5,1)' }
      );
    });
    at(HIT + 870, () => audio.thud(0.55));
    at(HIT + 1200, () => audio.thud(0.35));
    at(HIT + 700, () => wraps.forEach((w) => { if (w) w.style.opacity = '0'; }));

    // 3. rests, then flies back up into the header
    const BACK = HIT + KNOCK + 500;
    at(BACK, () => {
      audio.whoosh(0.6, 0.4);
      const host = cloneHost.current;
      if (host) {
        host.animate(
          [
            { transform: `translate(${dx * 1.11}px,${floor}px) rotate(790deg) scale(1)`, offset: 0, easing: 'cubic-bezier(.2,.7,.4,1)' },
            { transform: `translate(${dx * 0.5}px,${floor * 0.35 - 70}px) rotate(1150deg) scale(1.2)`, offset: 0.55, easing: 'cubic-bezier(.5,0,.8,.6)' },
            { transform: 'translate(0,0) rotate(1440deg) scale(1)', offset: 1 }
          ],
          { duration: 850, fill: 'forwards' }
        );
      }
    });
    at(BACK + 850, () => {
      audio.snap();
      target.style.visibility = '';
      if (cloneHost.current) { cloneHost.current.style.display = 'none'; cloneHost.current.innerHTML = ''; }
      setPop((n) => n + 1);
      try {
        target.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
      } catch {}
    });
    at(BACK + 1400, () => { audio.close(); onEnd(); });

    return () => {
      timers.forEach(clearTimeout);
      target.style.visibility = '';
      audio.close();
      const r = document.getElementById('root');
      if (r) r.classList.remove('sf-shake-s', 'sf-shake-l');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rect = L.current;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 99999, pointerEvents: 'none', overflow: 'hidden' }}>
      <div
        ref={cloneHost}
        style={{ position: 'fixed', display: 'none', left: rect.left, top: rect.top, width: rect.width, height: rect.height, willChange: 'transform', filter: 'drop-shadow(0 8px 8px rgba(0,0,0,.6))' }}
      />
      <Shield wrapRef={w2} spinRef={s2} D={D} ghost={3} />
      <Shield wrapRef={w1} spinRef={s1} D={D} ghost={2} />
      <Shield wrapRef={w0} spinRef={s0} D={D} />
      {flash > 0 && (
        <div key={'f' + flash} className="sf-flash" style={{ position: 'fixed', inset: 0, background: 'radial-gradient(circle at 20% 10%,#fff,rgba(255,255,255,0) 55%)', opacity: 0, '--p': 0.7 }} />
      )}
      {fx > 0 && (
        <div key={'x' + fx} style={{ position: 'fixed', left: cx + D * 0.2, top: cy, width: 0, height: 0 }}>
          <div className="sf-ring2" />
          <div className="sf-ring2" style={{ animationDelay: '90ms' }} />
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} className="sf-ms" style={{ '--a': `${(i / 18) * 360 + rnd(-10, 10)}deg`, '--r': `${rnd(40, 130)}px` }} />
          ))}
        </div>
      )}
      {pop > 0 && (
        <div key={'p' + pop} style={{ position: 'fixed', left: cx, top: cy, width: 0, height: 0 }}>
          <div className="sf-ring2" style={{ width: 60, height: 60 }} />
          {Array.from({ length: 10 }).map((_, i) => (
            <span key={i} className="sf-ms" style={{ '--a': `${(i / 10) * 360}deg`, '--r': `${rnd(24, 60)}px` }} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ShieldEntrance({ enabled }) {
  const [target, setTarget] = useState(null);
  useEffect(() => {
    if (!enabled || SHIELD_DONE) return undefined;
    let reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
    if (reduce) { SHIELD_DONE = true; return undefined; }
    const t = setTimeout(() => {
      const el = document.querySelector('[data-sf-logo-target]');
      if (!el) return; // logo not on screen: skip safely
      SHIELD_DONE = true;
      setTarget(el);
    }, 700);
    return () => clearTimeout(t);
  }, [enabled]);
  if (!target) return null;
  return createPortal(<ShieldScene target={target} onEnd={() => setTarget(null)} />, document.body);
}
