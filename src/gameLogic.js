// Chess: 64-char string, white uppercase moves up. No castling or en passant.
export const CHESS_START = 'rnbqkbnrpppppppp' + '.'.repeat(32) + 'PPPPPPPPRNBQKBNR';
const side = (p) => (p === '.' ? 0 : p === p.toUpperCase() ? 1 : 2);
const STEPS = { n: [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
STEPS.q = STEPS.k = [...STEPS.b, ...STEPS.r];
function raw(b, i) {
  const p = b[i], me = side(p), t = p.toLowerCase(), x = i % 8, y = i >> 3, out = [];
  const at = (a, c) => (a < 0 || c < 0 || a > 7 || c > 7 ? -1 : c * 8 + a);
  if (t === 'p') {
    const d = me === 1 ? -1 : 1, one = at(x, y + d);
    if (one >= 0 && b[one] === '.') { out.push(one); const two = at(x, y + 2 * d); if (y === (me === 1 ? 6 : 1) && b[two] === '.') out.push(two); }
    [-1, 1].forEach((s) => { const j = at(x + s, y + d); if (j >= 0 && side(b[j]) === 3 - me) out.push(j); });
  } else STEPS[t].forEach(([dx, dy]) => {
    for (let k = 1; k < 8; k++) {
      const j = at(x + dx * k, y + dy * k);
      if (j < 0 || side(b[j]) === me) break;
      out.push(j);
      if (b[j] !== '.' || t === 'n' || t === 'k') break;
    }
  });
  return out;
}
export function chessApply(b, from, to) {
  const n = [...b];
  n[to] = n[from]; n[from] = '.';
  if (n[to] === 'P' && to < 8) n[to] = 'Q';
  if (n[to] === 'p' && to > 55) n[to] = 'q';
  return n.join('');
}
export const inCheck = (b, me) => { const k = b.indexOf(me === 1 ? 'K' : 'k'); return [...b].some((p, i) => side(p) === 3 - me && raw(b, i).includes(k)); };
export const chessMoves = (b, me) => [...b].flatMap((p, i) => (side(p) === me ? raw(b, i).filter((j) => !inCheck(chessApply(b, i, j), me)).map((j) => [i, j]) : []));
const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0, '.': 0 };
export function chessBot(b) {
  const score = ([f, t]) => {
    const n = chessApply(b, f, t), replies = chessMoves(n, 1);
    if (!replies.length) return inCheck(n, 1) ? 1000 : -5;
    const worst = Math.max(...replies.map(([, to]) => VALUE[n[to].toLowerCase()]));
    return VALUE[b[t].toLowerCase()] - worst + Math.random() * 0.5;
  };
  return chessMoves(b, 2).map((m) => [score(m), m]).sort((a, c) => c[0] - a[0])[0]?.[1];
}

// Carrom and pool share one disc engine. Disc: [x, y, type, alive]; type 0 striker, 1, 2, 3 queen.
export function discStart(game) {
  const d = [[180, game === 'carrom' ? 300 : 280, 0, 1]];
  if (game === 'carrom') {
    d.push([180, 180, 3, 1]);
    for (let i = 0; i < 18; i++) { const r = i < 6 ? 22 : 43, a = i < 6 ? (i * Math.PI) / 3 : ((i - 6) * Math.PI) / 6; d.push([180 + r * Math.cos(a), 180 + r * Math.sin(a), 1 + (i % 2), 1]); }
  } else for (let row = 0, n = 0; row < 4; row++) for (let k = 0; k <= row; k++, n++) d.push([180 + (k - row / 2) * 23, 130 - row * 20, n === 4 ? 3 : 1 + (n % 2), 1]);
  return d;
}
export const POCKETS = { carrom: [[24, 24], [336, 24], [24, 336], [336, 336]], pool: [[22, 22], [338, 22], [18, 180], [342, 180], [22, 338], [338, 338]] };
export const radius = (game, type) => (game === 'carrom' && type === 0 ? 15 : 11);
export function physics(game, d, v) {
  // one frame; v holds velocities. Returns the types pocketed.
  const sunk = [];
  for (let s = 0; s < 4; s++) d.forEach((a, i) => {
    if (!a[3]) return;
    const r = radius(game, a[2]);
    a[0] += v[i][0] / 4; a[1] += v[i][1] / 4;
    [0, 1].forEach((k) => { if (a[k] < 14 + r) { a[k] = 14 + r; v[i][k] = Math.abs(v[i][k]); } if (a[k] > 346 - r) { a[k] = 346 - r; v[i][k] = -Math.abs(v[i][k]); } });
    if (POCKETS[game].some(([px, py]) => Math.hypot(a[0] - px, a[1] - py) < 19)) { a[3] = 0; v[i] = [0, 0]; sunk.push(a[2]); return; }
    d.forEach((b, j) => {
      if (j <= i || !b[3]) return;
      const dx = b[0] - a[0], dy = b[1] - a[1], dist = Math.hypot(dx, dy) || 1, gap = r + radius(game, b[2]) - dist;
      if (gap <= 0) return;
      const nx = dx / dist, ny = dy / dist, hit = (v[i][0] - v[j][0]) * nx + (v[i][1] - v[j][1]) * ny;
      a[0] -= (nx * gap) / 2; a[1] -= (ny * gap) / 2; b[0] += (nx * gap) / 2; b[1] += (ny * gap) / 2;
      if (hit > 0) { v[i] = [v[i][0] - hit * nx, v[i][1] - hit * ny]; v[j] = [v[j][0] + hit * nx, v[j][1] + hit * ny]; }
    });
  });
  v.forEach((s, i) => { s[0] *= 0.978; s[1] *= 0.978; if (Math.hypot(s[0], s[1]) < 0.12) v[i] = [0, 0]; });
  return sunk;
}
export const home = (game, turn) => [180, game === 'carrom' ? (turn === 1 ? 300 : 60) : 280, 0, 1];
export function endShot(game, s, sunk) {
  const d = s.d.map((x) => [...x]), me = s.turn;
  const left = (t) => d.filter((x) => x[2] === t && x[3]).length;
  const score = [...s.score];
  sunk.forEach((t) => { if (t === 3) score[me - 1] += 3; else if (t) score[t - 1] += 1; });
  if (sunk.includes(0)) score[me - 1] = Math.max(0, score[me - 1] - 1);
  const turn = sunk.some((t) => t === me || t === 3) && !sunk.includes(0) ? me : 3 - me;
  const winner = left(1) && left(2) ? 0 : score[0] === score[1] ? 3 : score[0] > score[1] ? 1 : 2;
  d[0] = home(game, turn);
  return { d, turn, winner, score };
}
export function discBot(game, d) {
  const coins = d.filter((c) => c[3] && (c[2] === 2 || c[2] === 3));
  const c = coins[Math.floor(Math.random() * coins.length)] || d[1];
  const p = [...POCKETS[game]].sort((a, b) => Math.hypot(c[0] - a[0], c[1] - a[1]) - Math.hypot(c[0] - b[0], c[1] - b[1]))[0];
  const len = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
  const a = Math.atan2(c[1] + ((c[1] - p[1]) / len) * 22 - d[0][1], c[0] + ((c[0] - p[0]) / len) * 22 - d[0][0]) + (Math.random() - 0.5) * 0.07;
  return [Math.cos(a) * 12, Math.sin(a) * 12];
}
