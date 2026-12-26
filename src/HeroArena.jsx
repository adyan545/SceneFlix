import React, { useEffect, useRef, useState } from 'react';

export const HEROES = [
  { id: 'nova', name: 'Nova Jet', power: 'blast', c: '#0ea5e9', a: '#e0f2fe', tip: 'Twin plasma cannons' },
  { id: 'aegis', name: 'Aegis Guard', power: 'disc', c: '#059669', a: '#fde047', tip: 'Bouncing energy discs' },
  { id: 'volt', name: 'Volt Queen', power: 'bolt', c: '#7c3aed', a: '#67e8f9', tip: 'Chain lightning' },
  { id: 'titan', name: 'Magma Titan', power: 'smash', c: '#ea580c', a: '#fef08a', tip: 'Shockwave smash' },
  { id: 'hawk', name: 'Sky Archer', power: 'arrow', c: '#db2777', a: '#fbcfe8', tip: 'Triple light arrows' },
  { id: 'frost', name: 'Frost Nova', power: 'frost', c: '#0284c7', a: '#bae6fd', tip: 'Freeze shots slow enemies' },
  { id: 'laser', name: 'Laser Lynx', power: 'laser', c: '#be123c', a: '#fda4af', tip: 'Piercing laser' },
  { id: 'drone', name: 'Drone Ace', power: 'drone', c: '#4d7c0f', a: '#bef264', tip: 'Homing drones' },
  { id: 'bomb', name: 'Blast Ranger', power: 'bomb', c: '#a16207', a: '#fde047', tip: 'Area bombs' },
  { id: 'vortex', name: 'Vortex Sage', power: 'vortex', c: '#4338ca', a: '#c4b5fd', tip: 'Spiral energy waves' },
];

