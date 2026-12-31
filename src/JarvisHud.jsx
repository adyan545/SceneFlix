import React, { useEffect, useRef } from 'react';

// Animated heads-up-display backgrounds: 1 Core, 2 Radar, 3 Hex grid, 4 Waveform.
export default function JarvisHud({ kind }) {
  const cv = useRef(null);
  useEffect(() => {
    if (kind < 1 || kind > 4) return;
    const c = cv.current, x = c.getContext('2d');
    let raf, t = 0;
    const arc = (r, a, len, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(200, 320, r, a, a + len); x.stroke(); };
    const draw = () => {
      t += 0.012;
      x.clearRect(0, 0, 400, 700);
      if (kind === 1) {
        [40, 70, 105, 140, 180].forEach((r, i) => { for (let k = 0; k < 3; k++) arc(r, t * (i % 2 ? -1 : 1) * (1 + i / 4) + k * 2.1, 1.3, i % 2 ? 2 : 6, i === 2 ? '#fbbf2455' : '#22d3ee66'); });
        for (let k = 0; k < 60; k++) arc(160, t / 3 + (k * Math.PI) / 30, 0.02, 10, '#67e8f955');
        arc(22 + Math.sin(t * 4) * 4, 0, 7, 8, '#a5f3fc88');
      }
      if (kind === 2) {
        [50, 100, 150, 195].forEach((r) => arc(r, 0, 7, 1, '#22d3ee55'));
        for (let k = 0; k < 24; k++) arc(100, t * 2 - k * 0.05, 0.05, 190, `rgba(34,211,238,${0.22 - k * 0.009})`);
        [[90, 260], [280, 390], [240, 200]].forEach(([a, b], i) => { x.fillStyle = `rgba(165,243,252,${0.4 + 0.4 * Math.sin(t * 5 + i)})`; x.fillRect(a, b, 6, 6); });
      }
      if (kind === 3) {
        for (let row = 0; row < 18; row++) for (let col = 0; col < 9; col++) {
          const cx = col * 48 + (row % 2) * 24, cy = row * 42, glow = Math.max(0, Math.sin(t * 3 - (cx + cy) / 90));
          x.strokeStyle = `rgba(34,211,238,${0.08 + glow * 0.45})`; x.lineWidth = 1.5; x.beginPath();
          for (let k = 0; k < 7; k++) x[k ? 'lineTo' : 'moveTo'](cx + 25 * Math.sin((k * Math.PI) / 3), cy + 25 * Math.cos((k * Math.PI) / 3));
          x.stroke();
        }
      }
      if (kind === 4) {
        for (let l = 0; l < 4; l++) {
          x.strokeStyle = ['#22d3eeaa', '#3b82f688', '#a5f3fc55', '#fbbf2444'][l]; x.lineWidth = 2; x.beginPath();
          for (let i = 0; i <= 400; i += 4) x.lineTo(i, 320 + Math.sin(i / (18 + l * 7) + t * (6 - l)) * 60 * Math.sin((i / 400) * Math.PI) * (1 - l * 0.18));
          x.stroke();
        }
        arc(130, t, 4.5, 2, '#22d3ee55'); arc(145, -t, 3, 1, '#22d3ee44');
      }
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [kind]);
  if (kind < 1 || kind > 4) return null;
  return <canvas ref={cv} width="400" height="700" className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-70" />;
}
