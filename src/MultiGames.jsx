import React, { useEffect, useState } from 'react';
import { getDatabase, ref, onValue, set, runTransaction } from 'firebase/database';
import { getAuth } from 'firebase/auth';

const GAMES = {
  four: { name: 'Neon Four', w: 7, h: 6, drop: true, tip: 'Drop discs, connect four' },
  grid: { name: 'Cyber Grid', w: 6, h: 6, tip: 'Place anywhere, four in a row' },
  flip: { name: 'Quantum Flip', w: 8, h: 8, flip: true, tip: 'Trap and flip rival cores' },
};
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
const at = (g, b, x, y) => (x < 0 || y < 0 || x >= g.w || y >= g.h ? null : b[y * g.w + x]);

function flips(g, b, i, p) {
  const out = [];
  DIRS.forEach(([dx, dy]) => {
    const run = [];
    let x = (i % g.w) + dx, y = Math.floor(i / g.w) + dy;
    while (at(g, b, x, y) === String(3 - p)) { run.push(y * g.w + x); x += dx; y += dy; }
    if (run.length && at(g, b, x, y) === String(p)) out.push(...run);
  });
  return out;
}
const legal = (g, b, p) => [...b].map((_, i) => i).filter((i) => b[i] === '0' && (!g.drop || i + g.w >= b.length || b[i + g.w] !== '0') && (!g.flip || flips(g, b, i, p).length));
const wins = (g, b, i, p) => DIRS.slice(0, 4).some(([dx, dy]) => {
  let n = 1;
  [1, -1].forEach((s) => { let k = 1; while (at(g, b, (i % g.w) + dx * s * k, Math.floor(i / g.w) + dy * s * k) === String(p)) { n++; k++; } });
  return n >= 4;
});
const fresh = (key) => {
  const g = GAMES[key], b = Array(g.w * g.h).fill('0');
  if (g.flip) { b[27] = b[36] = '2'; b[28] = b[35] = '1'; }
  return { game: key, board: b.join(''), turn: 1, winner: 0 };
};
function play(room, i) {
  const g = GAMES[room.game], p = room.turn;
  if (room.winner || !legal(g, room.board, p).includes(i)) return null;
  const b = [...room.board];
  if (g.flip) flips(g, room.board, i, p).forEach((j) => { b[j] = String(p); });
  b[i] = String(p);
  const board = b.join('');
  let turn = 3 - p, winner = 0;
  if (g.flip) {
    if (!legal(g, board, turn).length) turn = p;
    if (!legal(g, board, turn).length) { const a = b.filter((c) => c === '1').length, z = b.filter((c) => c === '2').length; winner = a === z ? 3 : a > z ? 1 : 2; }
  } else if (wins(g, board, i, p)) winner = p;
  else if (!board.includes('0')) winner = 3;
  return { ...room, board, turn, winner };
}
function jarvis(room) {
  const g = GAMES[room.game], b = room.board;
  const score = (i) => {
    const x = i % g.w, y = Math.floor(i / g.w);
    if (g.flip) return flips(g, b, i, 2).length + ((x === 0 || x === g.w - 1) && (y === 0 || y === g.h - 1) ? 50 : 0) + Math.random();
    return (wins(g, b, i, 2) ? 100 : wins(g, b, i, 1) ? 50 : 0) - Math.abs(x - (g.w - 1) / 2) - Math.abs(y - (g.h - 1) / 2) / 3 + Math.random();
  };
  return legal(g, b, 2).map((i) => [score(i), i]).sort((a, c) => c[0] - a[0])[0]?.[1];
}

