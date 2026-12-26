import React, { useEffect, useRef, useState } from 'react';

const R = Math.random;
const near = (a, b, c, d, r) => Math.hypot(a - c, b - d) < r;
const GAMES = {
  nova: { how: 'Tap to fire the jetpack. Fly through the gates.', make: (k) => { let y = 250, v = 0, gx = 360, gap = 200; return { down: () => { v = -6; }, step: () => { v += 0.32; y += v; gx -= 3; if (gx < -40) { gx = 360; gap = 100 + R() * 270; k.score++; } k.box(gx, 0, 40, gap - 70); k.box(gx, gap + 70, 40, 500); k.hero(80, y); if (y > 500 || y < 0 || (gx < 92 && gx > 28 && Math.abs(y - gap) > 58)) k.end(); } }; } },
  aegis: { how: 'Drag the shield. Break every core.', make: (k) => { let p = 180, x = 180, y = 400, vx = 3, vy = -5; const wall = () => Array.from({ length: 24 }, (_, i) => [40 + (i % 6) * 56, 60 + Math.floor(i / 6) * 30]); let b = wall(); return { move: (a) => { p = a; }, step: () => { x += vx; y += vy; if (x < 8 || x > 352) vx *= -1; if (y < 8) vy *= -1; if (vy > 0 && y > 430 && y < 445 && Math.abs(x - p) < 45) { vy = -vy; vx = (x - p) / 7; } const i = b.findIndex(([a, c]) => Math.abs(x - a) < 28 && Math.abs(y - c) < 16); if (i >= 0) { b.splice(i, 1); vy *= -1; k.score++; if (!b.length) b = wall(); } b.forEach(([a, c]) => k.box(a - 24, c - 10, 48, 20)); k.box(p - 40, 440, 80, 10); k.dot(x, y, 8); k.hero(p, 468); if (y > 500) k.end(); } }; } },
  volt: { how: 'Zap the orbs before they explode.', make: (k) => { let o = [], t = 0, bolt = null; return { down: (a, b) => { const i = o.findIndex((q) => near(a, b, q.x, q.y, 34)); if (i >= 0) { bolt = [o[i].x, o[i].y, 8]; o.splice(i, 1); k.score++; } }, step: () => { if (t++ % Math.max(20, 55 - k.score) === 0) o.push({ x: 30 + R() * 300, y: 50 + R() * 330, n: 150 }); o.forEach((q) => { q.n--; k.dot(q.x, q.y, 8 + (150 - q.n) / 8, q.n < 45 ? '#ef4444' : null); if (q.n <= 0) k.end(); }); if (bolt && bolt[2]-- > 0) k.line(180, 450, bolt[0], bolt[1]); k.hero(180, 465); } }; } },
  titan: { how: 'Tap when the rock is inside the ring.', make: (k) => { let y = 0, v = 4, f = 0; return { down: () => { if (Math.abs(y - 390) < 40) { k.score++; f = 14; y = 0; v += 0.35; } else k.end(); }, step: () => { y += v; k.ring(180, 390, 40); k.dot(180, y, 26, '#78716c'); if (f > 0) k.ring(180, 390, 40 + (15 - f--) * 14); k.hero(180, 460); if (y > 440) k.end(); } }; } },
  hawk: { how: 'Drag down and release to shoot the target.', make: (k) => { let s = null, c = null, a = null, tx = 60, d = 2, n = 8; return { down: (x, y) => { s = [x, y]; c = s; }, move: (x, y) => { if (s) c = [x, y]; }, up: () => { if (s && !a && c[1] > s[1]) { a = { x: 180, y: 430, vx: (s[0] - c[0]) / 9, vy: (s[1] - c[1]) / 7 }; n--; } s = null; }, step: () => { tx += d; if (tx < 30 || tx > 330) d *= -1; k.ring(tx, 80, 26); k.dot(tx, 80, 8, '#ef4444'); if (s) k.line(180, 430, 180 + s[0] - c[0], 430 + s[1] - c[1]); if (a) { a.x += a.vx; a.y += a.vy; a.vy += 0.12; k.dot(a.x, a.y, 5); if (near(a.x, a.y, tx, 80, 30)) { k.score++; n += 1; a = null; d *= 1.08; } else if (a.y > 500 || a.y < 0) a = null; } k.text(`Arrows ${n}`, 320, 24); k.hero(180, 455); if (!n && !a) k.end(); } }; } },
  frost: { how: 'Tap left or right of the hero to turn. Collect ice.', make: (k) => { let dir = [1, 0], s = [[5, 10]], g = [12, 10], t = 0; return { down: (x) => { const h = x < s[0][0] * 20 + 10; dir = dir[0] ? [0, h ? -dir[0] : dir[0]] : [h ? -1 : 1, 0]; }, step: () => { if (++t % 10 === 0) { const h = [s[0][0] + dir[0], s[0][1] + dir[1]]; if (h[0] < 0 || h[0] > 17 || h[1] < 0 || h[1] > 24 || s.some((q) => q[0] === h[0] && q[1] === h[1])) return k.end(); s.unshift(h); if (h[0] === g[0] && h[1] === g[1]) { k.score++; g = [Math.floor(R() * 18), Math.floor(R() * 25)]; } else s.pop(); } s.slice(1).forEach((q) => k.box(q[0] * 20 + 2, q[1] * 20 + 2, 16, 16)); k.dot(g[0] * 20 + 10, g[1] * 20 + 10, 8); k.hero(s[0][0] * 20 + 10, s[0][1] * 20 + 10, 0.5); } }; } },
  laser: { how: 'Tap a lane to dodge the barriers.', make: (k) => { let l = 1, o = [], t = 0; return { down: (x) => { l = Math.floor(x / 120); }, step: () => { const v = 5 + k.score / 8; if (t++ % 40 === 0) o.push({ l: Math.floor(R() * 3), y: -30 }); k.line(120, 0, 120, 500); k.line(240, 0, 240, 500); o.forEach((q) => { q.y += v; k.box(q.l * 120 + 15, q.y, 90, 22); if (q.l === l && q.y > 400 && q.y < 450) k.end(); }); o = o.filter((q) => q.y < 500 || !++k.score); k.hero(l * 120 + 60, 440); } }; } },
  drone: { how: 'Drag to orbit. Your drones destroy asteroids.', make: (k) => { let x = 180, y = 250, o = [], t = 0; return { move: (a, b) => { x = a; y = b; }, step: () => { if (t++ % 35 === 0) { const e = R() * 6.28; o.push({ x: 180 + Math.cos(e) * 320, y: 250 + Math.sin(e) * 320 }); } const d = [0, 3.14].map((p) => [x + Math.cos(t / 12 + p) * 48, y + Math.sin(t / 12 + p) * 48]); o = o.filter((q) => { const m = Math.hypot(x - q.x, y - q.y) || 1; q.x += ((x - q.x) / m) * 1.6; q.y += ((y - q.y) / m) * 1.6; k.dot(q.x, q.y, 14, '#a8a29e'); if (d.some(([a, b]) => near(a, b, q.x, q.y, 22))) { k.score++; return false; } if (m < 24) k.end(); return true; }); d.forEach(([a, b]) => k.dot(a, b, 9)); k.hero(x, y); } }; } },
  bomb: { how: 'Puzzle: switch every bomb off. A tap flips neighbours.', make: (k) => { let g = Array(16).fill(0); const flip = (i) => [i, i - 4, i + 4, i % 4 ? i - 1 : -1, i % 4 < 3 ? i + 1 : -1].forEach((j) => { if (j >= 0 && j < 16) g[j] ^= 1; }); const mix = () => { for (let i = 0; i < 6; i++) flip(Math.floor(R() * 16)); if (!g.some(Boolean)) flip(5); }; mix(); return { down: (x, y) => { const c = Math.floor((x - 20) / 80), r = Math.floor((y - 80) / 80); if (c >= 0 && c < 4 && r >= 0 && r < 4) { flip(r * 4 + c); if (!g.some(Boolean)) { k.score++; mix(); } } }, step: () => { g.forEach((v, i) => k.dot(60 + (i % 4) * 80, 120 + Math.floor(i / 4) * 80, 28, v ? '#ef4444' : '#334155')); k.hero(180, 455); } }; } },
  vortex: { how: 'Tap to stack the energy blocks.', make: (k) => { let s = [[100, 160]], x = 0, v = 3; return { down: () => { const [px, w] = s[s.length - 1]; const a = Math.max(x, px), b = Math.min(x + w, px + w); if (b - a <= 2) return k.end(); s.push([a, b - a]); k.score++; x = 0; v = 3 + k.score / 5; }, step: () => { const w = s[s.length - 1][1]; x += v; if (x < 0 || x + w > 360) v *= -1; const view = s.slice(-12); view.forEach(([a, c], i) => k.box(a, 470 - i * 24, c, 22)); k.box(x, 470 - view.length * 24, w, 22); k.hero(x + w / 2, 442 - view.length * 24); } }; } },
};

