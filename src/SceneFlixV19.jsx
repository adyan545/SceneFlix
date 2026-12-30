import MultiGames from './MultiGames';
import { HEROES } from './HeroArena';
import HeroArena from './HeroGames';
import HeroSwing from './HeroSwing';
import React, { useState, useEffect, useRef } from 'react';
import { checkOwnerPassword, checkAdminPassword } from './secure.js';
import {
  Shield, Settings, Sparkles, Gamepad2, Users, Bell, Upload, Check, Trash2,
  X, Send, Image as ImageIcon, Film, FileText, MessageCircle, Heart, Share2,
  Play, Plus, Search, Bot, Crown, Star, Award, ExternalLink, FolderPlus, Layers,
  RefreshCw, Edit3, CheckCircle2, Clock, Radio, Tv, Camera, Bookmark, ThumbsUp,
  ChevronLeft, ChevronRight, ArrowUp, Zap, Lock
} from 'lucide-react';

// ---------- CONSTANTS ----------
export const DEFAULT_SUBFOLDERS = [
  'TWIXTOR SCENEPACKS',
  'INTRO CLIPS',
  'REVERSED CLIPS',
  'PARALLEL SCENEPACKS',
  'SHORT CLIPS'
];


const APP_ICON_COLORS = [
  { name: 'Crimson Red', hex: '#ef4444' },
  { name: 'Cyber Cyan', hex: '#06b6d4' },
  { name: 'Royal Gold', hex: '#f59e0b' },
  { name: 'Neon Purple', hex: '#a855f7' },
  { name: 'Emerald', hex: '#10b981' },
  { name: 'Hot Rose', hex: '#f43f5e' },
  { name: 'Cobalt Blue', hex: '#3b82f6' },
  { name: 'Solar Orange', hex: '#f97316' },
  { name: 'Hot Pink', hex: '#ec4899' },
  { name: 'Platinum', hex: '#e2e8f0' }
];

export const APP_FONTS = [
  { id: 'default', label: 'Default (System)', family: 'system-ui, -apple-system, sans-serif' },
  { id: 'inter', label: 'Inter Clean', family: '"Inter", system-ui, sans-serif' },
  { id: 'poppins', label: 'Poppins Bold', family: '"Poppins", sans-serif' },
  { id: 'montserrat', label: 'Montserrat', family: '"Montserrat", sans-serif' },
  { id: 'bebas', label: 'Bebas Neue', family: '"Bebas Neue", Impact, sans-serif' },
  { id: 'oswald', label: 'Oswald', family: '"Oswald", sans-serif' },
  { id: 'orbitron', label: 'Orbitron Sci-Fi', family: '"Orbitron", sans-serif' },
  { id: 'rajdhani', label: 'Rajdhani Tech', family: '"Rajdhani", sans-serif' },
  { id: 'space', label: 'Space Grotesk', family: '"Space Grotesk", sans-serif' },
  { id: 'syne', label: 'Syne Studio', family: '"Syne", sans-serif' },
  { id: 'rubik', label: 'Rubik Round', family: '"Rubik", sans-serif' },
  { id: 'exo', label: 'Exo 2', family: '"Exo 2", sans-serif' },
  { id: 'mono', label: 'JetBrains Mono', family: '"JetBrains Mono", ui-monospace, monospace' },
  { id: 'serif', label: 'Playfair Display', family: '"Playfair Display", Georgia, serif' },
  { id: 'cinzel', label: 'Cinzel Cinema', family: '"Cinzel", Georgia, serif' }
];

export const LOGO_ANIMATIONS = [
  { id: 'web-drop', label: '1. Web Drop (Default)' },
  { id: 'glitch-pop', label: '2. Glitch Pop' },
  { id: 'spin-360', label: '3. Spin 360°' },
  { id: 'pulse-glow', label: '4. Pulse Glow' },
  { id: 'shake-jolt', label: '5. Shake Jolt' },
  { id: 'flip-card', label: '6. 3D Flip Card' },
  { id: 'neon-flicker', label: '7. Neon Flicker' },
  { id: 'zoom-punch', label: '8. Zoom Punch' },
  { id: 'swing-pendulum', label: '9. Swing Pendulum' },
  { id: 'gravity-bounce', label: '10. Gravity Bounce' }
];

// 15 Useful Owner God Mode Features (Only visible & usable in Owner Mode)
export const OWNER_15_FEATURES = [
  { id: 'wallpaper_sync', label: 'Global UI Wallpaper Sync', desc: 'Applies owner wallpaper across app' },
  { id: 'font_lock', label: 'Global Font Lock', desc: 'Locks selected font for Studio' },
  { id: 'maintenance_banner', label: 'Maintenance Mode Banner', desc: 'Shows maintenance alert bar' },
  { id: 'force_glass', label: 'Force Glass UI Default', desc: 'Keeps iPhone glass theme ON' },
  { id: 'mega_editor', label: 'Live Mega Pack Editor', desc: 'Enables live banner editing' },
  { id: 'logo_override', label: 'Live Logo Override', desc: 'Syncs custom app & profile logo' },
  { id: 'admin_gate', label: 'Admin Request Gatekeeper', desc: 'Approve/reject Telegram IDs' },
  { id: 'bc_dispatch', label: 'Owner Broadcast Dispatcher', desc: 'Owner-only media broadcasts' },
  { id: 'auto_subfolders', label: 'Auto-Create 5 Sub-Folders', desc: 'Enforces 5 default clip folders' },
  { id: 'clip_queue', label: 'Clip Approval Queue', desc: 'Approve user uploads before publish' },
  { id: 'tg_gate', label: 'Telegram Join Gate', desc: 'Toggle Telegram gate notice' },
  { id: 'social_switch', label: 'Social Apps Enable/Disable', desc: 'Control Social Apps access' },
  { id: 'game_switch', label: 'Game Mode Enable/Disable', desc: 'Control Game Mode access' },
  { id: 'backup_json', label: 'Backup Config Export (JSON)', desc: 'Download studio settings backup' },
  { id: 'factory_reset', label: 'Reset Studio Defaults', desc: 'Restore clean default settings' }
];

// 10 Best Working User Customizing Features
export const USER_10_FEATURES = [
  { id: 'glass_ui', label: 'iPhone Glass UI', desc: 'Blur glass cards & dock' },
  { id: 'amoled_black', label: 'AMOLED Pure Black', desc: 'Deep pure-black background' },
  { id: 'compact_cards', label: 'Compact Card Density', desc: 'Tighter studio layout' },
  { id: 'night_dimmer', label: 'Night Dimmer Overlay', desc: 'Soft warm eye-care screen dim' },
  { id: 'high_contrast', label: 'High-Contrast Text', desc: 'Sharper readability' },
  { id: 'reduced_motion', label: 'Reduced Motion', desc: 'Calmer animations' },
  { id: 'neon_glow', label: 'Red Neon Accent Glow', desc: 'Glowing card borders' },
  { id: 'large_text', label: 'Large Readable Text', desc: 'Boosts UI text size' },
  { id: 'dock_labels', label: 'Floating Dock Labels', desc: 'Shows text under icons' },
  { id: 'auto_save', label: 'Auto-Save Preferences', desc: 'Remembers all your choices' }
];