export default function MultiGames() {
  const [key, setKey] = useState('four');
  const [code, setCode] = useState('');
  const [room, setRoom] = useState(null);
  const [rooms, setRooms] = useState({});
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState('');
  const uid = getAuth().currentUser?.uid;
  const db = getDatabase();
  useEffect(() => onValue(ref(db, 'sceneflix/games'), (s) => setRooms(s.val() || {})), []);
  const live = code && code !== 'ai' ? rooms[code] : room;
  const me = code === 'ai' || live?.host === uid ? 1 : 2;
  useEffect(() => {
    if (code !== 'ai' || !room || room.winner || room.turn !== 2) return;
    const t = setTimeout(() => setRoom((r) => play(r, jarvis(r)) || r), 600);
    return () => clearTimeout(t);
  }, [code, room]);
  const fail = () => setNote('Online play failed. The owner needs to publish the new database rules.');
  const host = async (open) => {
    if (!uid) return setNote('Still signing in. Please try again.');
    const c = Math.random().toString(36).slice(2, 7).toUpperCase();
    try { await set(ref(db, `sceneflix/games/${c}`), { ...fresh(key), host: uid, open, at: Date.now() }); setCode(c); setNote(''); } catch { fail(); }
  };
  const join = async (c) => {
    if (!uid || !rooms[c]) return setNote('No room with that code');
    try {
      const r = await runTransaction(ref(db, `sceneflix/games/${c}`), (v) => (!v ? v : v.host === uid || (v.guest && v.guest !== uid) ? undefined : { ...v, guest: uid, open: false }));
      if (r.committed && r.snapshot.exists()) { setCode(c); setNote(''); } else setNote('That room is full');
    } catch { fail(); }
  };
  const move = (i) => {
    if (live.winner || live.turn !== me) return;
    if (code === 'ai') return setRoom((r) => play(r, i) || r);
    if (!live.guest) return;
    runTransaction(ref(db, `sceneflix/games/${code}`), (v) => (!v ? v : v.turn !== me ? undefined : play(v, i) || undefined)).catch(fail);
  };
  const rematch = () => (code === 'ai' ? setRoom(fresh(live.game)) : set(ref(db, `sceneflix/games/${code}`), { ...live, ...fresh(live.game) }).catch(fail));
  const invite = () => {
    const text = `Play ${GAMES[live.game].name} with me on SceneFlix. Game Mode > Multiplayer > code ${code} ${location.origin}${location.pathname}`;
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else { navigator.clipboard?.writeText(text); setNote('Invite copied'); }
  };
  const btn = 'px-3 py-2 rounded-xl text-xs font-black text-white';
  if (live) {
    const g = GAMES[live.game];
    const status = live.winner ? (live.winner === 3 ? 'Draw!' : live.winner === me ? 'You win!' : 'You lose') : code !== 'ai' && !live.guest ? `Waiting for a player. Code: ${code}` : live.turn === me ? 'Your turn' : code === 'ai' ? 'Jarvis is thinking…' : "Opponent's turn";
    return (
      <div className="space-y-2">
        <button type="button" onClick={() => { setCode(''); setRoom(null); }} className="text-xs font-bold text-zinc-300">← Lobby</button>
        <p className="text-sm font-black text-white text-center">{g.name} · {status}</p>
        <div className="grid gap-1 p-2 rounded-2xl bg-slate-950 border border-cyan-500/50 shadow-[0_0_24px_rgba(34,211,238,0.35)]" style={{ gridTemplateColumns: `repeat(${g.w}, 1fr)` }}>
          {[...live.board].map((c, i) => (
            <button key={i} type="button" onClick={() => move(g.drop ? legal(g, live.board, me).find((j) => j % g.w === i % g.w) ?? -1 : i)} className="aspect-square rounded-full bg-slate-900 border border-white/10 flex items-center justify-center">
              {c !== '0' && <span className={`w-4/5 h-4/5 rounded-full ${c === '1' ? 'bg-cyan-400 shadow-[0_0_12px_#22d3ee]' : 'bg-rose-500 shadow-[0_0_12px_#f43f5e]'}`} />}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-center text-zinc-400">You are {me === 1 ? 'blue' : 'red'}. {g.tip}.</p>
        <div className="flex justify-center gap-2">
          {code !== 'ai' && !live.guest && <button type="button" onClick={invite} className={`${btn} bg-violet-600`}>Invite friend</button>}
          {!!live.winner && <button type="button" onClick={rematch} className={`${btn} bg-red-600`}>Rematch</button>}
        </div>
        {note && <p className="text-[11px] text-center text-amber-300">{note}</p>}
      </div>
    );
  }
  const waiting = Object.entries(rooms).filter(([, r]) => r.open && !r.guest && r.host !== uid && Date.now() - r.at < 600000);
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-1.5">
        {Object.entries(GAMES).map(([k, g]) => <button key={k} type="button" onClick={() => setKey(k)} className={`${btn} border ${key === k ? 'bg-cyan-600 border-cyan-300' : 'bg-zinc-900 border-white/10'}`}>{g.name}</button>)}
      </div>
      <button type="button" onClick={() => { setRoom(fresh(key)); setCode('ai'); }} className={`${btn} w-full bg-violet-600`}>🤖 Play with Jarvis</button>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => host(false)} className={`${btn} bg-red-600`}>Invite a friend</button>
        <button type="button" onClick={() => host(true)} className={`${btn} bg-emerald-600`}>Play online</button>
      </div>
      <div className="flex gap-1.5">
        <input value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase())} placeholder="Enter invite code" className="flex-1 min-w-0 bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white" />
        <button type="button" onClick={() => join(typed.trim())} className={`${btn} bg-zinc-800`}>Join</button>
      </div>
      {waiting.map(([c, r]) => <button key={c} type="button" onClick={() => join(c)} className={`${btn} w-full bg-zinc-900 border border-emerald-500/40`}>Join {GAMES[r.game]?.name} · player waiting</button>)}
      {!waiting.length && <p className="text-[11px] text-center text-zinc-500">No players waiting right now. Tap Play online to open a room.</p>}
      {note && <p className="text-[11px] text-center text-amber-300">{note}</p>}
    </div>
  );
}
