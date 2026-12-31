import React, { useEffect, useRef, useState } from 'react';
import { getDatabase, ref, onValue, set, runTransaction } from 'firebase/database';
import { getAuth } from 'firebase/auth';
import { CHESS_START, chessApply, chessMoves, chessBot, inCheck, discStart, discBot, physics, endShot, radius, POCKETS } from './gameLogic';

const GAMES = {
  carrom: { name: 'Carrom', icon: '🎯', tip: 'Tap your baseline to place the striker, then drag back and release' },
  chess: { name: 'Chess', icon: '♛', tip: 'Tap a piece, then a glowing square' },
  car: { name: 'Car Racing', icon: '🏎️', tip: 'Tap left or right to steer. Tap the top for nitro', race: true },
  bike: { name: 'Bike Racing', icon: '🏍️', tip: 'Tap left or right to steer. Tap the top to jump', race: true },
  pool: { name: 'Pool', icon: '🎱', tip: 'Drag back anywhere and release to shoot' },
};
const FINISH = 1000;
const start = (g) => (g === 'chess' ? { b: CHESS_START, turn: 1, winner: 0 } : GAMES[g].race ? { winner: 0 } : { d: discStart(g), turn: 1, winner: 0, score: [0, 0] });
const afterChess = (s, f, t) => { const b = chessApply(s.b, f, t), turn = 3 - s.turn; return { b, turn, winner: chessMoves(b, turn).length ? 0 : inCheck(b, turn) ? s.turn : 3 }; };