const readJSON = (k, fallback) => {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJSON = (k, val) => {
  try { localStorage.setItem(k, JSON.stringify(val)); } catch {}
};

// Membership Tier helper
export const getMemberTier = (downloads = 0) => {
  if (downloads >= 100) return { name: 'Diamond', color: 'text-cyan-300 border-cyan-400/50 bg-cyan-950/40', next: 'Max Tier', target: 100 };
  if (downloads >= 40) return { name: 'Platinum', color: 'text-slate-200 border-slate-300/50 bg-slate-800/60', next: 'Diamond', target: 100 };
  if (downloads >= 10) return { name: 'Gold', color: 'text-amber-300 border-amber-400/50 bg-amber-950/40', next: 'Platinum', target: 40 };
  return { name: 'Member', color: 'text-zinc-300 border-zinc-600 bg-zinc-900', next: 'Gold', target: 10 };
};

// Time-based Greeting
export const getGreeting = (name = 'Editor') => {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return `Good Morning, ${name}`;
  if (h >= 12 && h < 17) return `Good Afternoon, ${name}`;
  if (h >= 17 && h < 21) return `Good Evening, ${name}`;
  return `Good Night, ${name}`;
};

// ---------- LOGO WITH WEB DROP & 10 ANIMATIONS ----------
export function AnimatedSceneFlixLogo({ logoSrc = '/icon-192.png', animId = 'web-drop', size = 40 }) {
  const [playing, setPlaying] = useState(false);

  const trigger = () => {
    setPlaying(false);
    requestAnimationFrame(() => {
      setPlaying(true);
      setTimeout(() => setPlaying(false), 1200);
    });
  };

  return (
    <div className="relative inline-flex items-center justify-center cursor-pointer select-none" onClick={trigger} title="Tap logo for animation">
      {playing && animId === 'web-drop' && (
        <div
          className="anim-web-strand absolute left-1/2 -translate-x-1/2 bottom-[-46px] w-[2px] h-[54px] bg-gradient-to-t from-white via-white/90 to-red-200/80 pointer-events-none z-20"
          style={{ boxShadow: '0 0 8px rgba(255,255,255,0.9)' }}
        />
      )}
      <img
        src={logoSrc || './icon-192.png'}
        onError={(e) => {
          if (e.currentTarget.dataset.fb !== '1') {
            e.currentTarget.dataset.fb = '1';
            e.currentTarget.src = './icon-192.png';
          }
        }}
        alt="SceneFlix Logo"
        style={{ width: size, height: size }}
        className={`rounded-xl object-cover border border-white/25 shadow-lg bg-zinc-950 ${playing ? 'anim-' + animId : ''}`}
      />
    </div>
  );
}

// ---------- WORKING GAMES (RACING, RUNNING, ARCADE, PUZZLE) ----------
const GAMES_LIST = [
  { id: 'neon-racer', name: 'Turbo Highway Race', tag: 'Racing', desc: 'Switch lanes to dodge oncoming cars!' },
  { id: 'web-runner', name: 'Spider Web Runner', tag: 'Running', desc: 'Jump over obstacles & beat your high score.' },
  { id: 'web-shooter', name: 'Web Shooter Tap', tag: 'Arcade', desc: 'Tap targets before they move!' },
  { id: 'reflex-flash', name: 'Reflex Flash', tag: 'Speed', desc: 'Tap the instant the screen turns GREEN.' },
  { id: 'memory-match', name: 'Hero Memory Match', tag: 'Puzzle', desc: 'Flip cards and match all pairs.' },
  { id: 'reactor-charge', name: 'Arc Reactor Charge', tag: 'Marvel', desc: 'Rapid tap to charge 100% in 10s!' },
  { id: 'beat-tapper', name: 'Velocity Beat Tap', tag: 'Editor', desc: 'Tap when the bar hits the center zone.' },
  { id: 'shield-bounce', name: 'Shield Paddle Bounce', tag: 'Action', desc: 'Keep the ball bouncing with the paddle.' },
  { id: 'speed-math', name: 'Frame Rate Math', tag: 'Brain', desc: 'Solve quick FPS & Twixtor math.' },
  { id: 'number-vault', name: 'Vault Code Crack', tag: 'Puzzle', desc: 'Guess the secret 2-digit vault PIN.' }
];


const MARVEL_GAMES_LIST = [
  { id: 'mv-ironman', name: 'Iron Man Repulsor Tap', tag: 'Marvel', desc: 'Blast targets with Mark 85 repulsor!' },
  { id: 'mv-spiderman', name: 'Spider-Man Swing Jump', tag: 'Marvel', desc: 'Swing and dodge city obstacles!' },
  { id: 'mv-thor', name: 'Thor Stormbreaker Reflex', tag: 'Marvel', desc: 'Strike the instant lightning turns GREEN!' },
  { id: 'mv-hulk', name: 'Hulk Gamma Charge', tag: 'Marvel', desc: 'Rapid tap to smash at 100% power!' },
  { id: 'mv-cap', name: 'Captain Shield Bounce', tag: 'Marvel', desc: 'Keep the Vibranium shield bouncing!' },
  { id: 'mv-strange', name: 'Dr. Strange Time Math', tag: 'Marvel', desc: 'Solve Multiverse frame math fast!' },
  { id: 'mv-panther', name: 'Black Panther Match', tag: 'Marvel', desc: 'Match Vibranium hero cards!' },
  { id: 'mv-deadpool', name: 'Deadpool Highway Race', tag: 'Marvel', desc: 'Dodge traffic in Deadpool style!' },
  { id: 'mv-loki', name: 'Loki TVA Beat Sync', tag: 'Marvel', desc: 'Hit the timeline beat right in the green!' },
  { id: 'mv-thanos', name: 'Thanos Gauntlet Code', tag: 'Marvel', desc: 'Crack the 2-digit Infinity Vault PIN!' }
];
const MARVEL_GAME_MAP = {
  'mv-ironman': 'ironman-repulsor',
  'mv-spiderman': 'web-runner',
  'mv-thor': 'reflex-flash',
  'mv-hulk': 'reactor-charge',
  'mv-cap': 'shield-bounce',
  'mv-strange': 'speed-math',
  'mv-panther': 'memory-match',
  'mv-deadpool': 'neon-racer',
  'mv-loki': 'beat-tapper',
  'mv-thanos': 'number-vault'
};

function MiniGameRunner({ game, logoSrc, onBack }) {
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [msg, setMsg] = useState('Ready! Tap to play.');

  // Racing game state
  const [carLane, setCarLane] = useState(1); // 0,1,2
  const [enemies, setEnemies] = useState([{ lane: 0, y: 0 }]);

  // Runner game state
  const [jumpY, setJumpY] = useState(0);
  const [obsX, setObsX] = useState(100);
  const jumpingRef = useRef(false);


  // Iron Man Repulsor state
  const [repulsorPos, setRepulsorPos] = useState({ top: '48%', left: '50%' });
  const [repulsorBlast, setRepulsorBlast] = useState(false);

  // Web Shooter state
  const [targetPos, setTargetPos] = useState({ top: '45%', left: '45%' });

  // Reflex state
  const [reflexState, setReflexState] = useState('idle'); // idle | wait | go
  const reflexStartRef = useRef(0);

  // Memory Match state
  const symbols = ['🕸', '🎬', '⚡', '🔥', '🛡️', '🎯'];
  const [cards, setCards] = useState(() =>
    [...symbols, ...symbols].sort(() => Math.random() - 0.5).map((sym, i) => ({ id: i, sym, flipped: false, matched: false }))
  );
  const [picked, setPicked] = useState([]);

  // Reactor charge
  const [charge, setCharge] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [charging, setCharging] = useState(false);

  // Beat tapper
  const [barPos, setBarPos] = useState(50);
  const barDirRef = useRef(1);

  // Shield bounce
  const [ball, setBall] = useState({ x: 50, y: 20, dx: 2.2, dy: 2.8 });
  const [paddleX, setPaddleX] = useState(50);

  // Speed math
  const [mathQ, setMathQ] = useState({ a: 24, b: 2, ans: 48 });
  const [mathInput, setMathInput] = useState('');

  // Vault PIN
  const [vaultPin] = useState(() => Math.floor(10 + Math.random() * 89));
  const [guess, setGuess] = useState('');

  // Racing loop
  useEffect(() => {
    if (game.id !== 'neon-racer' || gameOver) return;
    const t = setInterval(() => {
      setEnemies((prev) => {
        let next = prev.map((e) => ({ ...e, y: e.y + 8 })).filter((e) => e.y < 108);
        if (Math.random() < 0.35 && next.length < 3) {
          next.push({ lane: Math.floor(Math.random() * 3), y: 0 });
        }
        const hit = next.some((e) => e.lane === carLane && e.y >= 72 && e.y <= 94);
        if (hit) {
          setGameOver(true);
          setMsg('Crash! Tap Restart to race again.');
        } else {
          setScore((s) => s + 1);
        }
        return next;
      });
    }, 110);
    return () => clearInterval(t);
  }, [game.id, carLane, gameOver]);

  // Runner loop
  useEffect(() => {
    if (game.id !== 'web-runner' || gameOver) return;
    const t = setInterval(() => {
      setObsX((prev) => {
        const next = prev <= -8 ? 100 : prev - 5;
        if (next === 100) setScore((s) => s + 10);
        if (next > 14 && next < 28 && jumpY < 28) {
          setGameOver(true);
          setMsg('Tripped! Tap Restart to run again.');
        }
        return next;
      });
    }, 55);
    return () => clearInterval(t);
  }, [game.id, jumpY, gameOver]);

  const doJump = () => {
    if (jumpingRef.current || gameOver) return;
    jumpingRef.current = true;
    setJumpY(72);
    setTimeout(() => {
      setJumpY(0);
      jumpingRef.current = false;
    }, 420);
  };

  // Reactor timer
  useEffect(() => {
    if (game.id !== 'reactor-charge' || !charging || timeLeft <= 0) return;
    const t = setInterval(() => {
      setTimeLeft((s) => {
        if (s <= 1) { setCharging(false); setMsg(charge >= 100 ? 'Arc Reactor FULL!' : 'Time up!'); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [game.id, charging, timeLeft, charge]);

  // Beat tapper loop
  useEffect(() => {
    if (game.id !== 'beat-tapper') return;
    const t = setInterval(() => {
      setBarPos((p) => {
        let next = p + barDirRef.current * 4;
        if (next >= 96 || next <= 4) barDirRef.current *= -1;
        return Math.max(4, Math.min(96, next));
      });
    }, 35);
    return () => clearInterval(t);
  }, [game.id]);

  // Shield bounce loop
  useEffect(() => {
    if (game.id !== 'shield-bounce' || gameOver) return;
    const t = setInterval(() => {
      setBall((b) => {
        let nx = b.x + b.dx;
        let ny = b.y + b.dy;
        let ndx = b.dx;
        let ndy = b.dy;
        if (nx <= 4 || nx >= 96) ndx = -ndx;
        if (ny <= 4) ndy = -ndy;
        if (ny >= 82 && ny <= 90 && Math.abs(nx - paddleX) < 18 && ndy > 0) {
          ndy = -Math.abs(ndy);
          setScore((s) => s + 10);
        }
        if (ny > 96) {
          setGameOver(true);
          setMsg('Missed! Tap Restart.');
        }
        return { x: nx, y: ny, dx: ndx, dy: ndy };
      });
    }, 35);
    return () => clearInterval(t);
  }, [game.id, paddleX, gameOver]);

  const resetGame = () => {
    setScore(0);
    setGameOver(false);
    setMsg('Ready! Play on.');
    setEnemies([{ lane: 0, y: 0 }]);
    setCarLane(1);
    setObsX(100);
    setJumpY(0);
    setCharge(0);
    setTimeLeft(10);
    setCharging(false);
    setBall({ x: 50, y: 20, dx: 2.2, dy: 2.8 });
    setPaddleX(50);
  };

  const flipCard = (idx) => {
    if (picked.length === 2 || cards[idx].flipped || cards[idx].matched) return;
    const updated = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    setCards(updated);
    const nextPicked = [...picked, idx];
    setPicked(nextPicked);
    if (nextPicked.length === 2) {
      const [a, b] = nextPicked;
      if (updated[a].sym === updated[b].sym) {
        setTimeout(() => {
          setCards((prev) => prev.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c)));
          setScore((s) => s + 25);
          setPicked([]);
        }, 250);
      } else {
        setTimeout(() => {
          setCards((prev) => prev.map((c, i) => (i === a || i === b ? { ...c, flipped: false } : c)));
          setPicked([]);
        }, 550);
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button type="button" onClick={onBack} className="text-xs font-bold text-zinc-300 bg-zinc-900 border border-white/10 px-3 py-1.5 rounded-xl">
          ← All Games
        </button>
        <div className="text-right">
          <p className="text-xs font-black text-white">{game.name}</p>
          <p className="text-[10px] text-red-400 font-bold">Score: {score}</p>
        </div>
      </div>

      <div className="relative h-72 rounded-3xl bg-zinc-950 border border-red-500/30 overflow-hidden flex flex-col items-center justify-center p-3">
        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 bg-black/75 px-2.5 py-1 rounded-full border border-white/10 z-20">
          <img src={logoSrc} alt="" className="w-3.5 h-3.5 rounded" />
          <span className="text-[9px] font-black text-white">SceneFlix • @adyaan_aep</span>
        </div>

        {/* 1. RACING GAME */}
        {game.id === 'neon-racer' && (
          <div className="w-full h-full flex flex-col justify-between pt-8">
            <div className="relative flex-1 grid grid-cols-3 bg-zinc-900/90 rounded-2xl border border-white/10 overflow-hidden">
              {[0, 1, 2].map((l) => (
                <div key={l} className="border-r border-dashed border-white/15 last:border-r-0 relative" />
              ))}
              {enemies.map((e, i) => (
                <div
                  key={i}
                  style={{ top: `${e.y}%`, left: `${e.lane * 33.33 + 16.66}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-2xl"
                >
                  🚓
                </div>
              ))}
              <div
                style={{ top: '82%', left: `${carLane * 33.33 + 16.66}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 text-3xl transition-all duration-100"
              >
                🏎️
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 mt-2">
              <button type="button" onClick={() => setCarLane((l) => Math.max(0, l - 1))} className="flex-1 bg-zinc-800 py-2 rounded-xl text-white font-black flex justify-center">
                <ChevronLeft className="w-5 h-5" />
              </button>
              {gameOver ? (
                <button type="button" onClick={resetGame} className="px-4 py-2 bg-red-600 rounded-xl text-xs font-black text-white">Restart</button>
              ) : (
                <span className="text-[10px] text-zinc-400 font-bold">Dodge Cars!</span>
              )}
              <button type="button" onClick={() => setCarLane((l) => Math.min(2, l + 1))} className="flex-1 bg-zinc-800 py-2 rounded-xl text-white font-black flex justify-center">
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* 2. RUNNING GAME */}
        {game.id === 'web-runner' && (
          <div className="w-full h-full flex flex-col justify-between pt-8" onClick={doJump}>
            <div className="relative flex-1 bg-gradient-to-b from-slate-900 to-zinc-950 rounded-2xl border border-white/10 overflow-hidden">
              <div className="absolute bottom-6 left-0 right-0 h-1 bg-red-500/60" />
              <div
                style={{ bottom: `${24 + jumpY}px`, left: '18%' }}
                className="absolute text-3xl transition-all duration-200"
              >
                🕸
              </div>
              <div
                style={{ bottom: '24px', left: `${obsX}%` }}
                className="absolute text-2xl"
              >
                🚧
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 mt-2">
              {gameOver ? (
                <button type="button" onClick={(e) => { e.stopPropagation(); resetGame(); }} className="w-full py-2 bg-red-600 rounded-xl text-xs font-black text-white">Restart Run</button>
              ) : (
                <button type="button" onClick={(e) => { e.stopPropagation(); doJump(); }} className="w-full py-2 bg-emerald-600 rounded-xl text-xs font-black text-white flex items-center justify-center gap-1">
                  <ArrowUp className="w-4 h-4" /> TAP TO JUMP
                </button>
              )}
            </div>
          </div>
        )}

        {/* IRON MAN REPULSOR */}
        {game.id === 'ironman-repulsor' && (
          <div className="w-full h-full pt-7 relative flex flex-col justify-between">
            <button
              type="button"
              onClick={() => {
                setRepulsorBlast(true);
                setScore((s) => s + 15);
                setMsg('Repulsor Blast! +15');
                setRepulsorPos({
                  top: `${22 + Math.floor(Math.random() * 56)}%`,
                  left: `${18 + Math.floor(Math.random() * 64)}%`
                });
                setTimeout(() => setRepulsorBlast(false), 260);
              }}
              style={{ top: repulsorPos.top, left: repulsorPos.left }}
              className={`absolute w-14 h-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cyan-300 bg-gradient-to-br from-amber-500 via-red-600 to-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.85)] flex items-center justify-center transition-transform ${repulsorBlast ? 'scale-125' : 'active:scale-90'}`}
            >
              <span className="text-xs font-black text-white">⚡</span>
            </button>
            <div className="mt-auto text-center pb-1">
              <span className="text-[11px] font-bold text-cyan-300">{msg}</span>
            </div>
          </div>
        )}

        {/* 3. WEB SHOOTER */}
        {game.id === 'web-shooter' && (
          <>
            <button
              type="button"
              onClick={() => {
                setScore((s) => s + 10);
                setTargetPos({
                  top: `${20 + Math.floor(Math.random() * 62)}%`,
                  left: `${15 + Math.floor(Math.random() * 70)}%`
                });
                setMsg('Direct hit! +10');
              }}
              style={{ top: targetPos.top, left: targetPos.left }}
              className="absolute w-14 h-14 -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-gradient-to-br from-red-600 to-rose-700 border-2 border-white/40 shadow-lg flex items-center justify-center active:scale-90 transition-transform"
            >
              <img src={logoSrc} alt="" className="w-8 h-8 rounded-lg" />
            </button>
            <p className="absolute bottom-3 text-[11px] font-bold text-zinc-400">{msg}</p>
          </>
        )}

        {/* 4. REFLEX FLASH */}
        {game.id === 'reflex-flash' && (
          <button
            type="button"
            onClick={() => {
              if (reflexState === 'idle') {
                setReflexState('wait');
                setMsg('Wait for GREEN...');
                setTimeout(() => {
                  setReflexState('go');
                  reflexStartRef.current = performance.now();
                  setMsg('TAP NOW!');
                }, 1200 + Math.random() * 2000);
              } else if (reflexState === 'go') {
                const ms = Math.round(performance.now() - reflexStartRef.current);
                setScore((s) => s + Math.max(10, 500 - ms));
                setMsg(`Reaction: ${ms}ms! Tap to retry.`);
                setReflexState('idle');
              } else {
                setMsg('Too early! Tap to try again.');
                setReflexState('idle');
              }
            }}
            className={`w-full h-full mt-7 rounded-2xl flex items-center justify-center font-black text-lg transition ${
              reflexState === 'go' ? 'bg-emerald-500 text-black' : reflexState === 'wait' ? 'bg-red-700 text-white' : 'bg-zinc-900 text-white border border-white/15'
            }`}
          >
            {reflexState === 'idle' ? 'Tap to Start' : reflexState === 'wait' ? 'Hold...' : 'TAP NOW!'}
          </button>
        )}

        {/* 5. MEMORY MATCH */}
        {game.id === 'memory-match' && (
          <div className="grid grid-cols-4 gap-2 w-full pt-7">
            {cards.map((c, i) => (
              <button
                key={c.id}
                type="button"
                onClick={() => flipCard(i)}
                className={`h-14 rounded-xl text-xl font-black border transition ${
                  c.flipped || c.matched ? 'bg-red-600/30 border-red-400' : 'bg-zinc-900 border-white/15'
                }`}
              >
                {c.flipped || c.matched ? c.sym : '❓'}
              </button>
            ))}
          </div>
        )}

        {/* 6. ARC REACTOR CHARGE */}
        {game.id === 'reactor-charge' && (
          <div className="text-center space-y-3 pt-6 w-full max-w-[240px]">
            <p className="text-xs font-bold text-cyan-300">Time: {timeLeft}s • Charge: {charge}%</p>
            <div className="w-full h-4 bg-zinc-900 rounded-full overflow-hidden border border-cyan-500/40">
              <div className="h-full bg-cyan-400 transition-all" style={{ width: `${Math.min(100, charge)}%` }} />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!charging && timeLeft > 0) setCharging(true);
                if (timeLeft > 0) {
                  setCharge((c) => {
                    const next = Math.min(100, c + 4);
                    if (next === 100 && c < 100) setScore((s) => s + 100);
                    return next;
                  });
                } else {
                  resetGame();
                }
              }}
              className="w-full py-3 rounded-2xl bg-cyan-600 text-white font-black text-sm active:scale-95"
            >
              {timeLeft === 0 ? 'Restart Charge' : 'TAP TO CHARGE ⚡'}
            </button>
          </div>
        )}

        {/* 7. VELOCITY BEAT TAP */}
        {game.id === 'beat-tapper' && (
          <div className="w-full space-y-4 pt-6 px-2">
            <div className="relative h-8 bg-zinc-900 rounded-full overflow-hidden border border-white/15">
              <div className="absolute top-0 bottom-0 left-[42%] right-[42%] bg-emerald-500/40 border-x border-emerald-400" />
              <div style={{ left: `${barPos}%` }} className="absolute top-0 bottom-0 w-2 -translate-x-1/2 bg-white shadow-lg" />
            </div>
            <button
              type="button"
              onClick={() => {
                if (barPos >= 40 && barPos <= 60) {
                  setScore((s) => s + 20);
                  setMsg('PERFECT BEAT! +20');
                } else {
                  setMsg('Missed the beat!');
                }
              }}
              className="w-full py-3 bg-red-600 rounded-2xl text-white font-black text-xs"
            >
              TAP ON THE GREEN BEAT
            </button>
            <p className="text-center text-[11px] font-bold text-zinc-400">{msg}</p>
          </div>
        )}

        {/* 8. SHIELD BOUNCE */}
        {game.id === 'shield-bounce' && (
          <div className="w-full h-full flex flex-col justify-between pt-8">
            <div className="relative flex-1 bg-zinc-900 rounded-2xl border border-white/10 overflow-hidden">
              <div style={{ left: `${ball.x}%`, top: `${ball.y}%` }} className="absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 border border-white" />
              <div style={{ left: `${paddleX}%`, bottom: '10px' }} className="absolute w-20 h-3 -translate-x-1/2 rounded-full bg-cyan-400" />
            </div>
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={() => setPaddleX((p) => Math.max(12, p - 14))} className="flex-1 py-2 bg-zinc-800 rounded-xl text-white font-black flex justify-center"><ChevronLeft className="w-5 h-5" /></button>
              {gameOver && <button type="button" onClick={resetGame} className="px-4 py-2 bg-red-600 rounded-xl text-xs font-black text-white">Restart</button>}
              <button type="button" onClick={() => setPaddleX((p) => Math.min(88, p + 14))} className="flex-1 py-2 bg-zinc-800 rounded-xl text-white font-black flex justify-center"><ChevronRight className="w-5 h-5" /></button>
            </div>
          </div>
        )}

        {/* 9. FRAME RATE MATH */}
        {game.id === 'speed-math' && (
          <div className="w-full max-w-[230px] space-y-2.5 text-center pt-5">
            <p className="text-lg font-black text-white">{mathQ.a} × {mathQ.b} = ?</p>
            <input
              type="number"
              value={mathInput}
              onChange={(e) => setMathInput(e.target.value)}
              placeholder="Answer"
              className="w-full bg-black border border-white/20 rounded-xl px-3 py-2 text-center text-white text-sm"
            />
            <button
              type="button"
              onClick={() => {
                if (Number(mathInput) === mathQ.ans) {
                  setScore((s) => s + 20);
                  setMsg('Correct! +20');
                } else {
                  setMsg(`Wrong! Ans was ${mathQ.ans}`);
                }
                const a = [24, 30, 60, 120][Math.floor(Math.random() * 4)];
                const b = Math.floor(2 + Math.random() * 6);
                setMathQ({ a, b, ans: a * b });
                setMathInput('');
              }}
              className="w-full bg-red-600 text-white text-xs font-black py-2 rounded-xl"
            >
              Submit
            </button>
            <p className="text-[11px] font-bold text-zinc-400">{msg}</p>
          </div>
        )}

        {/* 10. VAULT CODE CRACK */}
        {game.id === 'number-vault' && (
          <div className="w-full max-w-[220px] space-y-2.5 text-center pt-5">
            <p className="text-xs text-zinc-300 font-bold">{msg}</p>
            <input
              type="number"
              value={guess}
              onChange={(e) => setGuess(e.target.value)}
              placeholder="Enter 10-99"
              className="w-full bg-black border border-white/20 rounded-xl px-3 py-2 text-center text-white text-sm"
            />
            <button
              type="button"
              onClick={() => {
                const n = Number(guess);
                if (n === vaultPin) { setScore((s) => s + 100); setMsg('Vault Unlocked! +100'); }
                else if (n < vaultPin) setMsg('Too low! Try higher.');
                else setMsg('Too high! Try lower.');
              }}
              className="w-full bg-red-600 text-white text-xs font-black py-2 rounded-xl"
            >
              Crack Code
            </button>
          </div>
        )}
      </div>

      <p className="text-center text-[10px] text-zinc-500 font-bold">
        SceneFlix presented by @adyaan_aep • {game.desc}
      </p>
    </div>
  );
}

export function GameModeModal({ open, onClose, logoSrc }) {
  const [selected, setSelected] = useState(null);
  const [gameTab, setGameTab] = useState('original');
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4">
      <div className="w-full max-w-md max-h-[88vh] overflow-y-auto sf-glass-card rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={logoSrc} alt="" className="w-8 h-8 rounded-xl border border-white/20" />
            <div>
              <h2 className="text-sm font-black text-white">SceneFlix Game Mode</h2>
              <p className="text-[10px] text-red-400 font-bold">Hero Games • @adyaan_aep</p>
            </div>
          </div>
          <button type="button" onClick={() => { setSelected(null); onClose(); }} className="p-2 rounded-xl bg-white/10 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {!selected && (
          <div className="grid grid-cols-3 gap-2">
            {[['original', 'Original Heroes'], ['marvel', 'Marvel Games'], ['multi', 'Multiplayer']].map(([k, label]) => (
              <button key={k} type="button" onClick={() => setGameTab(k)} className={`py-2 rounded-xl text-xs font-black border ${gameTab === k ? 'bg-red-600 text-white border-red-400' : 'bg-zinc-900 text-zinc-300 border-white/10'}`}>{label}</button>
            ))}
          </div>
        )}
        {!selected && gameTab === 'original' && (
          <div className="grid grid-cols-2 gap-2">
            {HEROES.map((h) => (
              <button key={h.id} type="button" onClick={() => setSelected({ id: h.id, hero: h })} style={{ background: `linear-gradient(135deg, ${h.c}, #09090b)` }} className="text-left p-3 rounded-2xl border border-white/20">
                <p className="text-sm font-black text-white">{h.name}</p>
                <p className="text-[10px] text-white/70">Play ▶</p>
              </button>
            ))}
          </div>
        )}
        {selected ? (
          selected.hero ? <HeroArena hero={selected.hero} onBack={() => setSelected(null)} /> : ['web-runner', 'web-shooter'].includes(MARVEL_GAME_MAP[selected.id] || selected.id) ? <HeroSwing onBack={() => setSelected(null)} /> : <MiniGameRunner game={{ ...selected, id: MARVEL_GAME_MAP[selected.id] || selected.id }} logoSrc={logoSrc} onBack={() => setSelected(null)} />
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {!selected && gameTab === 'multi' && <div className="col-span-full"><MultiGames /></div>}
            {(gameTab === 'marvel' ? MARVEL_GAMES_LIST : []).map((g, idx) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelected(g)}
                className="text-left p-3 rounded-2xl bg-zinc-950/90 border border-white/10 hover:border-red-500/60 transition space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-red-600/20 text-red-300 border border-red-500/30">
                    {g.tag}
                  </span>
                  <span className="text-[10px] font-black text-zinc-500">#{idx + 1}</span>
                </div>
                <p className="text-xs font-black text-white leading-tight">{g.name}</p>
                <p className="text-[9px] text-zinc-400">Play Now ▶</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- SOCIAL APPS (Instagram-style SceneGram, SnapFlix, TeleFlix, SceneTube) ----------
function SocialLogoSvg({ id }) {
  if (id === 'scenegram') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
      </svg>
    );
  }
  if (id === 'snapflix') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
        <path d="M12 2.5c-3.4 0-5.8 2.4-5.8 5.9v3.1c-.4.2-1.1.3-1.4.8-.3.5 0 1.1.6 1.3.7.3 1.4.4 1.6.7-.3.9-1.2 1.8-2.4 2.2-.5.2-.7.7-.5 1.1.2.4.7.6 1.4.7.7.1 1.4.4 1.8.9.4.5.9.8 1.6.8.6 0 1.2-.2 1.8-.4.4-.1.9-.2 1.3-.2s.9.1 1.3.2c.6.2 1.2.4 1.8.4.7 0 1.2-.3 1.6-.8.4-.5 1.1-.8 1.8-.9.7-.1 1.2-.3 1.4-.7.2-.4 0-.9-.5-1.1-1.2-.4-2.1-1.3-2.4-2.2.2-.3.9-.4 1.6-.7.6-.2.9-.8.6-1.3-.3-.5-1-.6-1.4-.8V8.4c0-3.5-2.4-5.9-5.8-5.9z" />
      </svg>
    );
  }
  if (id === 'teleflix') {
    return (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
        <path d="M21.8 4.2c-.3-.3-.8-.3-1.2-.1L2.9 11.4c-.5.2-.5.9 0 1.1l4.8 1.6 1.8 5.6c.2.5.8.6 1.1.2l2.6-2.5 4.8 3.5c.4.3 1 .1 1.2-.4l2.9-15.4c.1-.4 0-.7-.3-.9zM8.5 13.4l8.8-5.5-7 6.8-.3 2.9-1.5-4.2z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
      <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.1V8.9l5.2 3.1L10 15.1z" />
    </svg>
  );
}

export function SocialAppsModal({ open, onClose }) {
  const [app, setApp] = useState('scenegram');
  const [savedOnly, setSavedOnly] = useState(false);
  const [feedQuery, setFeedQuery] = useState('');
  const [trending, setTrending] = useState(false);
  const [igView, setIgView] = useState('feed'); // feed | explore | profile
  const [posts, setPosts] = useState(() => readJSON('sf_social_posts', [
    { id: 1, user: 'adyaan_aep', text: 'New 4K IMAX Spider-Man scenepack live on SceneFlix! Drop a heart if you want more.', app: 'scenegram', likes: 124, liked: false, saved: false, comments: ['Fire pack bro!'] },
    { id: 2, user: 'sceneflix_apk', text: 'Official v25 update is live with all fixes, 10 Marvel Games, Icon Colors & upgraded Social Apps!', app: 'teleflix', likes: 210, liked: false, saved: false, comments: [] },
    { id: 3, user: 'spider_editor', text: '60fps Twixtor Velocity Edit Breakdown (After Effects Tutorial)', app: 'scenetube', likes: 88, liked: false, saved: false, comments: ['Best tutorial!'] },
    { id: 4, user: 'adyaan_aep', text: '12-day editing streak! Send your snap.', app: 'snapflix', likes: 45, liked: false, saved: false, comments: [] }
  ]));
  const [draft, setDraft] = useState('');
  const [mediaData, setMediaData] = useState('');
  const [handle, setHandle] = useState(() => localStorage.getItem('sf_social_handle') || 'editor');
  const [userPfp, setUserPfp] = useState(() => localStorage.getItem('sf_social_pfp') || '');
  const [commentDrafts, setCommentDrafts] = useState({});
  const [isOwner, setIsOwner] = useState(() => localStorage.getItem('sf_owner_persistent') === 'true');

  useEffect(() => {
    const syncOwner = () => setIsOwner(localStorage.getItem('sf_owner_persistent') === 'true');
    window.addEventListener('sf-owner-changed', syncOwner);
    return () => window.removeEventListener('sf-owner-changed', syncOwner);
  }, []);

  if (!open) return null;

  const tabs = [
    { id: 'scenegram', label: 'SceneGram', color: 'from-fuchsia-600 via-pink-500 to-amber-400 text-white' },
    { id: 'snapflix', label: 'SnapFlix', color: 'from-yellow-400 to-amber-300 text-black' },
    { id: 'teleflix', label: 'TeleFlix', color: 'from-sky-500 to-blue-600 text-white' },
    { id: 'scenetube', label: 'SceneTube', color: 'from-red-600 to-rose-700 text-white' }
  ];

  const handleMedia = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setMediaData(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handlePfpUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result);
      setUserPfp(data);
      try { localStorage.setItem('sf_social_pfp', data); } catch {}
    };
    reader.readAsDataURL(file);
  };

  const submitPost = () => {
    if (!draft.trim() && !mediaData) return;
    const next = [{
      id: Date.now(),
      user: handle.replace(/^@/, '') || 'editor',
      pfp: userPfp,
      text: draft.trim(),
      media: mediaData,
      app,
      likes: 1,
      liked: true,
      saved: false,
      comments: []
    }, ...posts];
    setPosts(next);
    writeJSON('sf_social_posts', next);
    setDraft('');
    setMediaData('');
  };

  const deletePost = (id) => {
    const next = posts.filter((p) => p.id !== id);
    setPosts(next);
    writeJSON('sf_social_posts', next);
  };

  const toggleLike = (id) => {
    const next = posts.map((p) => (p.id === id ? { ...p, liked: !p.liked, likes: p.liked ? p.likes - 1 : p.likes + 1 } : p));
    setPosts(next);
    writeJSON('sf_social_posts', next);
  };

  const toggleSave = (id) => {
    const next = posts.map((p) => (p.id === id ? { ...p, saved: !p.saved } : p));
    setPosts(next);
    writeJSON('sf_social_posts', next);
  };

  const addComment = (id) => {
    const txt = (commentDrafts[id] || '').trim();
    if (!txt) return;
    const next = posts.map((p) => (p.id === id ? { ...p, comments: [...(p.comments || []), `${handle}: ${txt}`] } : p));
    setPosts(next);
    writeJSON('sf_social_posts', next);
    setCommentDrafts((d) => ({ ...d, [id]: '' }));
  };

  const activePosts = posts.filter((p) => p.app === app && (!savedOnly || p.saved) && `${p.user} ${p.text}`.toLowerCase().includes(feedQuery.toLowerCase())).sort((a, b) => (trending ? b.likes - a.likes : 0));

  return (
    <div className="fixed inset-0 z-[90] bg-black/94 backdrop-blur-xl flex items-center justify-center p-3">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto sf-glass-card rounded-3xl p-4 space-y-3">
        {/* Header with Professional SVG Logo */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`w-8 h-8 rounded-xl bg-gradient-to-br ${tabs.find((x) => x.id === app)?.color} flex items-center justify-center shadow`}>
              <SocialLogoSvg id={app} />
            </span>
            <div>
              <h2 className="text-base font-black text-white leading-none tracking-tight">
                {tabs.find((x) => x.id === app)?.label}
              </h2>
              <p className="text-[10px] text-zinc-400 font-bold">
                {app === 'scenegram' ? 'Instagram-style Edit Feed' : app === 'snapflix' ? 'Streaks & Quick Snaps' : app === 'teleflix' ? 'Channel Broadcasts' : 'Creator Video Hub'}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-white/10 text-white"><X className="w-4 h-4" /></button>
        </div>

        {/* 4 Social App Switcher */}
        <div className="grid grid-cols-4 gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setApp(t.id)}
              className={`py-2 px-1 rounded-xl flex flex-col items-center gap-1 text-[10px] font-black border transition ${
                app === t.id ? `bg-gradient-to-br ${t.color} border-white/40` : 'bg-zinc-950 text-zinc-400 border-white/10'
              }`}
            >
              <SocialLogoSvg id={t.id} />
              {t.label}
            </button>
          ))}
        </div>

        {/* SceneGram Sub-Navigation (Instagram-style) */}
        {app === 'scenegram' && (
          <div className="grid grid-cols-3 gap-1.5 bg-zinc-950 p-1 rounded-xl border border-white/10">
            {[['feed', 'Feed'], ['explore', 'Explore'], ['profile', 'Profile']].map(([k, lbl]) => (
              <button key={k} type="button" onClick={() => setIgView(k)} className={`py-1.5 rounded-lg text-[10px] font-black ${igView === k ? 'bg-pink-600 text-white' : 'text-zinc-400'}`}>
                {lbl}
              </button>
            ))}
          </div>
        )}

        {/* Stories Row (SceneGram & SnapFlix) */}
        {(app === 'scenegram' || app === 'snapflix') && igView !== 'profile' && (
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {['You', 'adyaan_aep', 'spider_fx', 'imax_4k', 'twixtor'].map((u, idx) => (
              <div key={u} className="flex flex-col items-center shrink-0">
                <div className={`p-[2px] rounded-full ${idx === 0 ? 'bg-zinc-600' : app === 'snapflix' ? 'bg-yellow-400' : 'bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600'}`}>
                  {idx === 0 && userPfp ? (
                    <img src={userPfp} alt="" className="w-11 h-11 rounded-full object-cover border-2 border-black" />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-black flex items-center justify-center text-[10px] font-black text-white border-2 border-black">
                      {u.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>
                <span className="text-[9px] text-zinc-300 mt-1">{u}</span>
              </div>
            ))}
          </div>
        )}

        {/* User PFP & Composer */}
        <div className="bg-zinc-950 border border-white/10 rounded-2xl p-2.5 space-y-2">
          <div className="flex items-center gap-2">
            <label className="cursor-pointer shrink-0" title="Upload your PFP">
              {userPfp ? (
                <img src={userPfp} alt="" className="w-8 h-8 rounded-full object-cover border border-white/30" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-zinc-800 border border-white/20 flex items-center justify-center text-[9px] font-black text-zinc-300">PFP</div>
              )}
              <input type="file" accept="image/*" className="hidden" onChange={handlePfpUpload} />
            </label>
            <input
              value={handle}
              onChange={(e) => { setHandle(e.target.value); localStorage.setItem('sf_social_handle', e.target.value); }}
              placeholder="username"
              className="w-24 bg-black border border-white/15 rounded-xl px-2 py-1.5 text-xs text-white"
            />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`Post to ${tabs.find((x) => x.id === app)?.label}...`}
              className="flex-1 bg-black border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <label className="text-[10px] font-bold text-zinc-300 bg-white/10 px-2.5 py-1.5 rounded-xl cursor-pointer">
              {mediaData ? 'Photo attached ✓' : '+ Add Photo'}
              <input type="file" accept="image/*" className="hidden" onChange={handleMedia} />
            </label>
            <button type="button" onClick={submitPost} className="bg-red-600 text-white text-xs font-black px-4 py-1.5 rounded-xl">
              Post
            </button>
          </div>
        </div>

        <div className="flex gap-2">
          <input value={feedQuery} onChange={(e) => setFeedQuery(e.target.value)} placeholder="Search posts or creators" className="flex-1 bg-black border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white" />
          <button type="button" onClick={() => setSavedOnly(!savedOnly)} className={`px-3 rounded-xl text-xs font-bold ${savedOnly ? 'bg-pink-600 text-white' : 'bg-white/10 text-zinc-300'}`}>Saved</button>
        </div>

        <div className="flex gap-2">
          <button type="button" onClick={() => setTrending(!trending)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${trending ? 'bg-pink-600 text-white' : 'bg-white/10 text-zinc-300'}`}>🔥 Trending</button>
          <button type="button" onClick={() => { const t = activePosts[0] ? `${activePosts[0].user}: ${activePosts[0].text}` : 'SceneFlix'; if (navigator.share) navigator.share({ text: t }).catch(() => {}); else navigator.clipboard?.writeText(t); }} className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white/10 text-zinc-300">Share top post</button>
        </div>

        {/* Profile View */}
        {app === 'scenegram' && igView === 'profile' ? (
          <div className="bg-zinc-950 border border-white/10 rounded-2xl p-4 space-y-3 text-center">
            {userPfp ? (
              <img src={userPfp} alt="" className="w-16 h-16 rounded-full object-cover mx-auto border-2 border-pink-500" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 mx-auto flex items-center justify-center text-lg font-black text-white">
                {handle.slice(0, 2).toUpperCase()}
              </div>
            )}
            <p className="text-sm font-black text-white">@{handle.replace(/^@/, '')}</p>
            <p className="text-[11px] text-zinc-400">Posts: {posts.filter((p) => p.user === handle.replace(/^@/, '')).length} • SceneFlix Creator</p>
          </div>
        ) : app === 'scenegram' && igView === 'explore' ? (
          <div className="grid grid-cols-3 gap-1.5">
            {posts.map((p) => (
              <div key={p.id} className="aspect-square rounded-xl overflow-hidden bg-zinc-900 border border-white/10 flex items-center justify-center p-1 text-center">
                {p.media ? <img src={p.media} alt="" className="w-full h-full object-cover rounded-lg" /> : <span className="text-[9px] text-zinc-300 line-clamp-3">{p.text}</span>}
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {activePosts.length === 0 ? (
              <p className="text-center text-xs text-zinc-500 py-8">No posts yet. Be the first!</p>
            ) : (
              activePosts.map((p) => (
                <div
                  key={p.id}
                  onDoubleClick={() => !p.liked && toggleLike(p.id)}
                  className={`rounded-2xl border overflow-hidden ${
                    app === 'teleflix'
                      ? 'bg-sky-950/35 border-sky-500/30'
                      : app === 'snapflix'
                      ? 'bg-yellow-500/10 border-yellow-400/30'
                      : 'bg-zinc-950 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between px-3 py-2">
                    <div className="flex items-center gap-2">
                      {p.pfp ? (
                        <img src={p.pfp} alt="" className="w-7 h-7 rounded-full object-cover border border-white/20" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-red-500 to-purple-600 flex items-center justify-center text-[10px] font-black text-white">
                          {p.user.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <span className="text-xs font-black text-white">@{p.user}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] uppercase font-bold text-zinc-400">{app}</span>
                      {isOwner && (
                        <button type="button" onClick={() => deletePost(p.id)} className="text-rose-400 hover:text-rose-300" title="Owner Delete Post">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {p.media && (
                    <img src={p.media} alt="" className="w-full max-h-56 object-cover bg-black" />
                  )}

                  {app === 'scenetube' && !p.media && (
                    <div className="w-full h-36 bg-gradient-to-br from-zinc-900 to-red-950/60 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-red-600 flex items-center justify-center shadow-lg">
                        <Play className="w-6 h-6 text-white ml-0.5" />
                      </div>
                    </div>
                  )}

                  <div className="p-3 space-y-2">
                    <p className="text-xs text-zinc-200">{p.text}</p>
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-4">
                        <button type="button" onClick={() => toggleLike(p.id)} className={`flex items-center gap-1 text-xs font-bold ${p.liked ? 'text-red-500' : 'text-zinc-400'}`}>
                          <Heart className={`w-4 h-4 ${p.liked ? 'fill-red-500' : ''}`} /> {p.likes}
                        </button>
                        <span className="flex items-center gap-1 text-xs font-bold text-zinc-400">
                          <MessageCircle className="w-4 h-4" /> {(p.comments || []).length}
                        </span>
                      </div>
                      <button type="button" onClick={() => toggleSave(p.id)} className={p.saved ? 'text-amber-400' : 'text-zinc-400'}>
                        <Bookmark className={`w-4 h-4 ${p.saved ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>

                    {(p.comments || []).length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-white/10">
                        {p.comments.map((c, idx) => (
                          <p key={idx} className="text-[10px] text-zinc-300">{c}</p>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-1.5 pt-1">
                      <input
                        value={commentDrafts[p.id] || ''}
                        onChange={(e) => setCommentDrafts((d) => ({ ...d, [p.id]: e.target.value }))}
                        placeholder="Add a comment..."
                        className="flex-1 bg-black border border-white/10 rounded-lg px-2 py-1 text-[10px] text-white"
                      />
                      <button type="button" onClick={() => addComment(p.id)} className="text-[10px] font-black text-sky-400 px-2">
                        Send
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- JARVIS AI ----------
export function JarvisAssistant() {
  const [q, setQ] = useState('');
  const [reply, setReply] = useState('Hello! I am JARVIS. Ask me anything about SceneFlix features, folders, tiers, Game Mode, or Social Apps.');

  const ask = (promptText) => {
    const text = (promptText || q).toLowerCase();
    if (text.includes('admin')) {
      setReply('To request Admin access, long-press the Settings icon and submit your Telegram ID. Admin Broadcast is strictly reserved for the Owner.');
    } else if (text.includes('tier') || text.includes('gold') || text.includes('platinum') || text.includes('diamond')) {
      setReply('Membership tiers upgrade automatically based on downloads: Gold (10+), Platinum (40+), and Diamond (100+).');
    } else if (text.includes('game') || text.includes('race') || text.includes('run')) {
      setReply('Open Game Mode to play 10 working games including Turbo Highway Race, Spider Web Runner, Memory Match, Shield Bounce, and Reflex Flash.');
    } else if (text.includes('social')) {
      setReply('Open Social Apps to use SceneGram (Instagram-style), SnapFlix, TeleFlix, and SceneTube with live photo posting, likes, and comments.');
    } else if (text.includes('font')) {
      setReply('In Studio Overview, pick any of the 15 Google Fonts — they apply globally across the entire app immediately.');
    } else {
      setReply('SceneFlix includes working games, Instagram-style SceneGram, 15 live fonts, 10 user customizing controls, and Owner God Mode (15 management controls + wallpaper/photo editor).');
    }
    setQ('');
  };

  return (
    <div className="bg-zinc-950 border border-cyan-500/30 rounded-2xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Bot className="w-4 h-4 text-cyan-400" />
        <h3 className="text-xs font-black text-white">JARVIS AI Guide</h3>
      </div>
      <button type="button" onClick={() => window.dispatchEvent(new Event('sf-open-jarvis'))} className="w-full flex items-center justify-center gap-2 rounded-xl bg-cyan-500 text-black font-black text-xs py-2.5"><Bot className="w-4 h-4" /> Launch Full Voice JARVIS</button>
      <div className="bg-black/70 border border-white/10 rounded-xl p-3 text-xs text-cyan-100 leading-relaxed">
        {reply}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {['Admin Mode', 'Tiers', 'Game Mode', 'Social Apps', 'Fonts'].map((chip) => (
          <button key={chip} type="button" onClick={() => ask(chip)} className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-cyan-950/60 text-cyan-300 border border-cyan-500/30">
            {chip}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && ask()}
          placeholder="Ask JARVIS..."
          className="flex-1 bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
        />
        <button type="button" onClick={() => ask()} className="bg-cyan-600 text-white text-xs font-black px-3 rounded-xl">
          Ask
        </button>
      </div>
    </div>
  );
}

// ---------- MASTER v20 DOCK & MODAL SUITE ----------
export function SceneFlixV19Suite() {
  const [hubOpen, setHubOpen] = useState(false);
  const [gameOpen, setGameOpen] = useState(false);
  const [socialOpen, setSocialOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('home'); // home | advanced | owner (Owner only) | admin | inbox
  const [isOwner, setIsOwner] = useState(() => localStorage.getItem('sf_owner_persistent') === 'true');
  const [logoSrc, setLogoSrc] = useState(() => localStorage.getItem('sf_custom_logo') || '/icon-192.png');
  const [ownerPhoto, setOwnerPhoto] = useState(() => localStorage.getItem('sf_owner_photo') || '/icon-192.png');
  const [uiWallpaper, setUiWallpaper] = useState(() => localStorage.getItem('sf_ui_wallpaper') || '');
  const [megaTitle, setMegaTitle] = useState(() => localStorage.getItem('sf_mega_title') || 'Next 4K IMAX Mega Pack');
  const [megaSub, setMegaSub] = useState(() => localStorage.getItem('sf_mega_sub') || 'Dropping soon • @adyaan_aep');
  const [fontId, setFontId] = useState(() => localStorage.getItem('sf_app_font') || 'default');
  const [animId, setAnimId] = useState(() => localStorage.getItem('sf_logo_anim') || 'web-drop');
  const [userName, setUserName] = useState(() => localStorage.getItem('sf_user_name') || 'Editor');
  const [downloads, setDownloads] = useState(() => Number(localStorage.getItem('sf_user_downloads') || 0));

  // Admin & Approval state
  const [admins, setAdmins] = useState(() => readJSON('sf_admins_list', []));
  const [adminReqId, setAdminReqId] = useState('');
  const [adminRequests, setAdminRequests] = useState(() => readJSON('sf_admin_requests', []));
  const [broadcasts, setBroadcasts] = useState(() => readJSON('sf_broadcasts', []));
  const [bcText, setBcText] = useState('');
  const [bcFileName, setBcFileName] = useState('');
  const [clipSubmissions, setClipSubmissions] = useState(() => readJSON('sf_clip_submissions', []));
  const [clipTitle, setClipTitle] = useState('');
  const [clipFolder, setClipFolder] = useState(DEFAULT_SUBFOLDERS[0]);

  // 15 Owner God Mode & 10 User Customizing toggles
  const [ownerFlags, setOwnerFlags] = useState(() => readJSON('sf_owner_15', {}));
  const [userFlags, setUserFlags] = useState(() => readJSON('sf_user_10', { glass_ui: true, auto_save: true }));

  const [adminProUnlocked, setAdminProUnlocked] = useState(false);
  const [adminPwInput, setAdminPwInput] = useState('');
  const [adminPwErr, setAdminPwErr] = useState('');
  const [iconColor, setIconColor] = useState(() => localStorage.getItem('sf_icon_color') || '#ef4444');

  const pressTimer = useRef(null);

  // Global font apply
  useEffect(() => {
    const f = APP_FONTS.find((x) => x.id === fontId) || APP_FONTS[0];
    document.documentElement.style.setProperty('--sf-font-family', f.family);
    document.body.style.fontFamily = f.family;
    localStorage.setItem('sf_app_font', fontId);
  }, [fontId]);

  useEffect(() => {
    localStorage.setItem('sf_logo_anim', animId);
  }, [animId]);

  // Apply working user customization flags to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('sf-classic-ui', userFlags.glass_ui === false);
    root.classList.toggle('sf-amoled', !!userFlags.amoled_black);
    root.classList.toggle('sf-compact', !!userFlags.compact_cards);
    root.classList.toggle('sf-high-contrast', !!userFlags.high_contrast);
    root.classList.toggle('sf-reduced-motion', !!userFlags.reduced_motion);
    root.classList.toggle('sf-neon-glow', !!userFlags.neon_glow);
    root.classList.toggle('sf-large-text', !!userFlags.large_text);
  }, [userFlags]);

  // Apply Owner UI Wallpaper globally
  useEffect(() => {
    if (uiWallpaper) {
      document.body.style.backgroundImage = `linear-gradient(rgba(0,0,0,0.68), rgba(0,0,0,0.78)), url(${uiWallpaper})`;
      document.body.style.backgroundSize = 'cover';
      document.body.style.backgroundPosition = 'center';
      document.body.style.backgroundAttachment = 'fixed';
    } else {
      document.body.style.backgroundImage = '';
    }
  }, [uiWallpaper]);

  const tier = getMemberTier(downloads);

  const [showOwnerPassModal, setShowOwnerPassModal] = useState(false);
  const [ownerPassInput, setOwnerPassInput] = useState('');
  const [ownerPassErr, setOwnerPassErr] = useState('');
  const [pendingTabAfterAuth, setPendingTabAfterAuth] = useState(null);

  const requestOwnerAccess = (targetTab = null) => {
    if (isOwner) {
      if (targetTab) setActiveTab(targetTab);
      return true;
    }
    setPendingTabAfterAuth(targetTab);
    setOwnerPassInput('');
    setOwnerPassErr('');
    setShowOwnerPassModal(true);
    return false;
  };

  const confirmOwnerPassword = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (await checkOwnerPassword(ownerPassInput.trim())) {
      setIsOwner(true);
      localStorage.setItem('sf_owner_persistent', 'true');
      setShowOwnerPassModal(false);
      setOwnerPassInput('');
      setOwnerPassErr('');
      if (pendingTabAfterAuth) {
        setActiveTab(pendingTabAfterAuth);
        setPendingTabAfterAuth(null);
      }
      window.dispatchEvent(new Event('sf-owner-changed'));
    } else {
      setOwnerPassErr('Incorrect password! Access denied.');
    }
  };

  const toggleOwnerMode = () => {
    if (isOwner) {
      setIsOwner(false);
      localStorage.setItem('sf_owner_persistent', 'false');
      if (activeTab === 'owner') setActiveTab('home');
      window.dispatchEvent(new Event('sf-owner-changed'));
    } else {
      requestOwnerAccess('owner');
    }
  };

  const handleImageUpload = (e, setter, key) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const data = String(reader.result);
      setter(data);
      try { localStorage.setItem(key, data); if (key === 'sf_ui_wallpaper') { window.dispatchEvent(new Event('sf-wallpaper-updated')); } } catch {}
    };
    reader.readAsDataURL(file);
  };

  const submitAdminRequest = () => {
    if (!adminReqId.trim()) return;
    const next = [{ id: Date.now(), tg: adminReqId.trim(), status: 'pending' }, ...adminRequests];
    setAdminRequests(next);
    writeJSON('sf_admin_requests', next);
    setAdminReqId('');
  };

  const approveAdmin = (req) => {
    const nextAdmins = [...admins.filter((a) => a.tg !== req.tg), { tg: req.tg, role: 'Admin (Upload only)' }];
    const nextReqs = adminRequests.filter((r) => r.id !== req.id);
    setAdmins(nextAdmins);
    setAdminRequests(nextReqs);
    writeJSON('sf_admins_list', nextAdmins);
    writeJSON('sf_admin_requests', nextReqs);
  };

  const deleteAdmin = (tg) => {
    const next = admins.filter((a) => a.tg !== tg);
    setAdmins(next);
    writeJSON('sf_admins_list', next);
  };

  const sendBroadcast = () => {
    if (!isOwner) return;
    if (!bcText.trim() && !bcFileName) return;
    const next = [{ id: Date.now(), text: bcText.trim(), file: bcFileName, time: new Date().toLocaleTimeString() }, ...broadcasts];
    setBroadcasts(next);
    writeJSON('sf_broadcasts', next);
    setBcText('');
    setBcFileName('');
  };

  const submitUserClip = () => {
    if (!clipTitle.trim()) return;
    const next = [{ id: Date.now(), title: clipTitle.trim(), folder: clipFolder, by: userName, status: 'waiting' }, ...clipSubmissions];
    setClipSubmissions(next);
    writeJSON('sf_clip_submissions', next);
    setClipTitle('');
  };

  const approveClip = (id) => {
    const next = clipSubmissions.map((c) => (c.id === id ? { ...c, status: 'published' } : c));
    setClipSubmissions(next);
    writeJSON('sf_clip_submissions', next);
  };

  // Tabs: Manage tab ONLY visible inside Owner profile/mode
  const visibleTabs = [
    ['home', 'Overview'],
    ['advanced', 'Advanced'],
    ['owner', 'Manage'],
    ['admin', 'Admin'],
    ['inbox', 'Uploads']
  ];

  return (
    <>
      {/* Night Dimmer Overlay (User Feature #4) */}
      {userFlags.night_dimmer && (
        <div className="fixed inset-0 z-[99] bg-amber-950/30 pointer-events-none" />
      )}

      {/* Maintenance Mode Banner (Owner God Mode Feature) */}
      {ownerFlags.maintenance_banner && (
        <div className="fixed top-0 left-0 right-0 z-[98] bg-amber-500 text-black text-center text-[10px] font-black py-1">
          Maintenance Mode Active • SceneFlix Studio
        </div>
      )}

      {/* Floating Dock Controls */}
      <div className="sf-dock fixed bottom-20 right-3 z-50 flex flex-col items-end gap-2">
        {!ownerFlags.game_switch && (
          <button
            type="button"
            onClick={() => setGameOpen(true)}
            title="Spider-Man LEGO Game Mode (10 Working Games)"
            className="flex items-center gap-1.5 px-2.5 h-11 rounded-2xl bg-gradient-to-br from-red-600 to-blue-700 border-2 border-white/30 shadow-xl text-white active:scale-90 transition"
          >
            <Gamepad2 className="w-5 h-5" />
            {userFlags.dock_labels && <span className="text-[10px] font-black">Games</span>}
          </button>
        )}

        {!ownerFlags.social_switch && (
          <button
            type="button"
            onClick={() => setSocialOpen(true)}
            title="Social Apps (SceneGram, SnapFlix, TeleFlix, SceneTube)"
            className="flex items-center gap-1.5 px-2.5 h-11 rounded-2xl sf-glass-card text-white active:scale-90 transition"
          >
            <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-violet-600 flex items-center justify-center shadow-[0_0_14px_rgba(236,72,153,0.8)]">
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="white"><path d="M12 3C6.5 3 3 6.600 3 11c0 2.200 1 4.200 2.600 5.600L5 21l4.400-2.300c.800.200 1.700.300 2.600.300 5.500 0 9-3.600 9-8S17.500 3 12 3z" /><path fill="#db2777" d="M12 15l-3.400-3.300a2.100 2.100 0 013-3l.4.400.4-.4a2.100 2.100 0 013 3z" /></svg>
            </span>
            {userFlags.dock_labels && <span className="text-[10px] font-black">Social</span>}
          </button>
        )}

        <button
          type="button"
          onClick={() => { setActiveTab('home'); setHubOpen(true); }}
          onMouseDown={() => {
            pressTimer.current = setTimeout(() => { setActiveTab('admin'); setHubOpen(true); }, 650);
          }}
          onMouseUp={() => clearTimeout(pressTimer.current)}
          onMouseLeave={() => clearTimeout(pressTimer.current)}
          onTouchStart={() => {
            pressTimer.current = setTimeout(() => { setActiveTab('admin'); setHubOpen(true); }, 650);
          }}
          onTouchEnd={() => clearTimeout(pressTimer.current)}
          title="SceneFlix Studio (Long-press for Admin Mode)"
          className="flex items-center gap-1.5 px-2.5 h-11 rounded-2xl sf-glass-card text-white active:scale-90 transition relative"
        >
          <Settings className="w-5 h-5 text-white" />
          {userFlags.dock_labels && <span className="text-[10px] font-black">Studio</span>}
          {(adminRequests.length > 0 || clipSubmissions.some((c) => c.status === 'waiting')) && (
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-red-500 border border-black" />
          )}
        </button>
      </div>

      {/* Main Studio Modal ("Hub" removed) */}
      {hubOpen && (
        <div className="fixed inset-0 z-[85] bg-black/88 backdrop-blur-xl flex items-center justify-center p-3">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto sf-glass-card rounded-3xl p-4 space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <AnimatedSceneFlixLogo logoSrc={isOwner ? (ownerPhoto || logoSrc) : logoSrc} animId={animId} size={44} />
                </div>
                <div>
                  <h2 className="text-sm font-black text-white">SceneFlix Studio</h2>
                  <p className="text-[11px] font-bold text-red-400">{getGreeting(userName)}</p>
                </div>
              </div>
              <button type="button" onClick={() => setHubOpen(false)} className="p-2 rounded-xl bg-white/10 text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs (Manage only shown for Owner) */}
            <div className="grid gap-1 grid-cols-5">
              {visibleTabs.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => { if (id === 'owner' && !isOwner) { requestOwnerAccess('owner'); } else { setActiveTab(id); } }}
                  className={`py-2 rounded-xl text-[10px] font-black border transition ${
                    activeTab === id ? 'bg-red-600 text-white border-red-400' : 'bg-zinc-950 text-zinc-400 border-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* OVERVIEW TAB */}
            {activeTab === 'home' && (
              <div className="space-y-3">
                <div className={`rounded-2xl p-3 border flex items-center justify-between ${tier.color}`}>
                  <div>
                    <p className="text-[10px] font-bold uppercase opacity-80">Membership Tier</p>
                    <p className="text-sm font-black">{tier.name} Member • {downloads} Downloads</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = downloads + 5;
                      setDownloads(next);
                      localStorage.setItem('sf_user_downloads', String(next));
                    }}
                    className="text-[10px] font-black bg-black/40 px-2.5 py-1.5 rounded-xl border border-white/20"
                  >
                    +5 Sync
                  </button>
                </div>

                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">Your Display Name</p>
                  <input
                    value={userName}
                    onChange={(e) => { setUserName(e.target.value); localStorage.setItem('sf_user_name', e.target.value); }}
                    className="w-full bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <a
                  href="https://t.me/sceneflix_apk"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between bg-sky-950/50 border border-sky-500/30 rounded-2xl p-3 text-sky-200 hover:bg-sky-900/50 transition"
                >
                  <div>
                    <p className="text-xs font-black text-white">App updates</p>
                    <p className="text-[10px] text-sky-300">@sceneflix_apk • Official Telegram Channel</p>
                  </div>
                  <ExternalLink className="w-4 h-4" />
                </a>

                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">15 App Fonts (Live Preview)</p>
                  <select
                    value={fontId}
                    onChange={(e) => setFontId(e.target.value)}
                    className="w-full bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {APP_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>{f.label}</option>
                    ))}
                  </select>
                </div>

                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">10 Logo Animations (Tap logo to test)</p>
                  <select
                    value={animId}
                    onChange={(e) => setAnimId(e.target.value)}
                    className="w-full bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {LOGO_ANIMATIONS.map((a) => (
                      <option key={a.id} value={a.id}>{a.label}</option>
                    ))}
                  </select>
                </div>

                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-black text-white">Persistent Owner Mode</p>
                    <p className="text-[10px] text-zinc-400">Unlocks Owner God Mode & Manage tab.</p>
                  </div>
                  <button
                    type="button"
                    onClick={toggleOwnerMode}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black ${isOwner ? 'bg-emerald-600 text-white' : 'bg-zinc-800 text-zinc-300'}`}
                  >
                    {isOwner ? 'Owner ON' : 'Enable'}
                  </button>
                </div>
              </div>
            )}

            {/* ADVANCED TAB (JARVIS + 10 Best Working User Customizing Features) */}
            {activeTab === 'advanced' && (
              <div className="space-y-3">
                <JarvisAssistant />
                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">10 User Customizing Features (Live)</p>
                  <div className="grid grid-cols-2 gap-2">
                    {USER_10_FEATURES.map((feat, i) => {
                      const on = !!userFlags[feat.id];
                      return (
                        <button
                          key={feat.id}
                          type="button"
                          onClick={() => {
                            const next = { ...userFlags, [feat.id]: !on };
                            setUserFlags(next);
                            writeJSON('sf_user_10', next);
                          }}
                          className={`text-left p-2.5 rounded-xl border transition ${
                            on ? 'bg-red-600/25 border-red-500 text-white' : 'bg-black border-white/10 text-zinc-400'
                          }`}
                        >
                          <p className="text-[10px] font-black">{i + 1}. {feat.label}</p>
                          <p className="text-[9px] opacity-75">{feat.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* OWNER-ONLY MANAGE TAB (GOD MODE: Wallpaper/Photo Editor + Admins + 15 Management Features) */}
            {activeTab === 'owner' && isOwner && (
              <div className="space-y-3">
                <div className="bg-zinc-950 border border-emerald-500/30 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-emerald-300">Owner UI Wallpaper & Photo Editor</p>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-center cursor-pointer bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold py-2.5 rounded-xl">
                      Upload UI Wallpaper
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, setUiWallpaper, 'sf_ui_wallpaper')} />
                    </label>
                    <button
                      type="button"
                      onClick={() => { setUiWallpaper(''); localStorage.removeItem('sf_ui_wallpaper'); }}
                      className="bg-zinc-800 text-zinc-300 text-[10px] font-bold py-2.5 rounded-xl"
                    >
                      Clear Wallpaper
                    </button>
                    <label className="text-center cursor-pointer bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold py-2.5 rounded-xl">
                      Edit App Logo
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, setLogoSrc, 'sf_custom_logo')} />
                    </label>
                    <label className="text-center cursor-pointer bg-white/10 hover:bg-white/20 text-white text-[10px] font-bold py-2.5 rounded-xl">
                      Edit Owner Photo
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e, setOwnerPhoto, 'sf_owner_photo')} />
                    </label>
                  </div>
                </div>

                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">App Icon Color (10 Colors • Live Sync)</p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {APP_ICON_COLORS.map((ic) => (
                      <button
                        key={ic.hex}
                        type="button"
                        onClick={() => {
                          setIconColor(ic.hex);
                          localStorage.setItem('sf_icon_color', ic.hex);
                          window.dispatchEvent(new CustomEvent('sf-icon-color-changed', { detail: ic.hex }));
                        }}
                        className={`p-1.5 rounded-xl border text-[9px] font-black flex flex-col items-center gap-1 ${iconColor === ic.hex ? 'border-white bg-zinc-900 text-white' : 'border-white/10 bg-black text-zinc-400'}`}
                      >
                        <span className="w-4 h-4 rounded-full border border-white/30" style={{ backgroundColor: ic.hex }} />
                        <span className="truncate w-full text-center">{ic.name.split(' ')[0]}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">Live Banner Editor (Next 4K IMAX Mega Pack)</p>
                  <input
                    value={megaTitle}
                    onChange={(e) => { setMegaTitle(e.target.value); localStorage.setItem('sf_mega_title', e.target.value); }}
                    placeholder="Mega Pack Title"
                    className="w-full bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <input
                    value={megaSub}
                    onChange={(e) => { setMegaSub(e.target.value); localStorage.setItem('sf_mega_sub', e.target.value); }}
                    placeholder="Mega Pack Subtitle"
                    className="w-full bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">Manage Admins ({admins.length})</p>
                  {adminRequests.map((r) => (
                    <div key={r.id} className="flex items-center justify-between bg-amber-950/30 border border-amber-500/30 rounded-xl p-2">
                      <span className="text-xs text-amber-200 font-bold">{r.tg}</span>
                      <button type="button" onClick={() => approveAdmin(r)} className="text-[10px] font-black bg-emerald-600 text-white px-2.5 py-1 rounded-lg">
                        Approve
                      </button>
                    </div>
                  ))}
                  {admins.map((a) => (
                    <div key={a.tg} className="flex items-center justify-between bg-black border border-white/10 rounded-xl p-2">
                      <div>
                        <p className="text-xs font-black text-white">{a.tg}</p>
                        <p className="text-[9px] text-zinc-400">{a.role}</p>
                      </div>
                      <button type="button" onClick={() => deleteAdmin(a.tg)} className="text-[10px] font-black bg-red-600/80 text-white px-2 py-1 rounded-lg">
                        Delete
                      </button>
                    </div>
                  ))}
                </div>

                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">Owner God Mode — 15 App Management Features</p>
                  <div className="grid grid-cols-2 gap-2">
                    {OWNER_15_FEATURES.map((feat, i) => {
                      const on = !!ownerFlags[feat.id];
                      return (
                        <button
                          key={feat.id}
                          type="button"
                          onClick={() => {
                            if (feat.id === 'factory_reset') {
                              setOwnerFlags({});
                              writeJSON('sf_owner_15', {});
                              setUiWallpaper('');
                              localStorage.removeItem('sf_ui_wallpaper');
                              window.dispatchEvent(new Event('sf-wallpaper-updated'));
                              alert('Studio defaults restored!');
                              return;
                            }
                            if (feat.id === 'backup_json') {
                              const payload = {
                                fontId, animId, megaTitle, megaSub, ownerFlags, userFlags,
                                exportedAt: new Date().toISOString()
                              };
                              const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = 'sceneflix-studio-backup.json';
                              a.click();
                              URL.revokeObjectURL(url);
                              return;
                            }
                            const next = { ...ownerFlags, [feat.id]: !on };
                            setOwnerFlags(next);
                            writeJSON('sf_owner_15', next);
                            if (feat.id === 'force_glass') {
                              const nextUser = { ...userFlags, glass_ui: !on };
                              setUserFlags(nextUser);
                              writeJSON('sf_user_10', nextUser);
                              document.documentElement.classList.toggle('sf-classic-ui', on);
                            }
                            if (feat.id === 'wallpaper_sync') {
                              window.dispatchEvent(new Event('sf-wallpaper-updated'));
                            }
                            if (feat.id === 'font_lock') {
                              localStorage.setItem('sf_font_locked', String(!on));
                            }
                            if (feat.id === 'tg_gate') {
                              localStorage.setItem('sceneflix_tg_verified', on ? 'false' : 'true');
                            }
                          }}
                          className={`text-left p-2.5 rounded-xl border transition ${
                            on ? 'bg-emerald-600/25 border-emerald-500 text-white' : 'bg-black border-white/10 text-zinc-400'
                          }`}
                        >
                          <p className="text-[10px] font-black">{i + 1}. {feat.label}</p>
                          <p className="text-[9px] opacity-75">{feat.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ADMIN TAB (Admin Broadcast STRICTLY Owner Only) */}
            {activeTab === 'admin' && (
              <div className="space-y-3">
                <div className="bg-zinc-950 border border-amber-500/30 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-amber-300">Enable Admin Mode (Upload Clips Only)</p>
                  {adminProUnlocked ? (
                    <div className="flex items-center justify-between text-xs text-emerald-300 font-bold">
                      <span>Admin Mode Active (Upload only)</span>
                      <button type="button" onClick={() => setAdminProUnlocked(false)} className="px-2.5 py-1 rounded-lg bg-zinc-800 text-white text-[10px]">Lock</button>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          type="password"
                          value={adminPwInput}
                          onChange={(e) => setAdminPwInput(e.target.value)}
                          placeholder="Enter admin password..."
                          className="flex-1 bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const handleCheck = (userName || '').trim().toLowerCase().replace(/^@/, '');
                            const isApproved = isOwner || admins.some((a) => (a.tg || '').toLowerCase().replace(/^@/, '') === handleCheck);
                            if (!(await checkAdminPassword(adminPwInput.trim()))) {
                              setAdminPwErr('Wrong password. Access denied.');
                            } else if (!isApproved) {
                              setAdminPwErr('Owner approval required! Submit your Telegram ID below first.');
                            } else {
                              setAdminProUnlocked(true);
                              setAdminPwErr('');
                              setAdminPwInput('');
                              window.dispatchEvent(new Event('sf-admin-pro-unlocked'));
                            }
                          }}
                          className="bg-amber-500 text-black text-xs font-black px-3 rounded-xl"
                        >
                          Enable
                        </button>
                      </div>
                      {adminPwErr && <p className="text-[10px] text-rose-400 font-bold">{adminPwErr}</p>}
                    </div>
                  )}
                </div>

                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">Request Admin Access</p>
                  <p className="text-[10px] text-zinc-400">Admin permissions: Upload Clips only (Broadcast & Manage are Owner-only).</p>
                  <div className="flex gap-2">
                    <input
                      value={adminReqId}
                      onChange={(e) => setAdminReqId(e.target.value)}
                      placeholder="Your Telegram ID (@username)"
                      className="flex-1 bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <button type="button" onClick={submitAdminRequest} className="bg-red-600 text-white text-xs font-black px-3 rounded-xl">
                      Request
                    </button>
                  </div>
                </div>

                {isOwner ? (
                  <div className="bg-zinc-950 border border-sky-500/30 rounded-2xl p-3 space-y-2">
                    <p className="text-xs font-black text-sky-300">Owner Broadcast (Photo / Video / File)</p>
                    <textarea
                      rows={2}
                      value={bcText}
                      onChange={(e) => setBcText(e.target.value)}
                      placeholder="Write broadcast notification message..."
                      className="w-full bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <div className="flex items-center gap-2">
                      <label className="flex-1 text-center cursor-pointer bg-white/10 text-white text-[10px] font-bold py-2 rounded-xl">
                        {bcFileName || 'Attach Photo / Video / File'}
                        <input type="file" accept="image/*,video/*,*/*" className="hidden" onChange={(e) => setBcFileName(e.target.files?.[0]?.name || '')} />
                      </label>
                      <button type="button" onClick={sendBroadcast} className="bg-sky-600 text-white text-xs font-black px-4 py-2 rounded-xl">
                        Broadcast
                      </button>
                    </div>
                    {broadcasts.slice(0, 3).map((b) => (
                      <div key={b.id} className="bg-black border border-white/10 rounded-xl p-2 text-[11px] text-zinc-300">
                        <span className="text-sky-400 font-bold">[{b.time}]</span> {b.text} {b.file && <span className="text-emerald-400">({b.file})</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-zinc-950 border border-white/10 rounded-2xl p-4 flex items-center gap-2 text-zinc-400 text-xs">
                    <Lock className="w-4 h-4 text-red-400 shrink-0" />
                    <span>Admin Broadcast is restricted to the Owner only.</span>
                  </div>
                )}
              </div>
            )}

            {/* USER CLIP UPLOAD & DEFAULT 5 SUB-FOLDERS */}
            {activeTab === 'inbox' && (
              <div className="space-y-3">
                <div className="bg-zinc-950 border border-white/10 rounded-2xl p-3 space-y-2">
                  <p className="text-xs font-black text-white">Upload Your Clips (Owner Approval Required)</p>
                  <select
                    value={clipFolder}
                    onChange={(e) => setClipFolder(e.target.value)}
                    className="w-full bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {DEFAULT_SUBFOLDERS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input
                      value={clipTitle}
                      onChange={(e) => setClipTitle(e.target.value)}
                      placeholder="Clip name / pack link..."
                      className="flex-1 bg-black border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                    <button type="button" onClick={submitUserClip} className="bg-red-600 text-white text-xs font-black px-3 rounded-xl">
                      Upload
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {clipSubmissions.map((c) => (
                    <div key={c.id} className="bg-zinc-950 border border-white/10 rounded-xl p-2.5 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-black text-white">{c.title}</p>
                        <p className="text-[10px] text-zinc-400">{c.folder} • by {c.by}</p>
                      </div>
                      {c.status === 'published' ? (
                        <span className="text-[9px] font-black bg-emerald-950 text-emerald-300 border border-emerald-500/30 px-2 py-1 rounded-full">
                          Published
                        </span>
                      ) : isOwner ? (
                        <button type="button" onClick={() => approveClip(c.id)} className="text-[10px] font-black bg-emerald-600 text-white px-2.5 py-1 rounded-lg">
                          Accept
                        </button>
                      ) : (
                        <span className="text-[9px] font-black bg-amber-950 text-amber-300 border border-amber-500/30 px-2 py-1 rounded-full">
                          Waiting for owner's approval
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <GameModeModal open={gameOpen} onClose={() => setGameOpen(false)} logoSrc={logoSrc} />
      <SocialAppsModal open={socialOpen} onClose={() => setSocialOpen(false)} />
      {showOwnerPassModal && (
        <div className="fixed inset-0 z-[120] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4">
          <form onSubmit={confirmOwnerPassword} className="w-full max-w-xs sf-glass-card rounded-3xl p-5 space-y-3 border border-red-500/40">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-red-400" /> Owner Password
              </h3>
              <button type="button" onClick={() => setShowOwnerPassModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-zinc-400">Enter the Owner password to unlock Owner Mode &amp; Manage tab.</p>
            <input
              type="password"
              value={ownerPassInput}
              onChange={(e) => setOwnerPassInput(e.target.value)}
              placeholder="Enter password..."
              autoFocus
              className="w-full bg-black border border-white/20 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-red-500"
            />
            {ownerPassErr && <p className="text-[10px] font-bold text-rose-400">{ownerPassErr}</p>}
            <button type="submit" className="w-full bg-red-600 hover:bg-red-500 text-white text-xs font-black py-2.5 rounded-xl">
              Unlock
            </button>
          </form>
        </div>
      )}

    </>
  );
}