export default function HeroGames({ hero, onBack }) {
  const cv = useRef(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const c = cv.current, x = c.getContext('2d');
    let raf, over = false;
    const k = {
      score: 0, end: () => { over = true; },
      dot: (a, b, r, col) => { x.fillStyle = col || hero.a; x.shadowColor = x.fillStyle; x.shadowBlur = 14; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.shadowBlur = 0; },
      box: (a, b, w, h) => { x.fillStyle = hero.c; x.fillRect(a, b, w, h); x.strokeStyle = hero.a; x.lineWidth = 2; x.strokeRect(a, b, w, h); },
      line: (a, b, d, e) => { x.strokeStyle = hero.a; x.lineWidth = 3; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); },
      ring: (a, b, r) => { x.strokeStyle = hero.a; x.lineWidth = 4; x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); },
      text: (s, a, b) => { x.fillStyle = '#fff'; x.font = 'bold 15px sans-serif'; x.textAlign = 'center'; x.fillText(s, a, b); },
      hero: (a, b, z = 1) => { x.save(); x.translate(a, b); x.scale(z, z); x.fillStyle = hero.c; x.fillRect(-9, -6, 18, 22); x.fillRect(-9, 16, 6, 12); x.fillRect(3, 16, 6, 12); k.dot(0, -16, 10, hero.c); x.fillStyle = hero.a; x.fillRect(-7, -19, 14, 5); k.dot(0, 3, 4); x.restore(); },
    };
    const g = GAMES[hero.id].make(k);
    const on = (name) => (e) => { e.preventDefault(); const r = c.getBoundingClientRect(); if (!over) g[name]?.(((e.clientX - r.left) / r.width) * 360, ((e.clientY - r.top) / r.height) * 500); };
    const h = { pointerdown: on('down'), pointermove: on('move'), pointerup: on('up') };
    Object.entries(h).forEach(([n, f]) => c.addEventListener(n, f));
    const loop = () => {
      if (!over) {
        x.fillStyle = '#05070f'; x.fillRect(0, 0, 360, 500);
        x.fillStyle = hero.c + '33'; x.fillRect(0, 0, 360, 500);
        g.step();
        x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = 'bold 15px sans-serif'; x.fillText(`Score ${k.score}`, 12, 24);
      }
      if (over) k.text(`Game over. Score ${k.score}`, 180, 240);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); Object.entries(h).forEach(([n, f]) => c.removeEventListener(n, f)); };
  }, [run, hero]);
  return (
    <div className="space-y-2">
      <button type="button" onClick={onBack} className="text-xs font-bold text-zinc-300">← All Games</button>
      <p className="text-xs font-black text-white">{hero.name}: {GAMES[hero.id].how}</p>
      <canvas ref={cv} width="360" height="500" className="w-full rounded-2xl touch-none select-none" />
      <button type="button" onClick={() => setRun(run + 1)} className="w-full py-2 bg-red-600 rounded-xl text-xs font-black text-white">Play Again</button>
    </div>
  );
}