function Board({ game, state, me, bot, rivalProgress, onState, onProgress, onFinish }) {
  const cv = useRef(null);
  const live = useRef({});
  live.current = { state, me, bot, rivalProgress, onState, onProgress, onFinish };
  useEffect(() => {
    const c = cv.current, x = c.getContext('2d'), race = GAMES[game].race;
    const lanes = game === 'bike' ? 4 : 3, W = 360 / lanes;
    let raf, t = 0, lane = 1, dist = 0, speed = 3, boost = 0, fuel = 1, rival = 0, sent = 0, sel = null, drag = null, v = null, sunk = [], shot = null, seen = null, wait = 0;
    const traffic = Array.from({ length: 70 }, (_, i) => ({ at: 60 + i * 14, lane: (i * 7 + (i % 3) + (i >> 2)) % lanes }));
    const dot = (a, b, r, col, glow) => { x.fillStyle = col; x.shadowColor = col; x.shadowBlur = glow || 0; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.shadowBlur = 0; };
    const text = (s, a, b, size = 14, col = '#fff') => { x.fillStyle = col; x.font = `900 ${size}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, a, b); };
    const vehicle = (a, b, col) => {
      x.shadowColor = col; x.shadowBlur = 14; x.fillStyle = col; x.beginPath();
      if (game === 'car') { x.roundRect(a - 22, b - 36, 44, 72, 14); x.fill(); x.shadowBlur = 0; x.fillStyle = '#0f172a'; x.fillRect(a - 15, b - 18, 30, 18); x.fillRect(a - 14, b + 14, 28, 9); [[-27, -26], [20, -26], [-27, 12], [20, 12]].forEach(([p, q]) => x.fillRect(a + p, b + q, 7, 17)); }
      else { x.roundRect(a - 8, b - 22, 16, 44, 8); x.fill(); x.shadowBlur = 0; x.fillStyle = '#020617'; x.fillRect(a - 5, b - 36, 10, 16); x.fillRect(a - 6, b + 20, 12, 18); x.fillRect(a - 17, b - 16, 34, 4); dot(a, b - 2, 9, '#f8fafc'); }
    };
    const drawRace = () => {
      const s = live.current.state;
      if (!s.winner && !wait) {
        boost = Math.max(0, boost - 1); fuel = Math.min(1, fuel + 0.002);
        speed = Math.min(game === 'car' && boost ? 11 : 7, speed + 0.05);
        dist += speed / 14;
        if (!(game === 'bike' && boost) && traffic.some((o) => o.lane === lane && Math.abs((o.at - dist) * 9) < 50 && !o.hit && (o.hit = true))) speed = 1;
        if (live.current.bot) rival += 0.37 + Math.sin(t / 70) * 0.08; else rival = live.current.rivalProgress;
        if (t - sent > 30) { sent = t; live.current.onProgress(Math.round(dist)); }
        if (dist >= FINISH) live.current.onFinish(live.current.me);
        else if (live.current.bot && rival >= FINISH) live.current.onFinish(2);
      }
      x.fillStyle = '#0b1020'; x.fillRect(0, 0, 360, 480);
      for (let i = 1; i < lanes; i++) for (let y = -60; y < 480; y += 60) { x.fillStyle = '#22d3ee88'; x.fillRect(i * W - 2, y + ((dist * 9) % 60), 4, 30); }
      x.fillStyle = '#f43f5e'; x.fillRect(0, 0, 4, 480); x.fillRect(356, 0, 4, 480);
      traffic.forEach((o) => { const y = 370 - (o.at - dist) * 9; if (y > -50 && y < 520) vehicle(o.lane * W + W / 2, y, '#a855f7'); });
      const ry = 370 - (rival - dist) * 9;
      x.globalAlpha = 0.6; vehicle(W / 2, Math.max(60, Math.min(440, ry)), '#f43f5e'); x.globalAlpha = 1;
      const up = game === 'bike' && boost ? Math.sin((boost / 45) * Math.PI) * 40 : 0;
      vehicle(lane * W + W / 2, 370 - up, '#22d3ee');
      text(`You ${Math.floor(dist)}m   Rival ${Math.floor(rival)}m / ${FINISH}m`, 180, 18);
      text(game === 'car' ? (fuel >= 1 ? '⚡ TAP TOP FOR NITRO' : '') : 'TAP TOP TO JUMP', 180, 40, 11, '#fde047');
      if (wait) text(Math.ceil(wait / 60), 180, 220, 80);
    };
    const drawChess = () => {
      const s = live.current.state, flip = live.current.me === 2;
      const hints = sel === null ? [] : chessMoves(s.b, s.turn).filter((m) => m[0] === sel).map((m) => m[1]);
      for (let k = 0; k < 64; k++) {
        const i = flip ? 63 - k : k, a = (k % 8) * 45, b = (k >> 3) * 45 + 60;
        x.fillStyle = i === sel ? '#7c3aed' : ((k % 8) + (k >> 3)) % 2 ? '#155e75' : '#cffafe'; x.fillRect(a, b, 45, 45);
        if (hints.includes(i)) dot(a + 22, b + 22, 9, '#facc15', 14);
        const p = s.b[i];
        if (p !== '.') { const white = p === p.toUpperCase(); dot(a + 22, b + 23, 18, white ? '#f8fafc' : '#111827', 8); text({ k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }[p.toLowerCase()] + '\uFE0E', a + 22, b + 25, 27, white ? '#0f172a' : '#f8fafc'); }
      }
      text(inCheck(s.b, s.turn) ? 'CHECK!' : 'QUANTUM CHESS', 180, 30, 18, '#67e8f9');
    };
    const shoot = (vx, vy) => { shot = live.current.state.d.map((q) => [...q]); v = shot.map(() => [0, 0]); v[0] = [vx, vy]; sunk = []; };
    let aimX = null;
    const drawDiscs = () => {
      const s = live.current.state;
      if (s !== seen && !v) { seen = s; aimX = null; }
      if (v) {
        sunk.push(...physics(game, shot, v));
        if (v.every((q) => !q[0] && !q[1])) { v = null; const next = endShot(game, live.current.state, sunk); live.current.state = next; live.current.onState(next); }
      }
      const d = v ? shot : live.current.state.d.map((q) => [...q]);
      if (!v && aimX !== null) d[0][0] = aimX;
      x.fillStyle = '#020617'; x.fillRect(0, 0, 360, 480);
      x.save(); x.translate(0, 60);
      x.fillStyle = game === 'carrom' ? '#d9a860' : '#047857'; x.fillRect(0, 0, 360, 360);
      x.strokeStyle = game === 'carrom' ? '#5b2c0b' : '#3f1d0b'; x.lineWidth = 14; x.strokeRect(7, 7, 346, 346);
      if (game === 'carrom') { x.lineWidth = 2; [60, 300].forEach((y) => x.strokeRect(70, y - 9, 220, 18)); x.beginPath(); x.arc(180, 180, 54, 0, 7); x.stroke(); }
      POCKETS[game].forEach(([a, b]) => dot(a, b, 17, '#000', 10));
      d.forEach(([a, b, type, alive]) => { if (!alive) return; const r = radius(game, type); const col = type === 0 ? (game === 'pool' ? '#fff' : '#22d3ee') : type === 3 ? '#e11d48' : game === 'carrom' ? (type === 1 ? '#fef3c7' : '#292524') : type === 1 ? '#facc15' : '#3b82f6'; dot(a, b, r, col, 8); x.strokeStyle = '#0008'; x.lineWidth = 2; x.beginPath(); x.arc(a, b, r - 4, 0, 7); x.stroke(); });
      if (drag?.to) { const dx = drag.x - drag.to[0], dy = drag.y - drag.to[1]; x.setLineDash([6, 6]); x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(d[0][0], d[0][1]); x.lineTo(d[0][0] + dx * 1.6, d[0][1] + dy * 1.6); x.stroke(); x.setLineDash([]); }
      x.restore();
      text(`${game === 'carrom' ? 'White' : 'Yellow'} ${s.score[0]}   ${game === 'carrom' ? 'Black' : 'Blue'} ${s.score[1]}`, 180, 30, 18);
    };
    const botMove = () => {
      const s = live.current.state;
      if (!live.current.bot || s.winner || s.turn !== 2 || v) { if (!race) wait = 0; return; }
      if (++wait < 45) return;
      wait = 0;
      if (game === 'chess') { const m = chessBot(s.b); if (m) { const n = afterChess(s, ...m); live.current.state = n; live.current.onState(n); } } else shoot(...discBot(game, s.d));
    };
    const pos = (e) => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 360, ((e.clientY - r.top) / r.height) * 480]; };
    const down = (e) => {
      const [a, b] = pos(e), s = live.current.state, mine = s.turn === live.current.me;
      if (s.winner) return;
      if (race) { if (b < 120) { if (game === 'bike' && !boost) boost = 45; if (game === 'car' && fuel >= 1) { boost = 90; fuel = 0; } } else lane = Math.max(0, Math.min(lanes - 1, lane + (a < 180 ? -1 : 1))); return; }
      if (!mine || v) return;
      if (game === 'chess') {
        const k = Math.floor((b - 60) / 45) * 8 + Math.floor(a / 45);
        if (k < 0 || k > 63) return;
        const i = live.current.me === 2 ? 63 - k : k;
        if (sel !== null && chessMoves(s.b, s.turn).some((m) => m[0] === sel && m[1] === i)) { const n = afterChess(s, sel, i); sel = null; live.current.state = n; live.current.onState(n); }
        else sel = chessMoves(s.b, s.turn).some((m) => m[0] === i) ? i : null;
      } else if (game === 'carrom' && Math.abs(b - 60 - s.d[0][1]) < 20) aimX = Math.max(85, Math.min(275, a));
      else drag = { x: a, y: b - 60 };
    };
    const move = (e) => { if (drag) { const [a, b] = pos(e); drag.to = [a, b - 60]; } };
    const up = () => {
      if (drag?.to) {
        let dx = (drag.x - drag.to[0]) / 6, dy = (drag.y - drag.to[1]) / 6;
        const k = Math.min(1, 16 / (Math.hypot(dx, dy) || 1));
        if (Math.hypot(dx, dy) > 1) { shoot(dx * k, dy * k); if (aimX !== null) shot[0][0] = aimX; }
      }
      drag = null;
    };
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    if (race) wait = 180;
    const loop = () => {
      t++;
      if (race) { drawRace(); if (wait) wait--; } else { (game === 'chess' ? drawChess : drawDiscs)(); botMove(); }
      if (live.current.state.winner) { const w = live.current.state.winner; x.fillStyle = '#000b'; x.fillRect(0, 200, 360, 70); text(w === 3 ? 'DRAW' : w === live.current.me ? '🏆 YOU WIN' : 'YOU LOSE', 180, 235, 30); }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointerdown', down); c.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [game]);
  return <canvas ref={cv} width="360" height="480" className="w-full rounded-2xl touch-none select-none border border-cyan-500/50" />;
}

export default function MultiGames() {
  const [key, setKey] = useState('carrom');
  const [code, setCode] = useState('');
  const [local, setLocal] = useState(null);
  const [rooms, setRooms] = useState({});
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');
  const [round, setRound] = useState(0);
  const uid = getAuth().currentUser?.uid;
  const db = getDatabase();
  useEffect(() => onValue(ref(db, 'sceneflix/games'), (s) => setRooms(s.val() || {})), []);
  const bot = code === 'ai';
  const room = bot ? local : rooms[code];
  const me = bot || room?.host === uid ? 1 : 2;
  const state = room?.d ? JSON.parse(room.d) : null;
  const fail = () => setNote('Online play failed. The owner needs to publish the database rules for games.');
  const put = (path, value) => set(ref(db, `sceneflix/games/${code}/${path}`), value).catch(fail);
  const newRound = () => ({ d: JSON.stringify(start(room.game)), p1: 0, p2: 0, round: (room.round || 0) + 1 });
  const onState = (s) => (bot ? setLocal((r) => ({ ...r, d: JSON.stringify(s) })) : put('d', JSON.stringify(s)));
  const finish = (winner) => (bot ? setLocal((r) => ({ ...r, d: JSON.stringify({ winner }) })) : runTransaction(ref(db, `sceneflix/games/${code}/d`), (v) => (v && JSON.parse(v).winner ? undefined : JSON.stringify({ winner }))).catch(fail));
  const host = async (open) => {
    if (!uid) return setNote('Still signing in. Please try again.');
    const c = Math.random().toString(36).slice(2, 7).toUpperCase();
    try { await set(ref(db, `sceneflix/games/${c}`), { game: key, d: JSON.stringify(start(key)), host: uid, open, at: Date.now() }); setCode(c); setNote(''); } catch { fail(); }
  };
  const join = async (c) => {
    if (!uid || !rooms[c]?.d) return setNote('No room with that code');
    try {
      const r = await runTransaction(ref(db, `sceneflix/games/${c}`), (v) => (!v ? v : v.host === uid || (v.guest && v.guest !== uid) ? undefined : { ...v, guest: uid, open: false }));
      if (r.committed && r.snapshot.exists()) { setCode(c); setNote(''); } else setNote('That room is full');
    } catch { fail(); }
  };
  const invite = () => {
    const text = `Play ${GAMES[room.game].name} with me on SceneFlix. Game Mode > Multiplayer > code ${code} ${location.origin}${location.pathname}`;
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else { navigator.clipboard?.writeText(text); setNote('Invite copied'); }
  };
  const btn = 'px-3 py-2 rounded-xl text-xs font-black text-white';
  if (state && GAMES[room.game]) {
    const waiting = !bot && !room.guest;
    return (
      <div className="space-y-2">
        <button type="button" onClick={() => { setCode(''); setLocal(null); }} className="text-xs font-bold text-zinc-300">← Lobby</button>
        <p className="text-sm font-black text-white text-center">{GAMES[room.game].name} · {waiting ? `Waiting for a player. Code: ${code}` : state.winner ? 'Game over' : GAMES[room.game].race ? 'Race!' : state.turn === me ? 'Your turn' : bot ? "Jarvis's turn" : "Opponent's turn"}</p>
        {waiting ? <button type="button" onClick={invite} className={`${btn} w-full bg-violet-600`}>Invite friend</button> : (
          <Board key={`${code}-${room.round || 0}-${round}`} game={room.game} state={state} me={me} bot={bot} rivalProgress={room[`p${3 - me}`] || 0} onState={onState} onProgress={(p) => !bot && put(`p${me}`, p)} onFinish={finish} />
        )}
        <p className="text-[11px] text-center text-zinc-400">{GAMES[room.game].tip}.</p>
        {!!state.winner && <button type="button" onClick={() => { if (bot) { setLocal({ game: room.game, d: JSON.stringify(start(room.game)) }); setRound(round + 1); } else runTransaction(ref(db, `sceneflix/games/${code}`), (v) => (v ? { ...v, ...newRound() } : v)).catch(fail); }} className={`${btn} w-full bg-red-600`}>Rematch</button>}
        {note && <p className="text-[11px] text-center text-amber-300">{note}</p>}
      </div>
    );
  }
  const open = Object.entries(rooms).filter(([, r]) => GAMES[r.game] && r.open && !r.guest && r.host !== uid && Date.now() - r.at < 600000);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-1.5">
        {Object.entries(GAMES).map(([k, g]) => <button key={k} type="button" onClick={() => setKey(k)} className={`${btn} aspect-square flex flex-col items-center justify-center gap-1 border ${key === k ? 'bg-gradient-to-br from-cyan-600 to-blue-900 border-cyan-300' : 'bg-zinc-900 border-white/10'}`}><span className="text-3xl">{g.icon}</span>{g.name}</button>)}
      </div>
      <button type="button" onClick={() => { setLocal({ game: key, d: JSON.stringify(start(key)) }); setCode('ai'); }} className={`${btn} w-full bg-violet-600`}>🤖 Play with Jarvis</button>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => host(false)} className={`${btn} bg-red-600`}>Invite a friend</button>
        <button type="button" onClick={() => host(true)} className={`${btn} bg-emerald-600`}>Play online</button>
      </div>
      <div className="flex gap-1.5">
        <input value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase())} placeholder="Enter invite code" className="flex-1 min-w-0 bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white" />
        <button type="button" onClick={() => join(typed.trim())} className={`${btn} bg-zinc-800`}>Join</button>
      </div>
      {open.map(([c, r]) => <button key={c} type="button" onClick={() => join(c)} className={`${btn} w-full bg-zinc-900 border border-emerald-500/40`}>Join {GAMES[r.game].name} · player waiting</button>)}
      {note && <p className="text-[11px] text-center text-amber-300">{note}</p>}
    </div>
  );
}