export default function HeroArena({ hero, onBack }) {
  const cv = useRef(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const c = cv.current, x = c.getContext('2d');
    let px = 180, t = 0, score = 0, hp = 3, energy = 0, raf, shots = [], foes = [], sparks = [], ring = 0;
    const move = (e) => { const r = c.getBoundingClientRect(); px = Math.max(20, Math.min(340, ((e.clientX - r.left) / r.width) * 360)); };
    const ultimate = () => { if (energy >= 100) { energy = 0; ring = 1; foes.forEach((f) => { f.hp = 0; }); } };
    c.addEventListener('pointermove', move); c.addEventListener('pointerdown', move); c.addEventListener('dblclick', ultimate);
    const dot = (a, b, r, col) => { x.fillStyle = col; x.shadowColor = col; x.shadowBlur = 12; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.shadowBlur = 0; };
    const line = (p, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
    const fire = () => {
      const s = (dx, r, extra) => shots.push({ x: px + dx, y: 420, vx: 0, vy: -9, r, ...extra });
      if (hero.power === 'blast') { s(-12, 4); s(12, 4); }
      if (hero.power === 'disc') s(0, 9, { vx: t % 32 ? 4 : -4, pierce: 2 });
      if (hero.power === 'bolt') s(0, 5, { chain: true });
      if (hero.power === 'smash') s(0, 22, { vy: -6, pierce: 3 });
      if (hero.power === 'arrow') [-2, 0, 2].forEach((v) => s(0, 3, { vx: v }));
    };
    const extraFire = () => {
      const s = (dx, r, extra) => shots.push({ x: px + dx, y: 420, vx: 0, vy: -9, r, ...extra });
      if (hero.power === 'frost') { s(0, 8, { freeze: true }); }
      if (hero.power === 'laser') s(0, 5, { vy: -18, pierce: 6 });
      if (hero.power === 'drone') { s(-24, 5, { home: true }); s(24, 5, { home: true }); }
      if (hero.power === 'bomb' && t % 32 === 0) s(0, 11, { bomb: true, vy: -7 });
      if (hero.power === 'vortex') { s(0, 6, { wave: 1 }); s(0, 6, { wave: -1 }); }
    };
    const drawHero = () => {
      const y = 440, big = hero.power === 'smash' ? 1.35 : 1;
      x.save(); x.translate(px, y); x.scale(big, big);
      line([[-7, 14], [-10, 34]], 7, '#1f2937'); line([[7, 14], [10, 34]], 7, '#1f2937');
      line([[0, -8], [0, 14]], 18, hero.c); line([[-9, -5], [-20, 10]], 7, hero.c); line([[9, -5], [20, -14]], 7, hero.c);
      dot(0, -22, 10, hero.c); line([[-6, -23], [6, -23]], 4, hero.a); dot(0, 0, 4, hero.a);
      if (hero.power === 'blast') { dot(-7, 38 + (t % 6), 4, '#fb923c'); dot(7, 38 + (t % 6), 4, '#fb923c'); }
      if (hero.power === 'disc') { x.strokeStyle = hero.a; x.lineWidth = 3; x.beginPath(); x.arc(-20, 10, 9, 0, 7); x.stroke(); }
      if (hero.power === 'bolt') line([[20, -14], [27, -26], [22, -27], [30, -40]], 2, hero.a);
      if (hero.power === 'arrow') { x.strokeStyle = hero.a; x.lineWidth = 2; x.beginPath(); x.arc(20, -14, 16, -1.6, 1.6); x.stroke(); }
      if (['frost', 'laser', 'drone', 'bomb', 'vortex'].includes(hero.power)) {
        if (hero.power === 'drone') { dot(-28, -10, 6, hero.a); dot(28, -10, 6, hero.a); }
        else { x.strokeStyle = hero.a; x.lineWidth = 3; x.beginPath(); x.arc(0, -4, 30, t / 10, t / 10 + (hero.power === 'vortex' ? 5 : 2)); x.stroke(); dot(20, -16, hero.power === 'bomb' ? 7 : 4, hero.a); }
      }
      x.restore();
    };
    const loop = () => {
      t++;
      const g = x.createLinearGradient(0, 0, 0, 500); g.addColorStop(0, '#030712'); g.addColorStop(1, hero.c + '66');
      x.fillStyle = g; x.fillRect(0, 0, 360, 500);
      for (let i = 0; i < 45; i++) { x.fillStyle = '#ffffff88'; x.fillRect((i * 83) % 360, (i * 47 + t * (1 + (i % 3))) % 500, 2, 2); }
      x.textAlign = 'center'; x.font = '900 34px sans-serif'; x.fillStyle = '#ffffff22'; x.fillText('SceneFlix', 180, 110);
      const level = 1 + Math.floor(score / 15);
      if (hp > 0) {
        if (t % 16 === 0) { fire(); extraFire(); }
        if (t % Math.max(18, 55 - level * 5) === 0) foes.push({ x: 25 + Math.random() * 310, y: -20, hp: t % 7 === 0 ? 4 : 1 + (level > 3), v: 1 + level * 0.25 });
        shots.forEach((s) => {
          if (s.home && foes.length) { const f = foes.reduce((m, o) => (o.y > m.y ? o : m)); s.vx = Math.max(-6, Math.min(6, (f.x - s.x) / 10)); }
          if (s.wave) s.vx = Math.cos(t / 6) * 6 * s.wave;
          s.x += s.vx; s.y += s.vy; if (s.x < 5 || s.x > 355) s.vx *= -1; });
        foes.forEach((f) => {
          f.y += f.v;
          shots.forEach((s) => {
            if (!s.dead && s.last !== f && Math.hypot(s.x - f.x, s.y - f.y) < s.r + 16) {
              f.hp--; s.last = f;
              if (s.freeze) f.v *= 0.35;
              if (s.bomb) { foes.forEach((o) => { if (Math.hypot(o.x - f.x, o.y - f.y) < 90) o.hp -= 3; }); dot(f.x, f.y, 70, hero.a + '88'); }
              if (s.chain) foes.filter((o) => o !== f && Math.hypot(o.x - f.x, o.y - f.y) < 110).forEach((o) => { o.hp--; line([[f.x, f.y], [o.x, o.y]], 3, hero.a); });
              if (s.pierce) s.pierce--; else s.dead = true;
            }
          });
          if (f.y > 430 && Math.abs(f.x - px) < 34) { f.gone = true; hp--; } else if (f.y > 510) { f.gone = true; hp--; }
        });
        foes.forEach((f) => { if (f.hp <= 0 && !f.gone) { score++; energy = Math.min(100, energy + 8); for (let i = 0; i < 10; i++) sparks.push({ x: f.x, y: f.y, vx: Math.random() * 8 - 4, vy: Math.random() * 8 - 4, life: 25 }); } });
        foes = foes.filter((f) => f.hp > 0 && !f.gone); shots = shots.filter((s) => !s.dead && s.y > -30);
      }
      foes.forEach((f) => { dot(f.x, f.y, 15, f.hp > 2 ? '#a21caf' : '#dc2626'); dot(f.x - 5, f.y - 2, 3, '#fff'); dot(f.x + 5, f.y - 2, 3, '#fff'); line([[f.x - 11, f.y - 12], [f.x - 18, f.y - 22]], 3, '#94a3b8'); line([[f.x + 11, f.y - 12], [f.x + 18, f.y - 22]], 3, '#94a3b8'); });
      shots.forEach((s) => dot(s.x, s.y, s.r, hero.a));
      sparks = sparks.filter((p) => p.life-- > 0); sparks.forEach((p) => { p.x += p.vx; p.y += p.vy; dot(p.x, p.y, p.life / 9, hero.a); });
      if (ring) { ring += 14; x.strokeStyle = hero.a; x.lineWidth = 8; x.beginPath(); x.arc(px, 440, ring, 0, 7); x.stroke(); if (ring > 560) ring = 0; }
      drawHero();
      x.font = 'bold 14px sans-serif'; x.fillStyle = '#fff'; x.textAlign = 'left'; x.fillText(`Score ${score}  Level ${level}  ${'♥'.repeat(Math.max(0, hp))}`, 12, 24);
      x.fillStyle = '#ffffff33'; x.fillRect(12, 34, 120, 7); x.fillStyle = hero.a; x.fillRect(12, 34, energy * 1.2, 7);
      x.fillStyle = '#fff'; x.textAlign = 'center';
      if (energy >= 100) x.fillText('Double tap for ULTIMATE', 180, 70);
      if (hp <= 0) x.fillText(`Game over. Score ${score}`, 180, 250);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointermove', move); c.removeEventListener('pointerdown', move); c.removeEventListener('dblclick', ultimate); };
  }, [run, hero]);
  return (
    <div className="space-y-2">
      <button type="button" onClick={onBack} className="text-xs font-bold text-zinc-300">← All Games</button>
      <p className="text-xs font-black text-white">{hero.name} · drag to move, attacks are automatic</p>
      <canvas ref={cv} width="360" height="500" className="w-full rounded-2xl touch-none select-none" />
      <button type="button" onClick={() => setRun(run + 1)} className="w-full py-2 bg-red-600 rounded-xl text-xs font-black text-white">Play Again</button>
    </div>
  );
}
