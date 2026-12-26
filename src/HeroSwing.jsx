import React, { useEffect, useRef, useState } from 'react';

// Original web-slinging hero. Hold to swing, release to fly.
export default function HeroSwing({ onBack }) {
  const cv = useRef(null);
  const [run, setRun] = useState(0);
  useEffect(() => {
    const c = cv.current, x = c.getContext('2d');
    let y = 200, vy = 0, vx = 4, dist = 0, orbs = 0, hold = false, anchor = null, over = false, raf, last = 0;
    const gems = Array.from({ length: 6 }, (_, i) => ({ x: 400 + i * 260, y: 140 + Math.random() * 220 }));
    const down = (e) => { e.preventDefault(); hold = true; anchor = { x: dist + 190, y: 0 }; };
    const up = () => { hold = false; anchor = null; };
    c.addEventListener('pointerdown', down); window.addEventListener('pointerup', up);
    const line = (a, b, d, e, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
    const dot = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
    const loop = (t) => {
      const k = Math.min((t - last) / 16.7 || 1, 2); last = t;
      if (!over) {
        vy += 0.35 * k;
        if (hold && anchor) { const dx = anchor.x - (dist + 90), dy = anchor.y - y, d = Math.hypot(dx, dy); vy += (dy / d) * 0.7 * k; vx += (dx / d) * 0.12 * k; }
        vx = Math.max(3, Math.min(10, vx * 0.997)); vy *= 0.99;
        y += vy * k; dist += vx * k;
        if (y < 20) { y = 20; vy = 0; }
        if (y > 500) over = true;
        gems.forEach((g) => {
          if (Math.hypot(g.x - dist - 90, g.y - y) < 30) { orbs++; g.x = -1; }
          if (g.x < dist - 20) { g.x = dist + 800 + Math.random() * 700; g.y = 100 + Math.random() * 280; }
        });
      }
      const sky = x.createLinearGradient(0, 0, 0, 500); sky.addColorStop(0, '#0b1026'); sky.addColorStop(1, '#7c2d5e');
      x.fillStyle = sky; x.fillRect(0, 0, 360, 500); dot(290, 80, 34, '#fde68a');
      x.font = '900 38px sans-serif'; x.fillStyle = '#ffffffaa'; x.textAlign = 'center'; x.fillText('SceneFlix', 160, 150); x.textAlign = 'left';
      [[0.25, '#1e1b4b', 70], [0.6, '#09090b', 100]].forEach(([p, col, w]) => {
        for (let i = -1; i < 7; i++) {
          const n = Math.floor((dist * p) / w) + i, h = 90 + ((n * 73 + 997) % 170) * (p + 0.4), bx = n * w - dist * p;
          x.fillStyle = col; x.fillRect(bx, 500 - h, w - 6, h);
          x.fillStyle = '#facc1566';
          for (let j = 14; j < h - 10; j += 24) if ((n + j) % 3) x.fillRect(bx + 14, 500 - h + j, 7, 9);
        }
      });
      gems.forEach((g) => { x.shadowColor = '#22d3ee'; x.shadowBlur = 18; dot(g.x - dist, g.y, 9, '#67e8f9'); x.shadowBlur = 0; });
      if (anchor) line(98, y - 12, anchor.x - dist, anchor.y, 2, '#fff');
      x.save(); x.translate(90, y); x.rotate(Math.max(-0.6, Math.min(0.6, vy / 14))); x.lineCap = 'round';
      line(-4, 8, -20, 24, 8, '#1d4ed8'); line(2, 10, -4, 32, 8, '#1d4ed8');
      line(0, -12, 0, 10, 15, '#dc2626'); line(2, -8, 14, -22, 6, '#dc2626'); line(-2, -6, -17, 2, 6, '#dc2626');
      dot(3, -23, 10, '#dc2626'); line(4, -25, 10, -23, 4, '#fff');
      x.restore();
      x.fillStyle = '#fff'; x.font = 'bold 16px sans-serif';
      x.fillText(`${Math.floor(dist / 20)} m   ◆ ${orbs}`, 14, 28);
      if (over) { x.textAlign = 'center'; x.fillText('You fell! Tap Play Again', 180, 250); x.textAlign = 'left'; }
      else if (dist < 500) x.fillText('Hold to swing, release to fly', 70, 470);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointerdown', down); window.removeEventListener('pointerup', up); };
  }, [run]);
  return (
    <div className="space-y-2">
      <button type="button" onClick={onBack} className="text-xs font-bold text-zinc-300">← All Games</button>
      <canvas ref={cv} width="360" height="500" className="w-full rounded-2xl touch-none select-none" />
      <button type="button" onClick={() => setRun(run + 1)} className="w-full py-2 bg-red-600 rounded-xl text-xs font-black text-white">Play Again</button>
    </div>
  );
}
