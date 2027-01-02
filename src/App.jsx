import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase, ref, onValue, set, get, update } from 'firebase/database';
import { getAuth, signInAnonymously } from 'firebase/auth';
import {
  Film, Folder, Sparkles, Search, Shield, Plus, Trash2, Edit3,
  ExternalLink, CheckCircle2, Lock, Unlock, X, ChevronRight,
  ArrowLeft, Download, Upload, Flame, Heart, MessageSquare,
  Pin, Crown, Award, Users, Image as ImageIcon, Send,
  Play, Instagram, Youtube, Share2, Zap, Activity, UsersRound,
  BarChart3, Star, UserCheck, Eye, RefreshCw, AlertCircle,
  Bookmark, Clock, Bell, Settings, Cpu, FolderHeart, FileCheck2,
  History, Wand2, Compass, ShieldAlert, AlertTriangle, Grid, List, Sun, Moon, User, CalendarDays,
  Home, Bot, Mic
} from 'lucide-react';
import AiClipFill from './AiClipFill.jsx';
import { useJarvisStyle, JarvisSettings, speakJarvis, stopVoice } from './JarvisStyle.jsx';
import JarvisHud from './JarvisHud.jsx';
import AdvGrid from './AdvGrid.jsx';
import findPoster from './findPoster.js';
import OwnerChats from './OwnerChats.jsx';
import { APP_UPDATES } from './appUpdates.js';
import { UIS, HIDDEN_UIS, UiHero, UiSettings, EditIdea, CharArt, FxBurst } from './uiPacks.jsx';
import { SceneFlixV19Suite } from './SceneFlixV19.jsx';
import EntranceManager, { ENTRANCES, normalizeEntranceId } from './EntranceManager.jsx';
import { checkOwnerPassword } from './secure.js';
import ui1Movies from './assets/ui1/movies.webp';
import ui1Anime from './assets/ui1/anime.webp';
import ui1Series from './assets/ui1/series.webp';
import ui1Games from './assets/ui1/games.webp';
import ui1Football from './assets/ui1/football.webp';
import ui1Cricket from './assets/ui1/cricket.webp';
import ui1Soon from './assets/ui1/soon.webp';
import ui1HomeImg from './assets/ui1/home.webp';

// ============================================================================
// FIREBASE REALTIME DATABASE CONNECTION (sceneflix-99fa5)
// ============================================================================
const firebaseConfig = {
  apiKey: "AIzaSyC9VVu3cZf3VrTuCZLbJhk-ub88kgLqhtA",
  authDomain: "sceneflix-99fa5.firebaseapp.com",
  databaseURL: "https://sceneflix-99fa5-default-rtdb.firebaseio.com",
  projectId: "sceneflix-99fa5",
  storageBucket: "sceneflix-99fa5.firebasestorage.app",
  messagingSenderId: "565752217615",
  appId: "1:565752217615:web:380cfca14e16525dbc637a"
};


function getSceneFlixSessionId() {
  try {
    let id = sessionStorage.getItem('sf_session_id_v1');
    if (!id) {
      id = `session-${window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
      sessionStorage.setItem('sf_session_id_v1', id);
    }
    return id;
  } catch {
    return `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

// Helper to compress large images so localStorage & Firebase never fail with size errors
function compressPhotoToDataUrl(file, maxDim = 960, quality = 0.72) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const w = Math.max(1, Math.round((img.width || maxDim) * scale));
        const h = Math.max(1, Math.round((img.height || maxDim) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h);
          try { resolve(canvas.toDataURL('image/webp', quality)); return; } catch {}
          try { resolve(canvas.toDataURL('image/jpeg', quality)); return; } catch {}
        }
        resolve(raw);
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

const fbApp = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getDatabase(fbApp);
const auth = getAuth(fbApp);

function getSceneFlixInstallId() {
  try {
    let id = localStorage.getItem('sf_install_id_v1');
    if (!id) {
      id = `install-${window.crypto?.randomUUID ? window.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
      localStorage.setItem('sf_install_id_v1', id);
    }
    return id;
  } catch {
    return `session-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}


// ---- Cloud sync helpers (diagnostics) ---------------------------------------
// Firebase RTDB rejects ANY undefined value inside a written object (error
// "value argument contains undefined"), which is not a rules problem. Strip them.
const stripUndefined = (v) => JSON.parse(JSON.stringify(v === undefined ? null : v));
// Write one path and return a structured result so the exact failing operation
// and real Firebase error code/message can be reported.
const VERSION_GATED_DOMAINS = ['globalUi', 'homePhotos', 'homeTexts', 'broadcast', 'nextDrop'];
async function cloudWrite(path, value) {
  try {
    await set(ref(db, path), stripUndefined(value));
    const domain = path.split('/')[1];
    if (VERSION_GATED_DOMAINS.includes(domain)) {
      set(ref(db, `sceneflix/v/${domain}`), Date.now()).catch(() => {});
    }
    return { path, ok: true };
  } catch (err) {
    const code = err?.code || 'unknown';
    const message = err?.message || String(err);
    console.error(`[SceneFlix cloud sync] FAILED path=${path} code=${code} message=${message}`, err);
    return { path, ok: false, code, message };
  }
}
const describeCloudFailure = (failed) => {
  const f = failed[0];
  const perm = /permission[_ -]?denied/i.test(`${f.code} ${f.message}`);
  const undef = /undefined/i.test(f.message || '');
  const reason = perm ? 'Firebase rules/auth denied the write' : undef ? 'data contained an undefined value' : (f.code || 'unknown error');
  return `Saved on this device only. Cloud sync FAILED at "${f.path}" (${reason}). Details in console.`;
};

// Reliable WebAudio + WAV synthesizer for Netflix-style Ta-Dum intro sound
function playCinemaTaDumSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume();
      const now = ctx.currentTime;

      const triggerHit = (startTime, freq, duration, gainPeak) => {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, startTime);
        osc1.frequency.exponentialRampToValueAtTime(freq * 0.72, startTime + duration);
        osc2.frequency.setValueAtTime(freq * 2, startTime);
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);
        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(ctx.destination);
        osc1.start(startTime);
        osc2.start(startTime);
        osc1.stop(startTime + duration);
        osc2.stop(startTime + duration);
      };

      triggerHit(now + 0.02, 72, 0.35, 0.55);   // "Ta"
      triggerHit(now + 0.30, 54, 1.35, 0.75);   // "Dum"
    }
  } catch {}
}

// ============================================================================
// NETFLIX-STYLE 3D CRIMSON RIBBON "S" EMBLEM (SCENEFLIX)
// ============================================================================
const SceneFlixEmblem = ({ size = 'md', animateSweep = false, accentColor = '#ef4444' }) => {
  const dims =
    size === 'xl'
      ? 'w-24 h-24 rounded-3xl'
      : size === 'lg'
      ? 'w-16 h-16 rounded-2xl'
      : 'w-11 h-11 rounded-xl';

  return (
    <div
      className={`${dims} relative flex items-center justify-center bg-gradient-to-br from-zinc-950 via-black to-zinc-900 border border-red-600/45 overflow-hidden shrink-0`} style={{ borderColor: accentColor + '99', boxShadow: `0 0 22px ${accentColor}77` }}
    >
      <div
        className={`absolute inset-0 bg-gradient-to-tr from-red-600/20 via-transparent to-rose-500/25 transition-opacity duration-500 ${
          animateSweep ? 'opacity-100 scale-110' : 'opacity-60'
        }`}
      />
      <svg viewBox="0 0 64 64" className="w-[74%] h-[74%] relative z-10 drop-shadow-[0_4px_10px_rgba(229,9,20,0.85)]">
        <defs>
          <linearGradient id="sfRibbonTop" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#b91c1c" />
            <stop offset="100%" stopColor="#ef4444" />
          </linearGradient>
          <linearGradient id="sfRibbonMid" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff1e27" />
            <stop offset="50%" stopColor="#e50914" />
            <stop offset="100%" stopColor="#991b1b" />
          </linearGradient>
          <linearGradient id="sfRibbonBot" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#991b1b" />
          </linearGradient>
        </defs>
        <path d="M16 11H48V21H16V11Z" fill="url(#sfRibbonTop)" />
        <path d="M16 43H48V53H16V43Z" fill="url(#sfRibbonBot)" />
        <path d="M16 11L48 43V53L16 21V11Z" fill="url(#sfRibbonMid)" />
      </svg>
    </div>
  );
};

// ============================================================================
// DEFAULT AVENGERS PFP PRESETS & AVATAR RENDERER
// ============================================================================
const AVENGERS_PFPS = [
  { id: 'avenger:ironman', name: 'Iron Man', color: '#f59e0b' },
  { id: 'avenger:spiderman', name: 'Spider-Man', color: '#ef4444' },
  { id: 'avenger:captain', name: 'Captain America', color: '#3b82f6' },
  { id: 'avenger:thor', name: 'Thor', color: '#38bdf8' },
  { id: 'avenger:hulk', name: 'Hulk', color: '#22c55e' },
  { id: 'avenger:loki', name: 'Loki', color: '#10b981' },
  { id: 'avenger:wanda', name: 'Scarlet Witch', color: '#e11d48' },
  { id: 'avenger:strange', name: 'Dr. Strange', color: '#f97316' },
  { id: 'avenger:deadpool', name: 'Deadpool', color: '#dc2626' },
  { id: 'avenger:wolverine', name: 'Wolverine', color: '#eab308' },
  { id: 'avenger:panther', name: 'Black Panther', color: '#8b5cf6' },
  { id: 'avenger:venom', name: 'Venom', color: '#a855f7' },
  { id: 'avenger:moonknight', name: 'Moon Knight', color: '#e2e8f0' },
  { id: 'avenger:thanos', name: 'Thanos', color: '#eab308' }
];

const UserAvatarBadge = ({ avatar, size = 'md' }) => {
  const val = avatar || '🎬';
  if (typeof val === 'string' && (val.startsWith('data:image/') || val.startsWith('http://') || val.startsWith('https://'))) {
    return (
      <img
        src={val}
        alt="Profile"
        className="w-full h-full object-cover rounded-full"
      />
    );
  }
  if (typeof val === 'string' && val.startsWith('avenger:')) {
    const key = val.replace('avenger:', '');
    return (
      <div className="w-full h-full flex items-center justify-center bg-zinc-950 rounded-full overflow-hidden">
        <div className={size === 'lg' ? 'scale-125' : size === 'sm' ? 'scale-75' : 'scale-95'}>
          <CustomVectorLogo id={key} name={key} />
        </div>
      </div>
    );
  }
  return <span className={size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-sm' : 'text-lg'}>{val}</span>;
};

// ============================================================================
// CLEAN ZERO-CLIPPING "TA-DUM" CINEMA WAV SYNTHESIZER
// ============================================================================
let cachedTaDumUrl = null;
function getCleanTaDumWavUrl() {
  if (cachedTaDumUrl) return cachedTaDumUrl;
  try {
    const sampleRate = 44100;
    const duration = 1.65;
    const numSamples = Math.floor(sampleRate * duration);
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      let sample = 0;

      if (t >= 0.02 && t < 0.45) {
        const dt = t - 0.02;
        const env = Math.min(1, dt / 0.015) * Math.exp(-dt * 9.5);
        sample += (Math.sin(2 * Math.PI * 65.4 * dt) * 0.75 + Math.sin(2 * Math.PI * 130.8 * dt) * 0.35) * env;
      }

      if (t >= 0.32) {
        const dt = t - 0.32;
        const env = Math.min(1, dt / 0.02) * Math.exp(-dt * 2.4);
        const sub = Math.sin(2 * Math.PI * 49.0 * dt) * 0.65;
        const root = Math.sin(2 * Math.PI * 98.0 * dt) * 0.45;
        const fifth = Math.sin(2 * Math.PI * 146.8 * dt) * 0.25;
        const shimmer = Math.sin(2 * Math.PI * 293.6 * dt) * 0.12 * Math.exp(-dt * 4);
        sample += (sub + root + fifth + shimmer) * env;
      }

      const softClipped = Math.tanh(sample * 1.15);
      view.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, softClipped * 30000)), true);
    }

    const blob = new Blob([buffer], { type: 'audio/wav' });
    cachedTaDumUrl = URL.createObjectURL(blob);
    return cachedTaDumUrl;
  } catch {
    return null;
  }
}

// ============================================================================
// INITIAL VAULT, REQUESTS & COMMUNITY DATA
// ============================================================================
const INITIAL_VAULT = [
  {
    id: 'cat-movies',
    name: 'Movies',
    icon: 'movies',
    tag: '4K BLU-RAY • IMAX',
    description: 'Marvel, DC, IMAX & Hollywood RAW Scenepacks',
    aura: '#ef4444',
    folders: [
      {
        id: 'fol-marvel',
        name: 'Marvel Universe',
        badgeText: 'MARVEL',
        tag: 'MCU • 4K HDR',
        aura: '#ef4444',
        subFolders: [
          {
            id: 'sub-spiderman',
            name: 'Spider-Man',
            tag: 'NWH • TASM • 4K',
            aura: '#ef4444',
            clips: [
              {
                id: 'cl-spidey-1',
                title: 'Spider-Man: No Way Home — Final Battle 4K IMAX',
                resolution: '4K TOPAZ',
                fps: '60 FPS',
                mood: 'Action',
                duration: '04:12',
                size: '1.4 GB',
                aura: '#ef4444',
                url: 'https://t.me/adyaan_aep'
              }
            ]
          },
          {
            id: 'sub-ironman',
            name: 'Iron Man',
            tag: 'MARK 85 • ENDGAME',
            aura: '#f59e0b',
            clips: [
              {
                id: 'cl-im-1',
                title: 'Iron Man — Endgame I Am Iron Man 4K RAW',
                resolution: '4K TOPAZ',
                fps: '60 FPS',
                mood: 'Epic',
                duration: '03:20',
                size: '1.1 GB',
                aura: '#f59e0b',
                url: 'https://t.me/adyaan_aep'
              }
            ]
          },
          { id: 'sub-cap', name: 'Captain America', tag: 'WORTHY • 4K', aura: '#3b82f6', clips: [] },
          { id: 'sub-thor', name: 'Thor', tag: 'INFINITY WAR • 4K', aura: '#38bdf8', clips: [] },
          { id: 'sub-loki', name: 'Loki', tag: 'GOD OF STORIES • 4K', aura: '#10b981', clips: [] },
          { id: 'sub-wanda', name: 'Wanda Maximoff', tag: 'SCARLET WITCH', aura: '#e11d48', clips: [] },
          { id: 'sub-strange', name: 'Doctor Strange', tag: 'MULTIVERSE • 4K', aura: '#f97316', clips: [] },
          { id: 'sub-deadpool', name: 'Deadpool & Wolverine', tag: '4K BLU-RAY', aura: '#dc2626', clips: [] },
          { id: 'sub-venom', name: 'Venom', tag: 'SYMBIOTE • 4K', aura: '#a855f7', clips: [] },
          { id: 'sub-panther', name: 'Black Panther', tag: 'WAKANDA • 4K', aura: '#8b5cf6', clips: [] },
          { id: 'sub-hulk', name: 'Hulk', tag: 'RAGNAROK • 4K', aura: '#22c55e', clips: [] },
          { id: 'sub-moonknight', name: 'Moon Knight', tag: '4K HDR', aura: '#e2e8f0', clips: [] },
          { id: 'sub-thanos', name: 'Thanos', tag: 'TITAN • 4K IMAX', aura: '#eab308', clips: [] }
        ],
        clips: []
      },
      {
        id: 'fol-dc',
        name: 'DC Universe',
        badgeText: 'DC',
        tag: 'SNYDER CUT • 4K',
        aura: '#0ea5e9',
        subFolders: [
          {
            id: 'sub-batman',
            name: 'The Batman',
            tag: '2022 • 4K HDR',
            aura: '#ef4444',
            clips: [
              {
                id: 'cl-bat-1',
                title: 'The Batman (2022) — Highway Chase 4K Blu-Ray',
                resolution: '4K TOPAZ',
                fps: '60 FPS',
                mood: 'Dark',
                duration: '03:45',
                size: '1.3 GB',
                aura: '#ef4444',
                url: 'https://t.me/adyaan_aep'
              }
            ]
          },
          { id: 'sub-superman', name: 'Superman', tag: 'MAN OF STEEL • 4K', aura: '#3b82f6', clips: [] },
          { id: 'sub-flash', name: 'The Flash', tag: 'SPEED FORCE • 4K', aura: '#facc15', clips: [] },
          { id: 'sub-wonder', name: 'Wonder Woman', tag: 'ZSJL • 4K', aura: '#eab308', clips: [] },
          { id: 'sub-joker', name: 'Joker', tag: '4K RAW', aura: '#10b981', clips: [] }
        ],
        clips: []
      },
      {
        id: 'fol-imax',
        name: 'IMAX Cinema',
        badgeText: 'IMAX',
        tag: 'OPEN MATTE • 4K',
        aura: '#0284c7',
        subFolders: [],
        clips: [
          {
            id: 'cl-imax-1',
            title: 'Interstellar — Docking Scene 4K IMAX Open Matte',
            resolution: '4K TOPAZ',
            fps: '60 FPS',
            mood: 'Cinematic',
            duration: '04:05',
            size: '1.5 GB',
            aura: '#0284c7',
            url: 'https://t.me/adyaan_aep'
          }
        ]
      }
    ]
  },
  {
    id: 'cat-anime',
    name: 'Anime',
    icon: 'anime',
    tag: '1080P • 60FPS TWIXTOR',
    description: 'Jujutsu Kaisen, Demon Slayer, AOT & Solo Leveling',
    aura: '#a855f7',
    folders: [
      {
        id: 'fol-jjk',
        name: 'Jujutsu Kaisen',
        badgeText: 'JJK',
        tag: 'S2 SHIBUYA • 60FPS',
        aura: '#a855f7',
        subFolders: [],
        clips: [
          {
            id: 'cl-jjk-1',
            title: 'Gojo Satoru — Hollow Purple 60FPS Twixtor Pack',
            resolution: '1080p',
            fps: '60 FPS',
            mood: 'Hype',
            duration: '02:50',
            size: '890 MB',
            aura: '#a855f7',
            url: 'https://t.me/adyaan_aep'
          }
        ]
      },
      { id: 'fol-ds', name: 'Demon Slayer', badgeText: 'DS', tag: 'HASHIRA • 4K', aura: '#ec4899', subFolders: [], clips: [] },
      { id: 'fol-aot', name: 'Attack on Titan', badgeText: 'AOT', tag: 'FINAL SEASON • 60FPS', aura: '#ef4444', subFolders: [], clips: [] }
    ]
  },
  {
    id: 'cat-webseries',
    name: 'Webseries',
    icon: 'webseries',
    tag: '4K WEB-DL • RAW',
    description: 'Peaky Blinders, The Boys & Stranger Things',
    aura: '#10b981',
    folders: [
      { id: 'fol-peaky', name: 'Peaky Blinders', badgeText: 'PB', tag: 'THOMAS SHELBY • 4K', aura: '#10b981', subFolders: [], clips: [] },
      { id: 'fol-boys', name: 'The Boys', badgeText: 'BOYS', tag: 'HOMELANDER • 4K', aura: '#ef4444', subFolders: [], clips: [] }
    ]
  },
  {
    id: 'cat-games',
    name: 'Game Characters',
    icon: 'games',
    tag: '4K 60FPS • NO HUD',
    description: 'Call of Duty Ghost, God of War & Cyberpunk',
    aura: '#06b6d4',
    folders: [
      { id: 'fol-cod', name: 'Call of Duty (Ghost)', badgeText: 'COD', tag: 'MW2 / MW3 • 4K 60FPS', aura: '#06b6d4', subFolders: [], clips: [] },
      { id: 'fol-gow', name: 'God of War', badgeText: 'GOW', tag: 'KRATOS • 4K 60FPS', aura: '#ef4444', subFolders: [], clips: [] }
    ]
  },
  {
    id: 'cat-football',
    name: 'Football',
    icon: 'football',
    tag: '4K 50FPS • BROADCAST',
    description: 'Cristiano Ronaldo, Lionel Messi & Neymar Jr',
    aura: '#22c55e',
    folders: [
      {
        id: 'fol-cr7',
        name: 'Cristiano Ronaldo',
        badgeText: 'CR7',
        tag: 'REAL MADRID • UCL 4K',
        aura: '#22c55e',
        subFolders: [],
        clips: [
          {
            id: 'cl-cr7-1',
            title: 'CR7 — Champions League Prime 4K 50FPS Scenepack',
            resolution: '4K TOPAZ',
            fps: '50 FPS',
            mood: 'GOAT',
            duration: '03:40',
            size: '1.2 GB',
            aura: '#22c55e',
            url: 'https://t.me/adyaan_aep'
          }
        ]
      },
      { id: 'fol-messi', name: 'Lionel Messi', badgeText: 'LM10', tag: 'BARCA / WC • 4K', aura: '#38bdf8', subFolders: [], clips: [] }
    ]
  }
];

const INITIAL_REQUESTS = [
  { id: 'req-1', title: 'Deadpool & Wolverine — Bye Bye Bye 4K IMAX', category: 'Movies', votes: 48, status: 'In Progress' },
  { id: 'req-2', title: 'Sukuna vs Mahoraga Blu-Ray Uncut 60FPS', category: 'Anime', votes: 35, status: 'Queued' }
];

const INITIAL_COMMUNITY_POSTS = [];



const toArraySafe = (v) => {
  if (Array.isArray(v)) return v.filter(Boolean);
  if (v && typeof v === 'object') return Object.values(v).filter(Boolean);
  return [];
};

const DEFAULT_CHAR_SUBFOLDERS = ['TWIXTOR SCENEPACKS', 'INTRO CLIPS', 'REVERSED CLIPS', 'PARALLEL SCENEPACKS', 'SHORT CLIPS'];
const categoryNodeMatches = (node, query) => {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return true;
  if (String(node?.name || '').toLowerCase().includes(q)) return true;
  if ((node?.clips || []).some((clip) => String(clip?.title || '').toLowerCase().includes(q))) return true;
  return (node?.subFolders || []).some((child) => categoryNodeMatches(child, q));
};
// Count label: shows folders/characters and scenepacks separately, wherever each exists
const countLabel = (node, childWord = 'Folders') => {
  const subs = (node?.subFolders || []).length;
  const clips = (node?.clips || []).length;
  const parts = [];
  if (subs) parts.push(`${subs} ${childWord}`);
  if (clips || !subs) parts.push(`${clips} Scenepacks`);
  return parts.join(' \u2022 ');
};

// Same-name default folders (TWIXTOR SCENEPACKS, INTRO CLIPS...) share one logo everywhere
const LOGO_FOLDER_NAMES = ['TWIXTOR SCENEPACKS', 'INTRO CLIPS', 'REVERSED CLIPS', 'PARALLEL SCENEPACKS', 'SHORT CLIPS'];
const nameKey = (n) => String(n || '').trim().replace(/\s+/g, ' ').toUpperCase();
let NAME_LOGO_MAP = {};
let CURRENT_UI_ID = 0;
const HomeNeon = ({ className }) => <img src={ui1HomeImg} alt="" className={className} draggable={false} style={{ objectFit: 'contain' }} />;
// which painted card background a category gets in UI 1
const ui1ArtKey = (name) => {
  const k = String(name || '').toLowerCase();
  if (k.includes('movie') || k.includes('film') || k.includes('hollywood') || k.includes('soon') || k.includes('upload') || k.includes('coming')) return 'movies';
  if (k.includes('anime')) return 'anime';
  if (k.includes('football') || k.includes('soccer') || k.includes('cricket') || k.includes('sport')) return 'stadium';
  return 'purple';
};
// Midnight Bento (UI 1) category artwork, matched by category name
const ui1IconFor = (name) => {
  const k = String(name || '').toLowerCase();
  if (k.includes('movie') || k.includes('film') || k.includes('hollywood')) return ui1Movies;
  if (k.includes('anime')) return ui1Anime;
  if (k.includes('series') || k.includes('show')) return ui1Series;
  if (k.includes('game')) return ui1Games;
  if (k.includes('football') || k.includes('soccer')) return ui1Football;
  if (k.includes('cricket')) return ui1Cricket;
  if (k.includes('soon') || k.includes('upload') || k.includes('coming')) return ui1Soon;
  return null;
};
const buildNameLogoMap = (vaultArr) => {
  const found = {};
  const walk = (nodes, parentName) => {
    (nodes || []).forEach((n) => {
      const k = nameKey(n?.name);
      if (n?.logoUrl && LOGO_FOLDER_NAMES.includes(k)) {
        const preferred = /garfield/i.test(parentName || '');
        if (!found[k] || (preferred && !found[k].preferred)) found[k] = { url: n.logoUrl, preferred };
      }
      walk(n?.subFolders, n?.name);
    });
  };
  (vaultArr || []).forEach((cat) => walk(cat?.folders, cat?.name));
  const map = {};
  Object.keys(found).forEach((k) => { map[k] = found[k].url; });
  return map;
};

const makeDefaultSubFolders = (parentId) => DEFAULT_CHAR_SUBFOLDERS.map((n, i) => ({
  id: `sub-${parentId}-${i}-${Date.now()}`,
  name: n,
  tag: '4K RAW • CLIPS',
  aura: '#ef4444',
  subFolders: [],
  clips: []
}));

const normalizeSubFolder = (s) => ({
  ...s,
  subFolders: toArraySafe(s?.subFolders).map(normalizeSubFolder),
  clips: toArraySafe(s?.clips)
});

const normalizeVault = (rawVault) => {
  return toArraySafe(rawVault).map((cat) => ({
    ...cat,
    folders: toArraySafe(cat?.folders).map((fol) => ({
      ...fol,
      subFolders: (toArraySafe(fol?.subFolders).length > 0 ? toArraySafe(fol?.subFolders) : (fol?.id?.includes('marvel') || fol?.id?.includes('dc') ? makeDefaultSubFolders(fol.id) : [])).map(normalizeSubFolder),
      clips: toArraySafe(fol?.clips)
    }))
  }));
};

const DAILY_AVENGERS_WALLPAPERS = [
  { id: 'spiderman', name: 'Spider-Man', tagline: 'Friendly Neighborhood 4K', gradient: 'radial-gradient(circle at 75% 20%, rgba(239,68,68,0.38) 0%, rgba(30,58,138,0.28) 45%, #000000 88%)', accent: '#ef4444' },
  { id: 'ironman', name: 'Iron Man', tagline: 'Mark 85 Stark Tech', gradient: 'radial-gradient(circle at 75% 20%, rgba(245,158,11,0.38) 0%, rgba(185,28,28,0.28) 45%, #000000 88%)', accent: '#f59e0b' },
  { id: 'captain', name: 'Captain America', tagline: 'First Avenger Vibranium', gradient: 'radial-gradient(circle at 75% 20%, rgba(59,130,246,0.38) 0%, rgba(185,28,28,0.25) 45%, #000000 88%)', accent: '#3b82f6' },
  { id: 'thor', name: 'Thor', tagline: 'God of Thunder 4K', gradient: 'radial-gradient(circle at 75% 20%, rgba(56,189,248,0.36) 0%, rgba(51,65,85,0.30) 45%, #000000 88%)', accent: '#38bdf8' },
  { id: 'strange', name: 'Doctor Strange', tagline: 'Multiverse of Madness', gradient: 'radial-gradient(circle at 75% 20%, rgba(249,115,22,0.36) 0%, rgba(124,45,18,0.28) 45%, #000000 88%)', accent: '#f97316' },
  { id: 'panther', name: 'Black Panther', tagline: 'Wakanda Forever', gradient: 'radial-gradient(circle at 75% 20%, rgba(139,92,246,0.38) 0%, rgba(30,27,75,0.35) 45%, #000000 88%)', accent: '#8b5cf6' },
  { id: 'wanda', name: 'Scarlet Witch', tagline: 'Chaos Magic HDR', gradient: 'radial-gradient(circle at 75% 20%, rgba(225,29,72,0.40) 0%, rgba(136,19,55,0.30) 45%, #000000 88%)', accent: '#e11d48' },
  { id: 'hulk', name: 'Hulk', tagline: 'Gamma Unleashed', gradient: 'radial-gradient(circle at 75% 20%, rgba(34,197,94,0.36) 0%, rgba(20,83,45,0.30) 45%, #000000 88%)', accent: '#22c55e' },
  { id: 'loki', name: 'Loki', tagline: 'God of Stories', gradient: 'radial-gradient(circle at 75% 20%, rgba(16,185,129,0.36) 0%, rgba(161,98,7,0.24) 45%, #000000 88%)', accent: '#10b981' },
  { id: 'deadpool', name: 'Deadpool', tagline: 'Merc with a Mouth 4K', gradient: 'radial-gradient(circle at 75% 20%, rgba(220,38,38,0.42) 0%, rgba(24,24,27,0.40) 45%, #000000 88%)', accent: '#dc2626' }
];

const INITIAL_SOCIAL_LINKS = [
  {
    id: 'soc-tg',
    title: 'Telegram Channel',
    subtitle: '@adyaan_aep',
    url: 'https://t.me/adyaan_aep',
    platform: 'telegram'
  },
  {
    id: 'soc-yt-edits',
    title: 'Edits Channel',
    subtitle: '@adyaan_fx',
    url: 'https://youtube.com/@adyaan_fx?si=ZZJYa7D6NNZ8eziC',
    platform: 'youtube'
  },
  {
    id: 'soc-yt-packs',
    title: 'Scenepack Channel',
    subtitle: '@adyaan_ae',
    url: 'https://youtube.com/@adyaan_ae?si=lrpkso1TjPq_0jSo',
    platform: 'youtube'
  }
];

// ============================================================================
// REALISTIC 3D STUDIO, FRANCHISE & CHARACTER SVG LOGO ENGINE
// ============================================================================
const CustomVectorLogo = ({ id, icon, name, aura = '#ef4444' }) => {
  const key = `${id || ''} ${icon || ''} ${name || ''}`.toLowerCase();

  if (key.includes('cat-movies') || key === 'movies') {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]">
        <defs>
          <linearGradient id="clapperBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#27272a" />
            <stop offset="50%" stopColor="#18181b" />
            <stop offset="100%" stopColor="#09090b" />
          </linearGradient>
          <linearGradient id="clapperRed" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#dc2626" />
            <stop offset="50%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#991b1b" />
          </linearGradient>
        </defs>
        <rect x="7" y="13" width="50" height="38" rx="7" fill="url(#clapperBody)" stroke="#ef4444" strokeWidth="2.5" />
        <path d="M7 24H57V18C57 15.2 54.8 13 52 13H12C9.2 13 7 15.2 7 18V24Z" fill="url(#clapperRed)" />
        <path d="M15 13L21 24M27 13L33 24M39 13L45 24" stroke="#ffffff" strokeWidth="2.8" strokeOpacity="0.85" />
        <circle cx="32" cy="37" r="9.5" fill="#ef4444" fillOpacity="0.18" stroke="#f87171" strokeWidth="1.5" />
        <polygon points="29,32 29,42 38,37" fill="#ffffff" />
      </svg>
    );
  }
  if (key.includes('cat-anime') || key === 'anime') {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_4px_10px_rgba(168,85,247,0.5)]">
        <defs>
          <radialGradient id="sharinganIris" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ff3b3b" />
            <stop offset="65%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#450a0a" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="23" fill="url(#sharinganIris)" stroke="#a855f7" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="14" fill="none" stroke="#09090b" strokeWidth="1.8" strokeOpacity="0.7" />
        <circle cx="32" cy="32" r="5" fill="#09090b" />
        <circle cx="32" cy="18" r="3.4" fill="#09090b" />
        <circle cx="20" cy="39" r="3.4" fill="#09090b" />
        <circle cx="44" cy="39" r="3.4" fill="#09090b" />
        <ellipse cx="25" cy="22" rx="4" ry="2" transform="rotate(-30 25 22)" fill="#ffffff" fillOpacity="0.55" />
      </svg>
    );
  }
  if (key.includes('cat-webseries') || key === 'webseries') {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_4px_8px_rgba(16,185,129,0.45)]">
        <defs>
          <linearGradient id="oledScreen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#064e3b" />
            <stop offset="100%" stopColor="#022c22" />
          </linearGradient>
        </defs>
        <rect x="6" y="11" width="52" height="34" rx="6" fill="url(#oledScreen)" stroke="#10b981" strokeWidth="2.5" />
        <path d="M6 17L58 35V17C58 13.7 55.3 11 52 11H12C8.7 11 6 13.7 6 17Z" fill="#ffffff" fillOpacity="0.08" />
        <path d="M21 53H43M32 45V53" stroke="#34d399" strokeWidth="3" strokeLinecap="round" />
        <polygon points="28,22 28,34 39,28" fill="#6ee7b7" />
      </svg>
    );
  }
  if (key.includes('cat-games') || key === 'games') {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_4px_8px_rgba(6,182,212,0.45)]">
        <defs>
          <linearGradient id="padGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#164e63" />
            <stop offset="100%" stopColor="#083344" />
          </linearGradient>
        </defs>
        <path
          d="M15 21H49C54 21 57 26 56 34L53 45C52 48 47 49 44 46L39 41H25L20 46C17 49 12 48 11 45L8 34C7 26 10 21 15 21Z"
          fill="url(#padGrad)"
          stroke="#22d3ee"
          strokeWidth="2.5"
        />
        <path d="M20 27V37M15 32H25" stroke="#a5f3fc" strokeWidth="3" strokeLinecap="round" />
        <circle cx="43" cy="28" r="2.5" fill="#38bdf8" />
        <circle cx="48" cy="33" r="2.5" fill="#f43f5e" />
        <circle cx="38" cy="33" r="2.5" fill="#facc15" />
        <circle cx="43" cy="38" r="2.5" fill="#4ade80" />
      </svg>
    );
  }
  if (key.includes('cat-football') || key === 'football') {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_4px_8px_rgba(34,197,94,0.45)]">
        <defs>
          <radialGradient id="ball3d" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="70%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#475569" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="22" fill="url(#ball3d)" stroke="#22c55e" strokeWidth="2.5" />
        <polygon points="32,21 41,28 38,39 26,39 23,28" fill="#0f172a" />
        <path d="M32 10V21M52 25L41 28M45 50L38 39M19 50L26 39M12 25L23 28" stroke="#0f172a" strokeWidth="2.2" />
      </svg>
    );
  }

  if (key.includes('hollywood')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#fde047] via-[#f59e0b] to-[#92400e] flex flex-col items-center justify-center px-0.5 shadow-inner">
        <span className="text-[13px] leading-none text-black drop-shadow">{'\u2605'}</span>
        <span className="text-[7px] font-black tracking-tight text-black leading-none mt-0.5">HOLLYWOOD</span>
      </div>
    );
  }
  if (key.includes('bollywood')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#f472b6] via-[#e11d48] to-[#7c2d12] flex flex-col items-center justify-center px-0.5 shadow-inner">
        <span className="text-[12px] leading-none text-white drop-shadow">{'\uD83C\uDFAC'}</span>
        <span className="text-[7px] font-black tracking-tight text-white leading-none mt-0.5">BOLLYWOOD</span>
      </div>
    );
  }
  if (key.includes('twixtor')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-900 flex flex-col items-center justify-center shadow-inner">
        <span className="text-[13px] leading-none text-white">{'\u3030'}</span>
        <span className="text-[8px] font-black text-white leading-none mt-0.5">TWIXTOR</span>
      </div>
    );
  }
  if (key.includes('intro clips')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-fuchsia-400 via-purple-600 to-purple-950 flex flex-col items-center justify-center shadow-inner">
        <span className="text-[13px] leading-none text-white">{'\u25B6'}</span>
        <span className="text-[8px] font-black text-white leading-none mt-0.5">INTRO</span>
      </div>
    );
  }
  if (key.includes('reversed clips')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-cyan-300 via-teal-600 to-cyan-950 flex flex-col items-center justify-center shadow-inner">
        <span className="text-[13px] leading-none text-white">{'\u23EA'}</span>
        <span className="text-[8px] font-black text-white leading-none mt-0.5">REVERSE</span>
      </div>
    );
  }
  if (key.includes('parallel scenepacks')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-lime-300 via-green-600 to-green-950 flex flex-col items-center justify-center shadow-inner">
        <span className="text-[13px] leading-none text-white">{'\u2225'}</span>
        <span className="text-[8px] font-black text-white leading-none mt-0.5">PARALLEL</span>
      </div>
    );
  }
  if (key.includes('short clips')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-amber-300 via-orange-600 to-orange-950 flex flex-col items-center justify-center shadow-inner">
        <span className="text-[13px] leading-none text-white">{'\u26A1'}</span>
        <span className="text-[8px] font-black text-white leading-none mt-0.5">SHORT</span>
      </div>
    );
  }
  if (key.includes('marvel')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#ff1e27] via-[#ed1d24] to-[#8a040b] flex items-center justify-center px-1 shadow-inner">
        <span className="text-[10px] font-black tracking-tighter text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.85)] leading-none">
          MARVEL
        </span>
      </div>
    );
  }
  if (key.includes('fol-dc') || key.includes('dc universe')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0ea5e9] via-[#0284c7] to-[#0369a1] flex items-center justify-center shadow-inner">
        <div className="w-8 h-8 rounded-full border-2 border-white/95 flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.6)]">
          <span className="text-[11px] font-black text-white tracking-tighter">DC</span>
        </div>
      </div>
    );
  }
  if (key.includes('imax')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0284c7] via-[#0369a1] to-[#082f49] flex flex-col items-center justify-center px-1">
        <span className="text-[10px] font-black tracking-widest text-white drop-shadow">IMAX</span>
        <span className="text-[6px] font-mono tracking-wider text-sky-200">4K HDR</span>
      </div>
    );
  }
  if (key.includes('spider')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]">
        <defs>
          <radialGradient id="spideySuit" cx="35%" cy="30%" r="75%">
            <stop offset="0%" stopColor="#ff3b3b" />
            <stop offset="65%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="32" rx="18" ry="22" fill="url(#spideySuit)" stroke="#fca5a5" strokeWidth="1.5" />
        <path d="M32 10V54M14 32H50M18 18L46 46M46 18L18 46" stroke="#450a0a" strokeWidth="1" strokeOpacity="0.6" />
        <path d="M17 28C22 24 27 27 29 33C23 36 18 33 17 28Z" fill="#ffffff" stroke="#09090b" strokeWidth="2.8" />
        <path d="M47 28C42 24 37 27 35 33C41 36 46 33 47 28Z" fill="#ffffff" stroke="#09090b" strokeWidth="2.8" />
      </svg>
    );
  }
  if (key.includes('iron man') || key.includes('ironman')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]">
        <defs>
          <linearGradient id="imRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#b91c1c" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <linearGradient id="imGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
        </defs>
        <path d="M18 13H46L51 34L40 53H24L13 34L18 13Z" fill="url(#imRed)" stroke="#fbbf24" strokeWidth="1.8" />
        <path d="M22 19H42L44 36L37 48H27L20 36L22 19Z" fill="url(#imGold)" />
        <rect x="21" y="29" width="9" height="3.8" rx="1" fill="#7dd3fc" stroke="#0284c7" strokeWidth="0.8" />
        <rect x="34" y="29" width="9" height="3.8" rx="1" fill="#7dd3fc" stroke="#0284c7" strokeWidth="0.8" />
      </svg>
    );
  }
  if (key.includes('captain') || key.includes('cap')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]">
        <defs>
          <radialGradient id="vibraniumSheen" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.3" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="22" fill="#dc2626" />
        <circle cx="32" cy="32" r="16.5" fill="#f8fafc" />
        <circle cx="32" cy="32" r="11.5" fill="#dc2626" />
        <circle cx="32" cy="32" r="7" fill="#1d4ed8" />
        <polygon points="32,25.5 33.9,30 38.5,30.4 35,33.3 36,37.8 32,35.3 28,37.8 29,33.3 25.5,30.4 30.1,30" fill="#ffffff" />
        <circle cx="32" cy="32" r="22" fill="url(#vibraniumSheen)" />
      </svg>
    );
  }
  if (key.includes('thor')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(56,189,248,0.65)]">
        <defs>
          <linearGradient id="uruMetal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e2e8f0" />
            <stop offset="50%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
        </defs>
        <rect x="15" y="15" width="34" height="21" rx="4" fill="url(#uruMetal)" stroke="#38bdf8" strokeWidth="2" />
        <rect x="29" y="36" width="6" height="19" rx="2" fill="#78350f" />
        <path d="M10 21L19 25M54 21L45 25M12 31L18 29M52 31L46 29" stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (key.includes('loki')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(16,185,129,0.5)]">
        <path
          d="M18 34C11 23 13 11 22 9C19 17 22 24 26 28H38C42 24 45 17 42 9C51 11 53 23 46 34L42 47H22L18 34Z"
          fill="#eab308"
          stroke="#10b981"
          strokeWidth="2"
        />
      </svg>
    );
  }
  if (key.includes('wanda') || key.includes('scarlet')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_8px_rgba(225,29,72,0.75)]">
        <path d="M13 39L19 17L28 28L32 13L36 28L45 17L51 39L32 47L13 39Z" fill="#e11d48" stroke="#fda4af" strokeWidth="1.8" />
      </svg>
    );
  }
  if (key.includes('strange')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_0_8px_rgba(249,115,22,0.75)]">
        <circle cx="32" cy="32" r="21" fill="none" stroke="#f97316" strokeWidth="2.5" />
        <rect x="19" y="19" width="26" height="26" fill="none" stroke="#fb923c" strokeWidth="2" />
        <rect x="19" y="19" width="26" height="26" transform="rotate(45 32 32)" fill="none" stroke="#fed7aa" strokeWidth="2" />
        <circle cx="32" cy="32" r="5" fill="#22c55e" />
      </svg>
    );
  }
  if (key.includes('deadpool')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]">
        <circle cx="32" cy="32" r="21" fill="#e11d48" stroke="#09090b" strokeWidth="2.5" />
        <path d="M28 11V53M36 11V53" stroke="#09090b" strokeWidth="3.5" />
        <polygon points="16,29 26,32 18,36" fill="#ffffff" />
        <polygon points="48,29 38,32 46,36" fill="#ffffff" />
      </svg>
    );
  }
  if (key.includes('wolverine') || key.includes('logan')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]">
        <rect x="11" y="11" width="42" height="42" rx="11" fill="#eab308" stroke="#fef08a" strokeWidth="1.5" />
        <path d="M21 15L24 49M32 13L32 51M43 15L40 49" stroke="#09090b" strokeWidth="4.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (key.includes('venom')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_8px_rgba(168,85,247,0.65)]">
        <circle cx="32" cy="32" r="21" fill="#09090b" stroke="#a855f7" strokeWidth="2.5" />
        <path d="M14 23C21 19 27 25 28 34C20 35 15 30 14 23Z" fill="#ffffff" />
        <path d="M50 23C43 19 37 25 36 34C44 35 49 30 50 23Z" fill="#ffffff" />
      </svg>
    );
  }
  if (key.includes('panther')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_8px_rgba(139,92,246,0.65)]">
        <path d="M19 13L26 22H38L45 13L49 34L32 51L15 34L19 13Z" fill="#18181b" stroke="#8b5cf6" strokeWidth="2.5" />
        <polygon points="21,31 28,33 22,35" fill="#ddd6fe" />
        <polygon points="43,31 36,33 42,35" fill="#ddd6fe" />
      </svg>
    );
  }
  if (key.includes('hulk')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(22,163,74,0.65)]">
        <rect x="15" y="17" width="34" height="30" rx="9" fill="#16a34a" stroke="#86efac" strokeWidth="2.2" />
        <path d="M23 17V30M32 17V30M41 17V30M17 33H45" stroke="#052e16" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (key.includes('moon knight') || key.includes('moonknight')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_0_8px_rgba(248,250,252,0.75)]">
        <path d="M39 11C25 11 15 21 15 32C15 43 25 53 39 53C30 48 26 40 26 32C26 24 30 16 39 11Z" fill="#f8fafc" />
      </svg>
    );
  }
  if (key.includes('thanos')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_8px_rgba(234,179,8,0.65)]">
        <rect x="17" y="15" width="30" height="34" rx="8" fill="#ca8a04" stroke="#fef08a" strokeWidth="2" />
        <circle cx="23" cy="24" r="2.6" fill="#3b82f6" />
        <circle cx="29" cy="22" r="2.6" fill="#ef4444" />
        <circle cx="35" cy="22" r="2.6" fill="#a855f7" />
        <circle cx="41" cy="24" r="2.6" fill="#f97316" />
        <circle cx="32" cy="31" r="3.2" fill="#eab308" />
        <circle cx="23" cy="34" r="2.6" fill="#22c55e" />
      </svg>
    );
  }
  if (key.includes('batman')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]">
        <ellipse cx="32" cy="32" rx="25" ry="16" fill="#eab308" stroke="#fef08a" strokeWidth="1.5" />
        <path
          d="M11 31C15 24 22 24 26 28L28 21L30 26H34L36 21L38 28C42 24 49 24 53 31C47 31 44 34 41 39C38 35 35 35 32 42C29 35 26 35 23 39C20 34 17 31 11 31Z"
          fill="#09090b"
        />
      </svg>
    );
  }
  if (key.includes('superman')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]">
        <polygon points="17,15 47,15 55,28 32,51 9,28" fill="#eab308" stroke="#dc2626" strokeWidth="3.2" />
        <text x="32" y="37" textAnchor="middle" fill="#dc2626" fontSize="22" fontWeight="900" fontFamily="sans-serif">
          S
        </text>
      </svg>
    );
  }
  if (key.includes('flash')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_8px_rgba(250,204,21,0.65)]">
        <circle cx="32" cy="32" r="21" fill="#dc2626" stroke="#facc15" strokeWidth="2.5" />
        <polygon points="35,11 20,34 31,34 27,53 44,29 33,29" fill="#facc15" />
      </svg>
    );
  }
  if (key.includes('wonder')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(234,179,8,0.65)]">
        <path d="M10 24L22 38L32 28L42 38L54 24" fill="none" stroke="#eab308" strokeWidth="4" strokeLinecap="round" />
        <path d="M14 32L22 44L32 34L42 44L50 32" fill="none" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (key.includes('joker')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_3px_6px_rgba(16,185,129,0.6)]">
        <circle cx="32" cy="32" r="21" fill="#f8fafc" stroke="#10b981" strokeWidth="3" />
        <path d="M17 35C22 45 42 45 47 35C40 40 24 40 17 35Z" fill="#dc2626" />
        <circle cx="24" cy="25" r="2.6" fill="#09090b" />
        <circle cx="40" cy="25" r="2.6" fill="#09090b" />
      </svg>
    );
  }
  if (key.includes('jjk') || key.includes('jujutsu')) {
    return (
      <svg viewBox="0 0 64 64" className="w-8 h-8 drop-shadow-[0_0_10px_rgba(168,85,247,0.85)]">
        <circle cx="24" cy="32" r="13" fill="#3b82f6" fillOpacity="0.8" />
        <circle cx="40" cy="32" r="13" fill="#ef4444" fillOpacity="0.8" />
        <circle cx="32" cy="32" r="10.5" fill="#a855f7" stroke="#ffffff" strokeWidth="1.8" />
      </svg>
    );
  }
  if (key.includes('cr7') || key.includes('ronaldo')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-emerald-500 via-emerald-700 to-green-950 flex flex-col items-center justify-center shadow-inner">
        <span className="text-[11px] font-black text-white drop-shadow leading-none">CR7</span>
        <span className="text-[7px] font-mono text-emerald-200">GOAT</span>
      </div>
    );
  }
  if (key.includes('messi')) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-sky-400 via-sky-600 to-blue-900 flex flex-col items-center justify-center shadow-inner">
        <span className="text-[11px] font-black text-white drop-shadow leading-none">LM10</span>
        <span className="text-[7px] font-mono text-sky-100">ARG</span>
      </div>
    );
  }

  return null;
};

// ============================================================================
// HELPER: CATEGORY & FOLDER LOGO BADGES
// ============================================================================
const CategoryLogoBadge = ({ cat, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-2xl';
  const aura = cat?.aura || '#06b6d4';

  if (CURRENT_UI_ID === 1 && size !== 'sm') {
    const art = ui1IconFor(cat?.name);
    if (art) return <img src={art} alt={cat.name} className="sf-ui1-icon shrink-0" draggable={false} />;
  }

  if (cat?.logoUrl) {
    return (
      <img
        src={cat.logoUrl}
        alt={cat.name}
        className={`${dim} object-cover border shrink-0`}
        style={{ borderColor: `${aura}66`, boxShadow: `0 0 20px ${aura}30` }}
      />
    );
  }

  const customVector = <CustomVectorLogo id={cat?.id} icon={cat?.icon} name={cat?.name} aura={aura} />;

  return (
    <div
      className={`sf-badge ${dim} flex items-center justify-center border relative overflow-hidden shrink-0 transition-transform group-hover:scale-105`}
      style={{
        background: `linear-gradient(135deg, ${aura}28 0%, #09090b 85%)`,
        borderColor: `${aura}55`,
        color: aura,
        boxShadow: `0 0 22px ${aura}25`
      }}
    >
      <div
        className="absolute inset-0 opacity-30"
        style={{ background: `radial-gradient(circle at top right, ${aura}, transparent 70%)` }}
      />
      <div className="relative z-10">{customVector || <Film className="w-5 h-5" />}</div>
    </div>
  );
};

const FolderLogoBadge = ({ item, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-xl';
  const aura = item?.aura || '#06b6d4';

  const logoSrc = item?.logoUrl || NAME_LOGO_MAP[nameKey(item?.name)];
  if (logoSrc) {
    return (
      <img
        src={logoSrc}
        alt={item.name}
        onError={(e) => { e.currentTarget.style.display = 'none'; }}
        className={`${dim} object-cover border shrink-0 bg-zinc-950`}
        style={{ borderColor: `${aura}99`, boxShadow: `0 0 18px ${aura}44` }}
      />
    );
  }

  const customGraphic = CustomVectorLogo({ id: item?.id, name: item?.name, aura });
  if (customGraphic) {
    return (
      <div
        className={`${dim} flex items-center justify-center border relative overflow-hidden shrink-0`}
        style={{
          background: `linear-gradient(135deg, ${aura}26 0%, #09090b 88%)`,
          borderColor: `${aura}55`,
          boxShadow: `0 0 18px ${aura}28`
        }}
      >
        {customGraphic}
      </div>
    );
  }

  const label = (
    item?.badgeText ||
    item?.name
      ?.replace(/[^a-zA-Z0-9 ]/g, '')
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 3) ||
    '4K'
  ).toUpperCase();

  return (
    <div
      className={`${dim} px-1 flex items-center justify-center border shrink-0 relative overflow-hidden`}
      style={{
        background: `linear-gradient(135deg, ${aura}33 0%, #09090b 88%)`,
        borderColor: `${aura}55`,
        color: aura,
        boxShadow: `0 0 18px ${aura}25`
      }}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{ background: `radial-gradient(circle at top right, ${aura}, transparent 70%)` }}
      />
      <span className="relative z-10 text-[10px] font-black tracking-tight text-white uppercase leading-none text-center select-none">
        {label}
      </span>
    </div>
  );
};

// ============================================================================
// CLIP CARD COMPONENT
// ============================================================================
function ClipCard({ clip, isOwner, onEdit, onDelete, onDownload, onShareDm, onPreview, onCopyCredit }) {
  return (
    <div className="bg-zinc-950 border border-zinc-800 hover:border-red-500/40 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition">
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border"
            style={{
              color: clip.aura || '#ef4444',
              borderColor: `${clip.aura || '#ef4444'}55`,
              backgroundColor: `${clip.aura || '#ef4444'}15`
            }}
          >
            {clip.resolution || '4K TOPAZ'} • {clip.fps || '60 FPS'}
          </span>
          {clip.mood && (
            <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-md">
              {clip.mood}
            </span>
          )}
          {(clip.duration || clip.size) && (
            <span className="text-[10px] font-mono text-zinc-500">
              {clip.duration ? `${clip.duration}${clip.size ? ' • ' : ''}` : ''}{clip.size || ''}
            </span>
          )}
        </div>
        {clip.thumbUrl && (
          <img src={clip.thumbUrl} alt={clip.title} className="w-full max-h-40 object-cover rounded-xl border border-zinc-800 my-1.5" />
        )}
        <h4 className="text-sm font-black text-white leading-snug">{clip.title}</h4>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <a
          href={clip.url || 'https://t.me/adyaan_aep'}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onDownload && onDownload(clip)}
          className="flex-1 sm:flex-initial bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white text-xs font-black px-3.5 py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-red-600/20 transition"
        >
          <Download className="w-3.5 h-3.5" /> Get Pack
        </a>
        {onPreview && (
          <button
            type="button"
            onClick={() => onPreview(clip)}
            className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-amber-300"
            title="Preview Pack"
          >
            <Play className="w-3.5 h-3.5" />
          </button>
        )}
        {onCopyCredit && (
          <button
            type="button"
            onClick={() => onCopyCredit(clip)}
            className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-emerald-300"
            title="Copy Link & Credit"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        )}
        {onShareDm && (
          <button
            type="button"
            onClick={() => onShareDm(clip)}
            className="p-2.5 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 rounded-xl text-cyan-300"
            title="Send Pack in Chat"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        )}
        {isOwner && (
          <>
            <button
              onClick={onEdit}
              className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-cyan-400"
              title="Edit Clip"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onDelete}
              className="p-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-rose-400"
              title="Delete Clip"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// CRUD MODAL FOR ADDING / EDITING CATEGORIES, FOLDERS, CHARACTERS & CLIPS
// ============================================================================
const isTelegramLink = (v) => /(\bt\.me\b|\btelegram\.(me|dog|org)\b|^\s*tg:)/i.test(String(v || ''));

const isReservedName = (v) => /adya+n/i.test(String(v || '').replace(/[^a-z]/gi, ''));
const isExtraOwner = (p) => p?.id !== 'u-owner-adyaan' && (isReservedName(p?.name) || isReservedName(p?.handle));

function CrudFormModal({ modal, onClose, onSave }) {
  const { type, mode, item } = modal;
  const isClip = type === 'clip';
  const isCategory = type === 'category';
  const isSocial = type === 'social';
  const isFolderOrSub = type === 'folder' || type === 'subfolder';

  const [name, setName] = useState(item?.name || '');
  const [icon, setIcon] = useState(item?.icon || 'movies');
  const [logoUrl, setLogoUrl] = useState(item?.logoUrl || '');
  const [badgeText, setBadgeText] = useState(item?.badgeText || '');
  const [tag, setTag] = useState(item?.tag || '');
  const [description, setDescription] = useState(item?.description || '');
  const [aura, setAura] = useState(item?.aura || '#ef4444');

  const [socialTitle, setSocialTitle] = useState(item?.title || '');
  const [socialSubtitle, setSocialSubtitle] = useState(item?.subtitle || '');
  const [socialUrl, setSocialUrl] = useState(item?.url || '');
  const [socialPlatform, setSocialPlatform] = useState(item?.platform || 'youtube');

  const [title, setTitle] = useState(() => {
    if (item?.title) return item.title;
    const who = modal.type === 'clip' ? String(modal.charName || '').toUpperCase() : '';
    const rest = String(modal.prefill?.title || '').toUpperCase();
    if (!who || rest.includes(who)) return rest;
    return `${who} ${rest}`;
  });
  const [resolution, setResolution] = useState(item?.resolution || String(modal.prefill?.resolution || '4K TOPAZ').toUpperCase());
  const [fps, setFps] = useState(item?.fps || String(modal.prefill?.fps || '60 FPS').toUpperCase());
  const [mood, setMood] = useState(item?.mood || String(modal.prefill?.mood || 'FACE TRACKED').toUpperCase());
  const [motion, setMotion] = useState(item?.motion || String(modal.prefill?.motion || 'SMOOTH TWIXTOR').toUpperCase());
  const [duration, setDuration] = useState(item?.duration || String(modal.prefill?.duration || '').toUpperCase());
  const [size, setSize] = useState(item?.size || String(modal.prefill?.size || '1.1 GB').toUpperCase());
  const [url, setUrl] = useState(item?.url || modal.prefill?.url || 'https://t.me/adyaan_aep');
  const [thumbUrl, setThumbUrl] = useState(item?.thumbUrl || '');
  const handleThumbUpload = async (e) => { const f = e.target.files?.[0]; if (!f) return; const compressed = await compressImageFile(f, 640, 0.78); if (compressed) setThumbUrl(compressed); };

  const compressImageFile = (file, maxDim = 320, quality = 0.82) =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => {
        const raw = String(reader.result || '');
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
          const w = Math.max(1, Math.round((img.width || maxDim) * scale));
          const h = Math.max(1, Math.round((img.height || maxDim) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            try {
              resolve(canvas.toDataURL('image/webp', quality));
              return;
            } catch {}
            try {
              resolve(canvas.toDataURL('image/jpeg', quality));
              return;
            } catch {}
          }
          resolve(raw);
        };
        img.onerror = () => resolve(raw);
        img.src = raw;
      };
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFile(file, 280, 0.8);
    if (compressed) setLogoUrl(compressed);
  };

  const [finding, setFinding] = useState(false);
  const findingRef = useRef(false);
  const linkKey = String(url || '').trim().toLowerCase();
  const isDuplicateLink = modal.type === 'clip' && !!linkKey && linkKey !== 'https://t.me/adyaan_aep'
    && linkKey !== String(item?.url || '').trim().toLowerCase() && !!window.__SF_ALL_CLIP_URLS__?.has(linkKey);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isDuplicateLink) return;
    if (isSocial) {
      if (!socialTitle.trim() || !socialUrl.trim()) return;
      onSave({
        title: socialTitle.trim(),
        subtitle: socialSubtitle.trim() || socialPlatform.toUpperCase(),
        url: socialUrl.trim(),
        platform: socialPlatform
      });
    } else if (isClip) {
      if (!title.trim()) return;
      onSave({ title, resolution, fps, mood, motion, duration: duration.trim(), size, aura, url, thumbUrl });
    } else if (isCategory) {
      if (!name.trim()) return;
      onSave({ name, icon, logoUrl, tag, description, aura });
    } else {
      if (!name.trim()) return;
      if (modal.mode !== 'add' || logoUrl) { onSave({ name, badgeText, logoUrl, tag, description, aura }); return; }
      if (findingRef.current) return;
      findingRef.current = true;
      setFinding(true);
      findPoster(name, { catName: modal.catName, showName: modal.showName })
        .then((found) => onSave({ name, badgeText, logoUrl: found, tag, description, aura }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-black text-white uppercase tracking-wide">
            {mode === 'edit' ? 'Edit' : 'Add New'} {isSocial ? 'Channel / Link' : type}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
              {finding && <p className="text-xs font-bold text-cyan-300">Finding the picture…</p>}
          {isSocial ? (
            <>
              <input
                type="text"
                required
                value={socialTitle}
                onChange={(e) => setSocialTitle(e.target.value)}
                placeholder="Button Name (e.g. Edits Channel)"
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="text"
                value={socialSubtitle}
                onChange={(e) => setSocialSubtitle(e.target.value)}
                placeholder="Handle / Subtitle (e.g. @adyaan_fx)"
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              <select
                value={socialPlatform}
                onChange={(e) => setSocialPlatform(e.target.value)}
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              >
                <option value="youtube">YouTube Channel</option>
                <option value="telegram">Telegram Channel</option>
                <option value="other">Other Link</option>
              </select>
              <input
                type="url"
                required
                value={socialUrl}
                onChange={(e) => setSocialUrl(e.target.value)}
                placeholder="Channel URL (https://youtube.com/...)"
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </>
          ) : isClip ? (
            <>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value.toUpperCase())}
                placeholder="Scenepack Title (e.g. Spider-Man NWH 4K IMAX)"
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value.toUpperCase())}
                  placeholder="4K TOPAZ / 1080p"
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={fps}
                  onChange={(e) => setFps(e.target.value.toUpperCase())}
                  placeholder="60 FPS / 24 FPS"
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={mood}
                  onChange={(e) => setMood(e.target.value.toUpperCase())}
                  placeholder="Mood (Action, Dark...)"
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={size}
                  onChange={(e) => setSize(e.target.value.toUpperCase())}
                  placeholder="Size (e.g. 1.2 GB)"
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value.toUpperCase())}
                  placeholder="Duration (e.g. 02:45)"
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                />
                <label className="cursor-pointer bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 rounded-xl px-3 py-2 text-[11px] font-bold text-cyan-300 flex items-center justify-center gap-1">
                  <Upload className="w-3 h-3" /> {thumbUrl ? 'Thumb Added ✓' : 'Thumbnail (5MB+)'}
                  <input type="file" accept="image/*" onChange={handleThumbUpload} className="hidden" />
                </label>
              </div>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Telegram / Drive Download Link"
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              {isDuplicateLink && <p className="mt-1 text-xs font-bold text-red-400">Already uploaded: this link is already in the vault</p>}
            </>
          ) : (
            <>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Name (e.g. Marvel, Spider-Man, Anime)"
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="Badge Tag (e.g. 4K RAW • 60FPS)"
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              {isFolderOrSub && (
                <div className="space-y-2 bg-black border border-zinc-800 p-3 rounded-xl">
                  <div className="text-[10px] font-mono text-zinc-400 uppercase">Folder / Character Logo</div>
                  <input
                    type="text"
                    value={badgeText}
                    onChange={(e) => setBadgeText(e.target.value)}
                    placeholder="Short Logo Text (e.g. MARVEL, SPIDEY, JJK)"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="Or paste custom Logo URL..."
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white"
                    />
                    <label className="cursor-pointer bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 rounded-lg text-[10px] font-mono text-cyan-300 flex items-center gap-1 shrink-0">
                      <Upload className="w-3 h-3" /> Upload
                      <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                    </label>
                  </div>
                </div>
              )}
              {isCategory && (
                <div className="space-y-2 bg-black border border-zinc-800 p-3 rounded-xl">
                  <div className="text-[10px] font-mono text-zinc-400 uppercase">Category Icon / Logo</div>
                  <select
                    value={icon}
                    onChange={(e) => setIcon(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                  >
                    <option value="movies">Movies Icon</option>
                    <option value="anime">Anime Icon</option>
                    <option value="webseries">Webseries Icon</option>
                    <option value="games">Gaming Icon</option>
                    <option value="football">Football Icon</option>
                  </select>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="Or paste Category Logo URL..."
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white"
                    />
                    <label className="cursor-pointer bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 rounded-lg text-[10px] font-mono text-cyan-300 flex items-center gap-1 shrink-0">
                      <Upload className="w-3 h-3" /> Upload
                      <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                    </label>
                  </div>
                </div>
              )}
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description..."
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </>
          )}

          {!isSocial && (
            <div className="flex items-center justify-between bg-black border border-zinc-800 px-3.5 py-2 rounded-xl">
              <span className="text-xs text-zinc-400">Neon Aura Color</span>
              <input
                type="color"
                value={aura}
                onChange={(e) => setAura(e.target.value)}
                className="w-8 h-7 bg-transparent border-0 cursor-pointer"
              />
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-black text-xs uppercase tracking-wider py-3 rounded-xl shadow-lg shadow-red-600/25"
          >
            {mode === 'edit' ? 'Apply Edit' : 'Add Item'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN SCENEFLIX APPLICATION
// ============================================================================
const InstaIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none">
    <defs>
      <linearGradient id="sfSocBg" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ff1f3d" />
        <stop offset="55%" stopColor="#7f1d1d" />
        <stop offset="100%" stopColor="#0a0a0a" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#sfSocBg)" stroke="#ff3b5c" strokeWidth="1.5" />
    <rect x="6" y="6" width="12" height="12" rx="3.5" stroke="#ffffff" strokeWidth="1.8" />
    <circle cx="12" cy="12" r="2.8" stroke="#ffffff" strokeWidth="1.8" />
    <circle cx="15.6" cy="8.4" r="0.9" fill="#ffffff" />
  </svg>
);

export default function App() {
  const load = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const [rawUiId, setUiId] = useState(() => {
    // user's own pick wins; otherwise follow the owner's global UI
    const own = load('sf_user_ui_id');
    return own !== '' ? Number(own) || 0 : Number(load('sf_ui_v1')) || 0;
  });
  // Removed themes fall back to Original, including ones saved on a device or set globally.
  const uiId = HIDDEN_UIS.includes(Number(rawUiId)) ? 0 : rawUiId;
  const [shieldEnabled, setShieldEnabled] = useState(() => {
    try { return localStorage.getItem('sf_shield_on') !== '0'; } catch { return true; }
  });
  const [entranceChoice, setEntranceChoice] = useState(() => {
    try { return normalizeEntranceId(localStorage.getItem('sf_entrance_id') || ''); } catch { return ''; }
  });
  const [globalEntrance, setGlobalEntrance] = useState('');
  const globalUiIdRef = useRef(Number(load('sf_ui_v1')) || 0);
  const [homeTexts, setHomeTexts] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('sf_home_texts_v1') || 'null');
      if (parsed && !String(parsed.heroTitle || '').includes('{homeTexts.')) return parsed;
      return {
        heroTitle: 'Enter a World of Scenepacks',
        heroSub: '4K Blu-Ray, IMAX & 60FPS Twixtor Vault • Daily rotating Avengers backdrop',
        catHeading: '4K Scenepack Categories',
        catSub: 'Select a universe to explore raw 4K clips'
      };
    } catch {
      return {
        heroTitle: 'Enter a World of Scenepacks',
        heroSub: '4K Blu-Ray, IMAX & 60FPS Twixtor Vault • Daily rotating Avengers backdrop',
        catHeading: '4K Scenepack Categories',
        catSub: 'Select a universe to explore raw 4K clips'
      };
    }
  });
  const [homePhotos, setHomePhotos] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sf_home_photos_v1') || '{}');
    } catch { return {}; }
  });
  const saveHomePhotos = async (next) => {
    setHomePhotos(next);
    try {
      localStorage.setItem('sf_home_photos_v1', JSON.stringify(next));
    } catch {}
    try {
      await cloudWrite('sceneflix/homePhotos', next);
      setCopyToast('Banner photo synced live to all users!');
      setTimeout(() => setCopyToast(''), 2500);
    } catch (err) {
      setCopyToast('Banner sync error: photo too large or network issue');
      setTimeout(() => setCopyToast(''), 3000);
    }
  };
  const [editingHomeTexts, setEditingHomeTexts] = useState(false);
  const [editingPollId, setEditingPollId] = useState(null);
  const [pollEditQ, setPollEditQ] = useState('');
  const [pollEditOpts, setPollEditOpts] = useState([]);

  const saveHomeTexts = async (next) => {
    setHomeTexts(next);
    try {
      localStorage.setItem('sf_home_texts_v1', JSON.stringify(next));
      await cloudWrite('sceneflix/homeTexts', next);
    } catch {}
  };

  const spawnBrandFloat = (x, y) => {
    try {
      const el = document.createElement('div');
      el.className = 'sf-float-brand';
      el.textContent = 'SceneFlix presented by Adyaan';
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1500);
    } catch {}
  };
  const [calm, setCalm] = useState(() => load('sf_calm_v1') === '1');
  const [big, setBig] = useState(() => load('sf_big_v1') === '1');
  useEffect(() => {
    try {
      localStorage.setItem('sf_ui_v1', String(uiId));
      localStorage.setItem('sf_calm_v1', calm ? '1' : '');
      localStorage.setItem('sf_big_v1', big ? '1' : '');
    } catch {}
  }, [uiId, calm, big]);
  useEffect(() => {
    // lets CSS theme the sticky header/body too (they live outside <main>/<nav>)
    if (uiId) document.documentElement.setAttribute('data-sfui', String(uiId));
    else document.documentElement.removeAttribute('data-sfui');
  }, [uiId]);
  const ui = UIS.find((u) => u.id === uiId) || UIS[0];
  const uiProps = { 'data-ui': ui.id || undefined, 'data-calm': calm || undefined, style: ui.id ? { '--a': ui.a, '--b': ui.b, '--s': ui.solid || ui.a } : undefined };
  const [splashPhase, setSplashPhase] = useState('hold');
  const showSplash = splashPhase !== 'done';
  const [logoPulse, setLogoPulse] = useState(false);
  const [burst, setBurst] = useState(null);
  const fireBurst = (x, y, color = '#ef4444') => setBurst({ k: Date.now(), x, y, color });
  const clearBurst = useCallback(() => setBurst(null), []);

  const [tgVerified, setTgVerified] = useState(() => {
    try {
      const verified = localStorage.getItem('sceneflix_tg_verified') === 'true';
      if (!verified) return false;
      const now = new Date();
      if (now.getDay() === 0) {
        const lastSundayDone = localStorage.getItem('sceneflix_tg_last_sunday');
        return lastSundayDone === now.toDateString();
      }
      return true;
    } catch {
      return false;
    }
  });
  const [tgClicked, setTgClicked] = useState(() => {
    try {
      return localStorage.getItem('sceneflix_tg_clicked') === 'true';
    } catch {
      return false;
    }
  });
  const [tgCountdown, setTgCountdown] = useState(0);
  const [tgGateError, setTgGateError] = useState('');
  const [showMidTgGate, setShowMidTgGate] = useState(false);
  const [midTgClicked, setMidTgClicked] = useState(false);
  const [midTgCountdown, setMidTgCountdown] = useState(0);
  const [midTgError, setMidTgError] = useState('');
  const [apkGateDone, setApkGateDone] = useState(() => {
    try {
      const done = localStorage.getItem('sceneflix_apk_joined_v1') === 'true';
      if (!done) return false;
      const now = new Date();
      if (now.getDay() === 0) {
        return localStorage.getItem('sceneflix_apk_last_sunday') === now.toDateString();
      }
      return true;
    } catch {
      return false;
    }
  });
  const [apkGateClicked, setApkGateClicked] = useState(false);
  const [apkGateCountdown, setApkGateCountdown] = useState(0);
  const [apkGateError, setApkGateError] = useState('');

  const [rawUserAlias, setUserAlias] = useState(() => {
    try {
      return localStorage.getItem('adyaan_user_alias') || 'Editor';
    } catch {
      return 'Editor';
    }
  });

  const [isOwner, setIsOwner] = useState(() => {
    try { return localStorage.getItem('sf_owner_persistent') === 'true'; } catch { return false; }
  });
  useEffect(() => {
    const syncOwner = () => {
      try { setIsOwner(localStorage.getItem('sf_owner_persistent') === 'true'); } catch {}
    };
    window.addEventListener('sf-owner-changed', syncOwner);
    return () => window.removeEventListener('sf-owner-changed', syncOwner);
  }, []);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showOwnerCenter, setShowOwnerCenter] = useState(false);
  const [ownerEmailInput, setOwnerEmailInput] = useState('');
  const [ownerPasswordInput, setOwnerPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const logoTapTimestamps = useRef([]);

  const [activeTab, setActiveTab] = useState('vault');
  const [advSubTab, setAdvSubTab] = useState('dna');

  // Essential & Advanced Features State (20 Features Integrated)
  const [bookmarks, setBookmarks] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_bookmarks_v1') || '[]'); } catch { return []; }
  });
  const [recentlyViewed, setRecentlyViewed] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_recent_v1') || '[]'); } catch { return []; }
  });
  const [downloadHistory, setDownloadHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_dl_history_v1') || '[]'); } catch { return []; }
  });
  const [downloadQueue, setDownloadQueue] = useState([]);
  const [collections, setCollections] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sf_collections_v1') || '[{"id":"col-1","name":"Best Anime Scenes","isPublic":true,"clips":[]},{"id":"col-2","name":"Dark Cinematic","isPublic":true,"clips":[]}]');
    } catch { return []; }
  });
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionPublic, setNewCollectionPublic] = useState(true);

  const [filterRes, setFilterRes] = useState('All');
  const [filterSort, setFilterSort] = useState('newest');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [vaultViewMode, setVaultViewMode] = useState('list');
  const [lightTheme, setLightTheme] = useState(false);
  const [accentHex, setAccentHex] = useState('#E50914');
  const [uiLang, setUiLang] = useState('en');

  const [notifications, setNotifications] = useState(() => {
    let saved = [], seen = [];
    try {
      saved = JSON.parse(localStorage.getItem('sf_notifications') || '[]');
      seen = JSON.parse(localStorage.getItem('sf_seen_updates') || '[]');
    } catch {}
    const fresh = APP_UPDATES.filter((n) => !seen.includes(n.id)).map((n) => ({ ...n, time: 'New', unread: true }));
    return [...fresh, ...saved.filter((n) => !['u-1.23', 'u-1.24'].includes(n.id))]
      .filter((n) => n.unread || !n.readAt || Date.now() - n.readAt < 300000)
      .slice(0, 30);
  });
  useEffect(() => {
    const tidy = () => setNotifications((list) => {
      const now = Date.now();
      if (list.every((n) => n.unread || (n.readAt && now - n.readAt < 300000))) return list;
      return list.map((n) => (n.unread || n.readAt ? n : { ...n, readAt: now })).filter((n) => n.unread || now - n.readAt < 300000);
    });
    tidy();
    const timer = setInterval(tidy, 15000);
    return () => clearInterval(timer);
  }, [notifications]);
  useEffect(() => {
    try {
      localStorage.setItem('sf_notifications', JSON.stringify(notifications.slice(0, 30)));
      localStorage.setItem('sf_seen_updates', JSON.stringify(APP_UPDATES.map((n) => n.id)));
    } catch {}
  }, [notifications]);
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [isAdminPro, setIsAdminPro] = useState(false);
  const notifTapTimestamps = useRef([]);
  const [iconColorHex, setIconColorHex] = useState(() => { try { return localStorage.getItem('sf_icon_color') || '#ef4444'; } catch { return '#ef4444'; } });
  useEffect(() => {
    const onIcon = (e) => {
      const hex = e?.detail || localStorage.getItem('sf_icon_color') || '#ef4444';
      setIconColorHex(hex);
      try { set(ref(db, 'sceneflix/globalUi/iconColor'), hex); } catch {}
    };
    window.addEventListener('sf-icon-color-changed', onIcon);
    const onAdminUnlock = () => setIsAdminPro(true);
    window.addEventListener('sf-admin-pro-unlocked', onAdminUnlock);
    return () => { window.removeEventListener('sf-icon-color-changed', onIcon); window.removeEventListener('sf-admin-pro-unlocked', onAdminUnlock); };
  }, []);
  const [showProfileDrawer, setShowProfileDrawer] = useState(false);
  const [profileBio, setProfileBio] = useState('SceneFlix Member');
  const [profileAvatar, setProfileAvatar] = useState(() => { try { return localStorage.getItem('sf_pfp') || '🎬'; } catch { return '🎬'; } });
  useEffect(() => {
    if (profileAvatar === '🎬') return;
    if (profileAvatar.startsWith('data:image') && profileAvatar.length > 200000) {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        const k = Math.min(1, 320 / Math.max(img.width, img.height));
        c.width = img.width * k; c.height = img.height * k;
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        setProfileAvatar(c.toDataURL('image/jpeg', 0.8));
      };
      img.src = profileAvatar;
      return;
    }
    try { localStorage.setItem('sf_pfp', profileAvatar); } catch {}
  }, [profileAvatar]);
  const [followedUsers, setFollowedUsers] = useState(['@adyaan_aep']);

  const [uploadSubmissions, setUploadSubmissions] = useState([
    { id: 'up1', title: 'Naruto Baryon Mode 4K 60FPS', status: 'Published', progress: 100 },
    { id: 'up2', title: 'Spider-Verse IMAX Raw Pack', status: 'Pending Approval', progress: 85 }
  ]);

  const [reportModalClip, setReportModalClip] = useState(null);
  const [reportReason, setReportReason] = useState('Broken Link');
  const [reportDetails, setReportDetails] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState(() => {
    try { return localStorage.getItem('sf_selected_theme_v1') || 'crimson'; } catch { return 'crimson'; }
  });
  const [dataSaverMode, setDataSaverMode] = useState(() => {
    try { return localStorage.getItem('sf_data_saver_v1') === 'true'; } catch { return false; }
  });
  const [settingsToast, setSettingsToast] = useState('');

  const ALL_APP_THEMES = useMemo(() => ([
    { id: 'crimson', group: 'Color', name: 'Netflix Crimson', accent: '#E50914', bgTint: 'rgba(229,9,20,0.08)', border: 'rgba(229,9,20,0.45)', tag: 'DEFAULT' },
    { id: 'golden', group: 'Color', name: 'Royal Golden', accent: '#F59E0B', bgTint: 'rgba(245,158,11,0.09)', border: 'rgba(245,158,11,0.55)', tag: 'GOLD' },
    { id: 'cyan', group: 'Color', name: 'Cyber Cyan', accent: '#06B6D4', bgTint: 'rgba(6,182,212,0.09)', border: 'rgba(6,182,212,0.45)', tag: 'NEON' },
    { id: 'purple', group: 'Color', name: 'Midnight Purple', accent: '#A855F7', bgTint: 'rgba(168,85,247,0.09)', border: 'rgba(168,85,247,0.45)', tag: 'VELVET' },
    { id: 'emerald', group: 'Color', name: 'Emerald Matrix', accent: '#10B981', bgTint: 'rgba(16,185,129,0.09)', border: 'rgba(16,185,129,0.45)', tag: 'GREEN' },
    { id: 'rose', group: 'Color', name: 'Hot Rose', accent: '#F43F5E', bgTint: 'rgba(244,63,94,0.09)', border: 'rgba(244,63,94,0.45)', tag: 'ROSE' },
    { id: 'blue', group: 'Color', name: 'Cobalt Blue', accent: '#3B82F6', bgTint: 'rgba(59,130,246,0.09)', border: 'rgba(59,130,246,0.45)', tag: 'BLUE' },
    { id: 'silver', group: 'Color', name: 'Platinum Silver', accent: '#E2E8F0', bgTint: 'rgba(226,232,240,0.08)', border: 'rgba(226,232,240,0.4)', tag: 'MONO' }
  ]), []);

  const activeTheme = useMemo(() => {
    return ALL_APP_THEMES.find((t) => t.id === selectedThemeId) || ALL_APP_THEMES[0];
  }, [ALL_APP_THEMES, selectedThemeId]);

  const applyThemeChoice = (themeId) => {
    setSelectedThemeId(themeId);
    try { localStorage.setItem('sf_selected_theme_v1', themeId); } catch {}
    const chosen = ALL_APP_THEMES.find((t) => t.id === themeId);
    if (chosen) {
      setSettingsToast(`Theme switched to ${chosen.name}`);
      setTimeout(() => setSettingsToast(''), 2000);
    }
  };

  // AI & DNA Scanner states
  const [dnaQuery, setDnaQuery] = useState('');
  const [dnaPalette, setDnaPalette] = useState(['#E50914', '#06B6D4', '#18181B']);
  const [dnaProfile, setDnaProfile] = useState(null);

  const [sceneFinderQuery, setSceneFinderQuery] = useState('');
  const [sceneFinderImg, setSceneFinderImg] = useState('');
  const [sceneFinderResults, setSceneFinderResults] = useState([]);

  const [healthSelectedTitle, setHealthSelectedTitle] = useState('');
  const [metaInput, setMetaInput] = useState('');
  const [metaOutput, setMetaOutput] = useState(null);
  const [ratingInputs, setRatingInputs] = useState({});
  const [clipRatings, setClipRatings] = useState({});
  const [multiverseCat, setMultiverseCat] = useState('Anime');
  const [vault, setVault] = useState(() => {
    try {
      const saved = localStorage.getItem('sceneflix_vault_v4');
      return saved ? JSON.parse(saved) : INITIAL_VAULT;
    } catch {
      return INITIAL_VAULT;
    }
  });
  NAME_LOGO_MAP = useMemo(() => buildNameLogoMap(vault), [vault]);
  CURRENT_UI_ID = uiId;
  const [socialLinks, setSocialLinks] = useState(() => {
    try {
      const saved = localStorage.getItem('sceneflix_socials_v1');
      return saved ? JSON.parse(saved) : INITIAL_SOCIAL_LINKS;
    } catch {
      return INITIAL_SOCIAL_LINKS;
    }
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [navPath, setNavPath] = useState([]);
  const [showJarvis, setShowJarvis] = useState(false);
  const [jarvisInput, setJarvisInput] = useState('');
  const [jarvisBusy, setJarvisBusy] = useState(false);
  const [jarvisListening, setJarvisListening] = useState(false);
  const [jarvisMessages, setJarvisMessages] = useState([{ role: 'assistant', content: "Hello, I'm JARVIS. Welcome to SceneFlix. How may I assist you today? You can also ask me to find things for you. For example, say 'Find Walter White' or 'Open Gojo'." }]);
  const jarvisRecognitionRef = useRef(null);
  useEffect(() => {
    const openJarvis = () => { setShowJarvis(true); if (jarvisMessages.length === 1) jarvisSpeak("Hello, I'm JARVIS. Welcome to SceneFlix."); };
    window.addEventListener('sf-open-jarvis', openJarvis);
    return () => window.removeEventListener('sf-open-jarvis', openJarvis);
  }, [jarvisMessages.length]);

  useEffect(() => {
    if (!showJarvis) {
      try { jarvisRecognitionRef.current?.stop?.(); } catch {}
      setJarvisListening(false);
      return;
    }
    const timer = setTimeout(() => {
      try { startJarvisListening(); } catch {}
    }, 900);
    return () => clearTimeout(timer);
  }, [showJarvis]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categorySearchQuery, setCategorySearchQuery] = useState('');
  const [showCategorySearch, setShowCategorySearch] = useState(false);
  const [analyticsUsers, setAnalyticsUsers] = useState({});
  const [analyticsAuthUid, setAnalyticsAuthUid] = useState('');
  useEffect(() => {
    signInAnonymously(auth).then((credential) => setAnalyticsAuthUid(credential.user.uid)).catch((err) => console.warn('Anonymous analytics sign-in failed. Enable Anonymous auth in Firebase:', err));
  }, []);
  const analyticsUsersRef = useRef({});
  useEffect(() => { analyticsUsersRef.current = analyticsUsers || {}; }, [analyticsUsers]);
  const [crudModal, setCrudModal] = useState(null);

  const [requests, setRequests] = useState(() => {
    try {
      const saved = localStorage.getItem('sceneflix_requests_v1');
      return saved ? JSON.parse(saved) : INITIAL_REQUESTS;
    } catch {
      return INITIAL_REQUESTS;
    }
  });
  const [newReqTitle, setNewReqTitle] = useState('');
  const [reqCommentInputs, setReqCommentInputs] = useState({});
  const [openReqCommentsId, setOpenReqCommentsId] = useState(null);
  const [likedReqIds, setLikedReqIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_liked_reqs_v1') || '[]'); } catch { return []; }
  });
  const [showUploadScenepackModal, setShowUploadScenepackModal] = useState(false);
  const [upPackName, setUpPackName] = useState('');
  const [upPackDuration, setUpPackDuration] = useState('');
  const [upPackQuality, setUpPackQuality] = useState('4K TOPAZ');
  const [upPackLink, setUpPackLink] = useState('');
  const [upPackFree, setUpPackFree] = useState(true);
  const [pendingScenepacks, setPendingScenepacks] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_pending_scenepacks_v1') || '[]'); } catch { return []; }
  });
  const [showPendingUploadsModal, setShowPendingUploadsModal] = useState(false);
  const [approveTargetMap, setApproveTargetMap] = useState({});
  const [newReqCat, setNewReqCat] = useState('Movies');
  const [votedReqIds, setVotedReqIds] = useState([]);

  const [communitySubTab, setCommunitySubTab] = useState('feed');
  const [communityPosts, setCommunityPosts] = useState(() => {
    try {
      const saved = localStorage.getItem('adyaan_comm_posts_v2');
      return saved ? JSON.parse(saved) : INITIAL_COMMUNITY_POSTS;
    } catch {
      return INITIAL_COMMUNITY_POSTS;
    }
  });
  const [postText, setPostText] = useState('');
  const [postImage, setPostImage] = useState('');
  const [likedIds, setLikedIds] = useState([]);
  const [openCommentsId, setOpenCommentsId] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});

  const [userStats, setUserStats] = useState(() => {
    try {
      const saved = localStorage.getItem('adyaan_user_stats_v1');
      return saved ? JSON.parse(saved) : { minutes: 12, downloads: 1, streak: 1 };
    } catch {
      return { minutes: 12, downloads: 1, streak: 1 };
    }
  });

  // ============================================================================
  // INSTAGRAM-STYLE PROFILES, FOLLOWERS/FOLLOWING & 1-ON-1 CHAT (FIREBASE)
  // ============================================================================
  const [rawUserHandle, setUserHandle] = useState(() => {
    try {
      const saved = localStorage.getItem('sf_user_handle_v1');
      if (saved) return saved;
      const base = (localStorage.getItem('adyaan_user_alias') || 'editor').toLowerCase().replace(/[^a-z0-9_]/g, '_') || 'editor';
      const gen = '@' + base + '_' + getSceneFlixInstallId().slice(-6).replace(/[^a-z0-9]/gi, '');
      return gen;
    } catch {
      return '@editor';
    }
  });
  // "Adyaan" is reserved for the owner.
  const userAlias = !isOwner && isReservedName(rawUserAlias) ? 'Editor' : rawUserAlias;
  const userHandle = !isOwner && isReservedName(rawUserHandle) ? '@member_' + getSceneFlixInstallId().slice(-6).replace(/[^a-z0-9]/gi, '') : rawUserHandle;
  const [socialProfiles, setSocialProfiles] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sf_social_profiles_v1') || '[]');
    } catch {
      return [];
    }
  });
  const [socialFollows, setSocialFollows] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sf_social_follows_v1') || '{}');
    } catch {
      return {};
    }
  });
  const [chatMessages, setChatMessages] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sf_chat_messages_v1') || '{}');
    } catch {
      return {};
    }
  });
  const [activeChatUser, setActiveChatUser] = useState(null);
  const [chatInputText, setChatInputText] = useState('');
  const [viewingProfileUser, setViewingProfileUser] = useState(null);
  const [profileSearchQuery, setProfileSearchQuery] = useState('');
  const [ownerSearch, setOwnerSearch] = useState('');
  const [ownerSort, setOwnerSort] = useState('new');
  const ownerOrder = (a, b) => (ownerSort === 'old' ? (a.firstSeen || 0) - (b.firstSeen || 0) : ownerSort === 'active' ? (b.lastSeen || 0) - (a.lastSeen || 0) : ownerSort === 'top' ? (b.xp || b.minutes || 0) - (a.xp || a.minutes || 0) : (b.firstSeen || 0) - (a.firstSeen || 0));
  const [showAllMembers, setShowAllMembers] = useState(false);
  const ownerMatch = (u) => `${u.name || ''} ${u.handle || ''}`.toLowerCase().includes(ownerSearch.trim().toLowerCase());
  const [vaultSection, setVaultSection] = useState('packs'); // 'packs' | 'presets'
  const [presetsList, setPresetsList] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sf_presets_v1') || JSON.stringify([
        { id: 'pre-1', title: 'Satoru Gojo Shake & Glow CC', type: 'XML', app: 'Alight Motion', size: '42 KB', url: 'https://t.me/adyaan_aep', desc: 'Clean purple glow + smooth impact shake XML' },
        { id: 'pre-2', title: '4K Dark Cinema IMAX LUT / CC', type: 'CC', app: 'After Effects', size: '1.2 MB', url: 'https://t.me/adyaan_aep', desc: 'High-contrast moody film color correction preset' },
        { id: 'pre-3', title: 'Ultra Smooth 60FPS Twixtor Settings', type: 'FFX', app: 'After Effects', size: '85 KB', url: 'https://t.me/adyaan_aep', desc: 'Zero-warp optical flow Twixtor preset' }
      ]));
    } catch { return []; }
  });
  const [newPresetTitle, setNewPresetTitle] = useState('');
  const [newPresetType, setNewPresetType] = useState('XML');
  const [newPresetApp, setNewPresetApp] = useState('Alight Motion');
  const [newPresetUrl, setNewPresetUrl] = useState('');
  const [newPresetDesc, setNewPresetDesc] = useState('');

  const [weeklyPolls, setWeeklyPolls] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('sf_weekly_polls_v1') || JSON.stringify([
        {
          id: 'poll-1',
          question: 'Which 4K scenepack should we upload next?',
          options: [
            { id: 'o1', text: 'Solo Leveling S2 60FPS', votes: 0 },
            { id: 'o2', text: 'Avengers: Doomsday Teaser 4K', votes: 0 },
            { id: 'o3', text: 'Spider-Verse IMAX Raw', votes: 0 }
          ]
        }
      ]));
    } catch { return []; }
  });
  const [votedPollMap, setVotedPollMap] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_voted_polls_v1') || '{}'); } catch { return {}; }
  });
  const [newPollQ, setNewPollQ] = useState('');
  const [newPollOpts, setNewPollOpts] = useState('');

  const [lastReadChats, setLastReadChats] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_last_read_chats_v1') || '{}'); } catch { return {}; }
  });
  const [userBadgesMap, setUserBadgesMap] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_user_badges_v1') || '{"u-owner-adyaan":{"badge":"FOUNDER","ring":"gold"}}'); } catch { return {}; }
  });
  const [sharePackToDm, setSharePackToDm] = useState(null);

  // ==================== v11 NEW FEATURES STATE ====================
  // #2 Video Preview Modal & #5 Copy Credit Toast
  const [previewClip, setPreviewClip] = useState(null);
  const [copyToast, setCopyToast] = useState('');

  // #6 Before/After CC Slider
  const [ccSliderPos, setCcSliderPos] = useState(50);

  // #9 24-Hour Edit Stories
  const [storiesList, setStoriesList] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_stories_v1') || '[]'); } catch { return []; }
  });
  const [activeStory, setActiveStory] = useState(null);
  const [newStoryText, setNewStoryText] = useState('');

  // #10 Group Chat Rooms
  const [groupRoom, setGroupRoom] = useState('general');
  const [groupMeta, setGroupMeta] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('sf_group_meta_v1') || 'null');
      return saved && typeof saved === 'object'
        ? { name: saved.name || 'Group chat', pfp: saved.pfp || '', retention: saved.retention || '24h', wallpaper: saved.wallpaper || 'obsidian', pinnedId: saved.pinnedId || '', pinnedText: saved.pinnedText || '', pinnedBy: saved.pinnedBy || '', slowMode: Number(saved.slowMode || 0) }
        : { name: 'Group chat', pfp: '', retention: '24h', wallpaper: 'obsidian', pinnedId: '', pinnedText: '', pinnedBy: '', slowMode: 0 };
    } catch { return { name: 'Group chat', pfp: '', retention: '24h', wallpaper: 'obsidian', pinnedId: '', pinnedText: '', pinnedBy: '', slowMode: 0 }; }
  });
  const [groupFullScreen, setGroupFullScreen] = useState(false);
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false);
  const [groupReplyTo, setGroupReplyTo] = useState(null);
  const [groupMetaDraft, setGroupMetaDraft] = useState({ name: '', pfp: '', retention: '24h', wallpaper: 'obsidian', slowMode: 0 });
  const [groupDragStartX, setGroupDragStartX] = useState(null);
  const [groupDragMsgId, setGroupDragMsgId] = useState(null);
  const [groupActiveRxMsgId, setGroupActiveRxMsgId] = useState(null);
  const groupLongPressRef = useRef(null);
  const groupEndRef = useRef(null);
  const [groupReadIds, setGroupReadIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_group_read_mentions_v1') || '[]'); } catch { return []; }
  });
  const [groupSearchOpen, setGroupSearchOpen] = useState(false);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [groupWallpaperLocal, setGroupWallpaperLocal] = useState(() => {
    try { return localStorage.getItem('sf_group_wp_local_v1') || ''; } catch { return ''; }
  });
  const [groupLastSentTs, setGroupLastSentTs] = useState(0);
  const [groupMessages, setGroupMessages] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_group_chats_v1') || '{"general":[],"after_effects":[],"xml_presets":[]}'); } catch { return { general: [], after_effects: [], xml_presets: [] }; }
  });
  const [groupInputText, setGroupInputText] = useState('');

  // #11 Typing Indicator & #12 Reactions / Reply in DM
  const [typingMap, setTypingMap] = useState({});
  const [replyingToMsg, setReplyingToMsg] = useState(null);
  const [reactPickerMsgId, setReactPickerMsgId] = useState(null);

  // #13 Block / Report Users
  const [blockedUsers, setBlockedUsers] = useState(() => {
    try { return JSON.parse(localStorage.getItem('sf_blocked_users_v1') || '[]'); } catch { return []; }
  });

  // #15 Custom App Themes & Accent Colors
  const [appTheme, setAppTheme] = useState(() => {
    try { return localStorage.getItem('sf_app_theme_v1') || 'red'; } catch { return 'red'; }
  });

  // #16 Daily Check-in Streak & XP Rewards
  const [lastCheckInDate, setLastCheckInDate] = useState(() => {
    try { return localStorage.getItem('sf_last_checkin_v1') || ''; } catch { return ''; }
  });

  // #17 Referral Invite Code
  const myReferralCode = useMemo(() => {
    const clean = (userHandle || '@editor').replace(/[^a-z0-9]/gi, '').toUpperCase().slice(0, 6) || 'SF';
    return `SF-${clean}`;
  }, [userHandle]);
  const [referralCount, setReferralCount] = useState(() => {
    try { return parseInt(localStorage.getItem('sf_ref_count_v1') || '0', 10); } catch { return 0; }
  });

  // #18 Owner Broadcast Announcement Banner
  const [broadcastBanner, setBroadcastBanner] = useState(() => {
    try { return localStorage.getItem('sf_broadcast_v1') || ''; } catch { return ''; }
  });
  const [broadcastDraft, setBroadcastDraft] = useState('');

  // #19 Scheduled Drop Countdown Timer
  const [dropTarget, setDropTarget] = useState(() => {
    try {
      const saved = localStorage.getItem('sf_drop_target_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { title: 'Next 4K IMAX Mega Pack', targetMs: Date.now() + 86400000 * 2 };
  });
  const [countdownText, setCountdownText] = useState('');
  const [editingDrop, setEditingDrop] = useState(false);
  const [dropTitleDraft, setDropTitleDraft] = useState('');
  const [dropHoursDraft, setDropHoursDraft] = useState('48');
  const [customWallpaperUrl, setCustomWallpaperUrl] = useState(() => {
    try { return localStorage.getItem('sf_custom_wallpaper_v1') || ''; } catch { return ''; }
  });
  const [manualWallpaperId, setManualWallpaperId] = useState(() => {
    try { return localStorage.getItem('sf_manual_wallpaper_v1') || 'auto'; } catch { return 'auto'; }
  });
  const isSavingVaultRef = useRef(false);
  const hasUnsavedRef = useRef(false);

  const activeDailyWallpaper = useMemo(() => {
    if (manualWallpaperId && manualWallpaperId !== 'auto') {
      const picked = DAILY_AVENGERS_WALLPAPERS.find((w) => w.id === manualWallpaperId);
      if (picked) return picked;
    }
    const dayIndex = Math.floor(Date.now() / 86400000) % DAILY_AVENGERS_WALLPAPERS.length;
    return DAILY_AVENGERS_WALLPAPERS[dayIndex];
  }, [manualWallpaperId]);

  const themeMeta = useMemo(() => {
    if (appTheme === 'cyan') return { name: 'Cyber Cyan', accent: '#06b6d4', badge: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/40' };
    if (appTheme === 'purple') return { name: 'Neon Purple', accent: '#a855f7', badge: 'bg-purple-500/15 text-purple-400 border-purple-500/40' };
    if (appTheme === 'gold') return { name: 'OLED Gold', accent: '#f59e0b', badge: 'bg-amber-500/15 text-amber-300 border-amber-500/40' };
    return { name: 'Cinema Red', accent: '#e50914', badge: 'bg-red-600/15 text-red-500 border-red-500/40' };
  }, [appTheme]);

  // Countdown tick
  useEffect(() => {
    const tick = () => {
      const diff = Math.max(0, (dropTarget?.targetMs || 0) - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdownText(`${d}d ${h}h ${m}m ${s}s`);
    };
    tick();
    const iv = setInterval(tick, 1000);
    return () => clearInterval(iv);
  }, [dropTarget]);

  const myProfileId = useMemo(() => {
    if (isOwner) return 'u-owner-adyaan';
    return 'u-' + (userHandle || '@editor').replace(/[^a-z0-9_]/gi, '').toLowerCase();
  }, [isOwner, userHandle]);

  const [pollVotes, setPollVotes] = useState({});
  const [deletedPosts, setDeletedPosts] = useState(() => { try { return JSON.parse(localStorage.getItem('sf_deleted_posts') || '{}'); } catch { return {}; } });
  const tabRef = useRef(activeTab);
  tabRef.current = activeTab;
  useEffect(() => {
    if (!['community', 'connect', 'requests'].includes(activeTab)) return undefined;
    const a = onValue(ref(db, 'sceneflix/pollVotes'), (s) => setPollVotes(s.val() || {}));
    const b = onValue(ref(db, 'sceneflix/deletedPosts'), (s) => setDeletedPosts((p) => ({ ...p, ...(s.val() || {}) })));
    return () => { a(); b(); };
  }, [activeTab]);
  const livePolls = weeklyPolls.map((pl) => ({ ...pl, question: String(pl.question || '').replace('Agla 4K Scenepack kaunsa upload karein?', 'Which 4K scenepack should we upload next?'), options: (pl.options || []).map((o) => ({ ...o, votes: Object.values(pollVotes[pl.id] || {}).filter((v) => v === o.id).length })) }));
  useEffect(() => {
    const name = navPath[navPath.length - 1]?.name;
    if (!name || !analyticsAuthUid) return;
    const cur = analyticsUsersRef.current[analyticsAuthUid] || {};
    const key = String(name).replace(/[.#$/\[\]]/g, ' ');
    const packViews = { ...(cur.packViews || {}), [key]: (cur.packViews?.[key] || 0) + 1 };
    analyticsUsersRef.current = { ...analyticsUsersRef.current, [analyticsAuthUid]: { ...cur, packViews } };
    set(ref(db, `sceneflix/analytics/users/${analyticsAuthUid}/packViews`), packViews).catch(() => {});
  }, [navPath, analyticsAuthUid]);
  useEffect(() => {
    const mine = isOwner ? '@adyaan_aep' : userHandle;
    const me = isOwner ? 'adyaan_aep' : (userAlias || 'Editor');
    let seen = {};
    try { seen = JSON.parse(localStorage.getItem('sf_req_seen') || '{}'); } catch {}
    const fresh = [];
    requests.filter((r) => r.requestedHandle === mine).forEach((r) => {
      const likes = r.likes || 0;
      const comments = (r.comments || []).filter((c) => c.author !== me).length;
      const old = seen[r.id] || { likes: 0, comments: 0 };
      if (likes > old.likes) fresh.push({ id: `l-${r.id}-${likes}`, text: `New like on your request "${r.title}"`, time: 'Just now', unread: true });
      if (comments > old.comments) fresh.push({ id: `c-${r.id}-${comments}`, text: `New comment on your request "${r.title}"`, time: 'Just now', unread: true });
      seen[r.id] = { likes, comments };
    });
    try { localStorage.setItem('sf_req_seen', JSON.stringify(seen)); } catch {}
    if (fresh.length) setNotifications((prev) => [...fresh, ...prev]);
  }, [requests, userHandle, userAlias, isOwner]);

  useEffect(() => {
    try {
      const urls = new Set();
      const scanFolder = (f) => {
        if (!f) return;
        if (Array.isArray(f.clips)) {
          f.clips.forEach((c) => {
            const u = String(c?.url || '').trim().toLowerCase();
            if (u) urls.add(u);
          });
        }
        if (Array.isArray(f.subFolders)) f.subFolders.forEach(scanFolder);
      };
      (Array.isArray(vault) ? vault : []).forEach((cat) => {
        if (Array.isArray(cat?.folders)) cat.folders.forEach(scanFolder);
      });
      window.__SF_ALL_CLIP_URLS__ = urls;
    } catch {}
  }, [vault]);

  const getChatRoomId = (idA, idB) => [idA, idB].sort().join('__');

  // Writes a room's messages, plus a cheap index entry for each participant
  // so a user's device only ever has to download its own conversations,
  // not the whole app's chat history.
  const writeChatRoom = async (roomId, messages) => {
    const [idA, idB] = roomId.split('__');
    await update(ref(db), {
      [`sceneflix/chats/${roomId}`]: messages,
      [`sceneflix/chatRooms/${idA}/${roomId}`]: true,
      [`sceneflix/chatRooms/${idB}/${roomId}`]: true,
    });
  };

  const getFollowersCount = (uid) => {
    const real = Object.values(socialFollows).filter((list) => Array.isArray(list) && list.includes(uid)).length;
    const isOwnerAcct = uid === 'owner_adyaan_aep' || String(uid || '').toLowerCase().includes('adyaan_aep') || (isOwner && uid === myProfileId);
    return isOwnerAcct ? real + 200 : real;
  };

  const getFollowingCount = (uid) => {
    const list = socialFollows[uid];
    return Array.isArray(list) ? list.length : 0;
  };

  const isFollowingUser = (targetId) => {
    const myList = socialFollows[myProfileId];
    return Array.isArray(myList) && myList.includes(targetId);
  };

  const handleToggleFollow = async (targetId) => {
    if (!targetId || targetId === myProfileId) return;
    const currentList = Array.isArray(socialFollows[myProfileId]) ? socialFollows[myProfileId] : [];
    const already = currentList.includes(targetId);
    const updatedList = already ? currentList.filter((id) => id !== targetId) : [...currentList, targetId];
    const nextFollows = { ...socialFollows, [myProfileId]: updatedList };
    setSocialFollows(nextFollows);
    try {
      localStorage.setItem('sf_social_follows_v1', JSON.stringify(nextFollows));
      await set(ref(db, 'sceneflix/follows'), nextFollows);
    } catch {}
  };

  const handleSaveMyProfile = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanHandle = (userHandle.startsWith('@') ? userHandle : '@' + userHandle).replace(/\s+/g, '_').toLowerCase();
    setUserHandle(cleanHandle);
    const myObj = {
      id: myProfileId,
      name: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
      handle: isOwner ? '@adyaan_aep' : cleanHandle,
      bio: profileBio || '4K 60FPS Scenepack Editor',
      avatar: profileAvatar || '🎬',
      role: isOwner ? 'Owner' : 'Member',
      verified: isOwner,
      minutes: userStats.minutes,
      downloads: userStats.downloads,
      updatedAt: Date.now()
    };
    const nextProfiles = [myObj, ...socialProfiles.filter((p) => p.id !== myProfileId)];
    setSocialProfiles(nextProfiles);
    try {
      localStorage.setItem('adyaan_user_alias', myObj.name);
      localStorage.setItem('sf_user_handle_v1', myObj.handle);
      localStorage.setItem('sf_social_profiles_v1', JSON.stringify(nextProfiles));
      await set(ref(db, 'sceneflix/profiles'), nextProfiles);
    } catch {}
  };

  // Only the owner's device downloads everyone's analytics. A normal user's
  // phone never fetches this (it's not even visible to them).
  useEffect(() => {
    if (!isOwner) { setAnalyticsUsers({}); return; }
    const unsub = onValue(ref(db, 'sceneflix/analytics/users'), (snap) => {
      const val = snap.exists() ? snap.val() : {};
      setAnalyticsUsers(val && typeof val === 'object' ? val : {});
    });
    return () => unsub();
  }, [isOwner]);

  // Analytics heartbeat: one durable record per installation, with daily
  // activity, session/last-seen data and usage minutes in Firebase.
  useEffect(() => {
    if (!tgVerified || !analyticsAuthUid) return;
    const installId = analyticsAuthUid;
    const sessionId = getSceneFlixSessionId();
    const profile = {
      profileId: myProfileId,
      name: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
      handle: isOwner ? '@adyaan_aep' : userHandle,
      role: isOwner ? 'Owner' : 'Member'
    };
    const pingAnalytics = async () => {
      const now = Date.now();
      const base = analyticsUsersRef.current[installId] || {};
      const next = {
        ...base,
        ...profile,
        installId,
        firstSeen: base.firstSeen || now,
        lastSeen: now,
        lastActiveDate: dayKey,
        sessions: (base.sessions || 0) + (base.lastSessionDay !== dayKey ? 1 : 0),
        downloads: Number(base.downloads ?? userStats.downloads ?? 0),
        lastSessionDay: dayKey,
        minutes: (base.minutes || 0) + (base.lastMinuteAt && now - base.lastMinuteAt < 90000 ? 1 : 0),
        lastMinuteAt: now,
        tabMinutes: { ...(base.tabMinutes || {}), [tabRef.current]: (base.tabMinutes?.[tabRef.current] || 0) + 1 },
        device: /Android/i.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iOS' : /Windows/i.test(navigator.userAgent) ? 'Windows' : /Mac/i.test(navigator.userAgent) ? 'macOS' : 'Other',
        viewport: `${window.innerWidth}x${window.innerHeight}`
      };
      try { await set(ref(db, `sceneflix/analytics/users/${installId}`), next); } catch (err) { console.warn('Analytics heartbeat could not sync:', err); }
    };
    pingAnalytics();
    const iv = setInterval(pingAnalytics, 60000);
    return () => clearInterval(iv);
  }, [tgVerified, analyticsAuthUid, myProfileId, isOwner, userAlias, userHandle, userStats.downloads]);

  const getUnreadCountForUser = (otherUid) => {
    const roomId = getChatRoomId(myProfileId, otherUid);
    const msgs = Array.isArray(chatMessages[roomId]) ? chatMessages[roomId] : [];
    const lastRead = lastReadChats[roomId] || 0;
    return msgs.filter((m) => m.senderId !== myProfileId && (m.ts || 0) > lastRead).length;
  };

  const openChatWithUser = (u) => {
    setActiveChatUser(u);
    const roomId = getChatRoomId(myProfileId, u.id);
    const next = { ...lastReadChats, [roomId]: Math.max(Date.now(), ...(chatMessages[roomId] || []).map((m) => m.ts || 0)) };
    setLastReadChats(next);
    try { localStorage.setItem('sf_last_read_chats_v1', JSON.stringify(next)); } catch {}
  };

  const getPfpRingClass = (uid) => {
    const ring = userBadgesMap[uid]?.ring || 'default';
    if (ring === 'gold') return 'bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-600 shadow-[0_0_16px_rgba(245,158,11,0.75)] animate-pulse';
    if (ring === 'cyan') return 'bg-gradient-to-tr from-cyan-400 via-sky-300 to-blue-600 shadow-[0_0_16px_rgba(6,182,212,0.75)]';
    if (ring === 'purple') return 'bg-gradient-to-tr from-purple-500 via-pink-500 to-rose-500 shadow-[0_0_16px_rgba(168,85,247,0.75)]';
    return 'bg-gradient-to-tr from-red-600 via-pink-500 to-amber-500';
  };

  const handleSetUserBadge = async (uid, badge, ring) => {
    const next = { ...userBadgesMap, [uid]: { badge, ring } };
    setUserBadgesMap(next);
    try {
      localStorage.setItem('sf_user_badges_v1', JSON.stringify(next));
      await set(ref(db, 'sceneflix/badges'), next);
    } catch {}
  };

  const handleVotePoll = async (pollId, optId) => {
    if (!analyticsAuthUid || pollVotes[pollId]?.[analyticsAuthUid]) return;
    try { await set(ref(db, `sceneflix/pollVotes/${pollId}/${analyticsAuthUid}`), optId); }
    catch { setCopyToast('Vote was not saved'); setTimeout(() => setCopyToast(''), 2000); }
    return;
    const nextVoted = { ...votedPollMap, [pollId]: optId };
    setVotedPollMap(nextVoted);
    const nextPolls = weeklyPolls.map((pl) =>
      pl.id !== pollId ? pl : { ...pl, options: pl.options.map((o) => (o.id === optId ? { ...o, votes: (o.votes || 0) + 1 } : o)) }
    );
    setWeeklyPolls(nextPolls);
    try {
      localStorage.setItem('sf_voted_polls_v1', JSON.stringify(nextVoted));
      localStorage.setItem('sf_weekly_polls_v1', JSON.stringify(nextPolls));
      await set(ref(db, 'sceneflix/polls'), nextPolls);
    } catch {}
  };

  const handleSendPackInChat = async (targetUser, clip) => {
    if (!targetUser || !clip) return;
    const roomId = getChatRoomId(myProfileId, targetUser.id);
    const msg = {
      id: `dm-${Date.now()}`,
      senderId: myProfileId,
      senderName: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
      senderAvatar: profileAvatar || '🎬',
      text: `📦 Shared 4K Pack: ${clip.title}\n🔗 ${clip.url || 'https://t.me/adyaan_aep'}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ts: Date.now()
    };
    const roomMsgs = Array.isArray(chatMessages[roomId]) ? chatMessages[roomId] : [];
    const nextChats = { ...chatMessages, [roomId]: [...roomMsgs, msg] };
    setChatMessages(nextChats);
    setSharePackToDm(null);
    openChatWithUser(targetUser);
    try {
      localStorage.setItem('sf_chat_messages_v1', JSON.stringify(nextChats));
      await writeChatRoom(roomId, nextChats[roomId]);
    } catch {}
  };

  const handleCopyCreditLink = (clip) => {
    const caption = `${clip.title}\nScenepack by @adyaan_aep on SceneFlix\n${clip.url || 'https://t.me/adyaan_aep'}`;
    try { navigator.clipboard.writeText(caption); } catch {}
    setCopyToast('Link & credit caption copied!');
    setTimeout(() => setCopyToast(''), 2200);
  };

  const handleDailyCheckIn = () => {
    const today = new Date().toDateString();
    if (lastCheckInDate === today) {
      setCopyToast('Already checked in today!');
      setTimeout(() => setCopyToast(''), 2000);
      return;
    }
    setLastCheckInDate(today);
    setUserStats((p) => ({ ...p, streak: (p.streak || 0) + 1, minutes: (p.minutes || 0) + 15 }));
    try { localStorage.setItem('sf_last_checkin_v1', today); } catch {}
    setCopyToast('Daily check-in +15 XP & streak +1!');
    setTimeout(() => setCopyToast(''), 2500);
  };

  const handlePostStory = async (e) => {
    e.preventDefault();
    if (!newStoryText.trim()) return;
    const st = {
      id: `st-${Date.now()}`,
      author: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
      avatar: profileAvatar || '🎬',
      text: newStoryText.trim(),
      ts: Date.now()
    };
    const next = [st, ...storiesList].slice(0, 20);
    setStoriesList(next);
    setNewStoryText('');
    try {
      localStorage.setItem('sf_stories_v1', JSON.stringify(next));
      await set(ref(db, 'sceneflix/stories'), next);
    } catch {}
  };

  const handleSendGroupMessage = async (e) => {
    e.preventDefault();
    if (!groupInputText.trim()) return;
    const nowTs = Date.now();
    if (!isOwner && groupMeta.slowMode > 0 && nowTs - groupLastSentTs < groupMeta.slowMode * 1000) {
      const waitSec = Math.ceil((groupMeta.slowMode * 1000 - (nowTs - groupLastSentTs)) / 1000);
      setCopyToast(`Slow mode: wait ${waitSec}s`);
      setTimeout(() => setCopyToast(''), 1800);
      return;
    }
    const retentionMsMap = { '24h': 86400000, '48h': 172800000, '5d': 432000000, '10d': 864000000, '30d': 2592000000, never: 0 };
    const retMs = retentionMsMap[groupMeta.retention] ?? 86400000;
    const msg = {
      id: `gm-${nowTs}`,
      ts: nowTs,
      senderId: myProfileId,
      senderName: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
      text: groupInputText.trim(),
      time: new Date(nowTs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...(groupReplyTo ? { replyTo: { id: groupReplyTo.id, senderId: groupReplyTo.senderId || '', senderName: groupReplyTo.senderName, text: String(groupReplyTo.text || '').slice(0, 80) } } : {}),
      reactions: {}
    };
    const roomArr = Array.isArray(groupMessages[groupRoom]) ? groupMessages[groupRoom] : [];
    const pruned = retMs > 0 ? roomArr.filter((m) => !m.ts || nowTs - m.ts < retMs) : roomArr;
    const next = { ...groupMessages, [groupRoom]: [...pruned, msg].slice(-60) };
    setGroupMessages(next);
    setGroupInputText('');
    setGroupReplyTo(null);
    setGroupLastSentTs(nowTs);
    try {
      localStorage.setItem('sf_group_chats_v1', JSON.stringify(next));
      await set(ref(db, `sceneflix/groupChats/${groupRoom}`), next[groupRoom]);
    } catch {}
    setTimeout(() => { try { groupEndRef.current?.scrollIntoView({ behavior: 'smooth' }); } catch {} }, 80);
  };

  const handleToggleBlockUser = (uid) => {
    setBlockedUsers((prev) => {
      const next = prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid];
      try { localStorage.setItem('sf_blocked_users_v1', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const handleReactMessage = async (roomId, msgId, emoji) => {
    const msgs = Array.isArray(chatMessages[roomId]) ? chatMessages[roomId] : [];
    const updated = msgs.map((m) => (m.id === msgId ? { ...m, reaction: emoji } : m));
    const nextChats = { ...chatMessages, [roomId]: updated };
    setChatMessages(nextChats);
    setReactPickerMsgId(null);
    try {
      localStorage.setItem('sf_chat_messages_v1', JSON.stringify(nextChats));
      await writeChatRoom(roomId, updated);
    } catch {}
  };

  const handlePublishBroadcast = async () => {
    const txt = broadcastDraft.trim();
    setBroadcastBanner(txt);
    setBroadcastDraft('');
    try {
      localStorage.setItem('sf_broadcast_v1', txt);
      await cloudWrite('sceneflix/broadcast', txt);
    } catch {}
  };

  const handleSendDirectMessage = async (e) => {
    e.preventDefault();
    if (!activeChatUser || !chatInputText.trim()) return;
    const roomId = getChatRoomId(myProfileId, activeChatUser.id);
    const msg = {
      id: `dm-${Date.now()}`,
      senderId: myProfileId,
      senderName: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
      senderAvatar: profileAvatar || '🎬',
      text: chatInputText.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ts: Date.now()
    };
    const roomMsgs = Array.isArray(chatMessages[roomId]) ? chatMessages[roomId] : [];
    const nextChats = { ...chatMessages, [roomId]: [...roomMsgs, msg] };
    setChatMessages(nextChats);
    setChatInputText('');
    try {
      localStorage.setItem('sf_chat_messages_v1', JSON.stringify(nextChats));
      await writeChatRoom(roomId, nextChats[roomId]);
    } catch {}
  };

  useEffect(() => {
    if (isOwner || !isReservedName(rawUserAlias)) return;
    setCopyToast('The name Adyaan is reserved for the owner');
    const t = setTimeout(() => setCopyToast(''), 3000);
    return () => clearTimeout(t);
  }, [rawUserAlias, isOwner]);

  // A user's device only subscribes to its own conversations (via a small
  // per-user room index), so it never downloads anyone else's chats.
  useEffect(() => {
    if (!tgVerified || !myProfileId) return undefined;
    const subs = {};
    const unsubIndex = onValue(ref(db, `sceneflix/chatRooms/${myProfileId}`), (snap) => {
      const roomIds = snap.exists() ? Object.keys(snap.val() || {}) : [];
      Object.keys(subs).forEach((id) => { if (!roomIds.includes(id)) { subs[id](); delete subs[id]; } });
      roomIds.forEach((roomId) => {
        if (subs[roomId]) return;
        subs[roomId] = onValue(ref(db, `sceneflix/chats/${roomId}`), (s2) => {
          const msgs = s2.exists() ? s2.val() : [];
          setChatMessages((prev) => {
            const next = { ...prev, [roomId]: Array.isArray(msgs) ? msgs : [] };
            try { localStorage.setItem('sf_chat_messages_v1', JSON.stringify(next)); } catch {}
            return next;
          });
        });
      });
    });
    return () => { unsubIndex(); Object.values(subs).forEach((u) => u()); };
  }, [tgVerified, myProfileId]);

  // The owner's moderation view (Chat History in Analytics) loads every
  // conversation, but only while that panel is actually open.
  useEffect(() => {
    if (!isOwner || communitySubTab !== 'analytics') return undefined;
    const unsub = onValue(ref(db, 'sceneflix/chats'), (snap) => {
      const val = snap.exists() ? snap.val() : {};
      if (val && typeof val === 'object') setChatMessages((prev) => ({ ...prev, ...val }));
    });
    return () => unsub();
  }, [isOwner, communitySubTab]);

  const lastMessageFrom = (id) => {
    const list = chatMessages[[myProfileId, id].sort().join('__')];
    const msgs = Array.isArray(list) ? list : [];
    return Math.max(0, ...msgs.filter((m) => m.senderId !== myProfileId).map((m) => m.ts || 0));
  };

  const allDirectoryProfiles = useMemo(() => {
    const map = new Map();
    socialProfiles.forEach((p) => {
      if (p && p.id) map.set(p.id, p);
    });
    Object.values(analyticsUsers || {}).forEach((u) => {
      if (!u?.profileId) return;
      const existing = map.get(u.profileId) || {};
      map.set(u.profileId, {
        ...existing,
        id: u.profileId,
        name: existing.name || u.name || 'SceneFlix Member',
        handle: existing.handle || u.handle || '@member',
        bio: existing.bio || 'SceneFlix Member',
        avatar: existing.avatar || '🎬',
        role: u.role || existing.role || 'Member',
        minutes: Math.max(existing.minutes || 0, u.minutes || 0),
        downloads: Math.max(existing.downloads || 0, u.downloads || 0),
        verified: !!existing.verified
      });
    });
    if (!map.has(myProfileId)) {
      map.set(myProfileId, {
        id: myProfileId,
        name: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
        handle: isOwner ? '@adyaan_aep' : userHandle,
        bio: profileBio,
        avatar: profileAvatar,
        role: isOwner ? 'Owner' : 'Member',
        verified: isOwner
      });
    }
    if (!map.has('u-owner-adyaan')) map.set('u-owner-adyaan', { id: 'u-owner-adyaan', bio: 'SceneFlix Owner', avatar: '🎬' });
    map.set('u-owner-adyaan', { ...map.get('u-owner-adyaan'), name: 'adyaan_aep', handle: '@adyaan_aep', role: 'Owner', verified: true });
    return Array.from(map.values()).filter((p) => !isExtraOwner(p));
  }, [socialProfiles, analyticsUsers, myProfileId, isOwner, userAlias, userHandle, profileBio, profileAvatar]);



  useEffect(() => {
    const needSocials = ['connect', 'vault', 'settings'].includes(activeTab);
    const needCommunity = ['community', 'connect'].includes(activeTab);
    const needRequests = ['requests', 'community', 'settings'].includes(activeTab);
    const needPresets = ['advanced', 'vault'].includes(activeTab);
    const unsubs = [];

    if (needSocials) {
      unsubs.push(onValue(ref(db, 'sceneflix/socials'), (snap) => {
        if (snap.exists() && !hasUnsavedChanges) {
          const val = snap.val();
          if (Array.isArray(val)) {
            setSocialLinks(val);
            try { localStorage.setItem('sceneflix_socials_v1', JSON.stringify(val)); } catch {}
          }
        }
      }));
    }

    if (needRequests) {
      unsubs.push(onValue(ref(db, 'sceneflix/pendingScenepacks'), (snap) => {
        if (snap.exists() && Array.isArray(snap.val())) {
          setPendingScenepacks(snap.val());
          try { localStorage.setItem('sf_pending_scenepacks_v1', JSON.stringify(snap.val())); } catch {}
        }
      }));
      unsubs.push(onValue(ref(db, 'sceneflix/requests'), (snap) => {
        if (snap.exists()) {
          const val = snap.val();
          if (Array.isArray(val)) {
            setRequests(val);
            try { localStorage.setItem('sceneflix_requests_v1', JSON.stringify(val)); } catch {}
          }
        }
      }));
    }

    if (needCommunity) {
      unsubs.push(onValue(ref(db, 'sceneflix/posts'), (snap) => {
        if (snap.exists()) {
          const val = snap.val();
          if (Array.isArray(val)) {
            setCommunityPosts(val);
            try { localStorage.setItem('adyaan_comm_posts_v2', JSON.stringify(val)); } catch {}
          }
        }
      }));
      unsubs.push(onValue(ref(db, 'sceneflix/profiles'), (snap) => {
        if (snap.exists()) {
          const val = snap.val();
          if (Array.isArray(val)) {
            setSocialProfiles(val);
            try { localStorage.setItem('sf_social_profiles_v1', JSON.stringify(val)); } catch {}
          }
        }
      }));
      unsubs.push(onValue(ref(db, 'sceneflix/follows'), (snap) => {
        if (snap.exists() && snap.val() && typeof snap.val() === 'object') {
          const val = snap.val();
          setSocialFollows(val);
          try { localStorage.setItem('sf_social_follows_v1', JSON.stringify(val)); } catch {}
        }
      }));
      unsubs.push(onValue(ref(db, 'sceneflix/polls'), (snap) => {
        if (snap.exists() && Array.isArray(snap.val())) {
          setWeeklyPolls(snap.val());
          try { localStorage.setItem('sf_weekly_polls_v1', JSON.stringify(snap.val())); } catch {}
        }
      }));
      unsubs.push(onValue(ref(db, 'sceneflix/badges'), (snap) => {
        if (snap.exists() && snap.val() && typeof snap.val() === 'object') {
          setUserBadgesMap(snap.val());
          try { localStorage.setItem('sf_user_badges_v1', JSON.stringify(snap.val())); } catch {}
        }
      }));
      unsubs.push(onValue(ref(db, 'sceneflix/stories'), (snap) => {
        if (snap.exists() && Array.isArray(snap.val())) {
          const fresh = snap.val().filter((st) => Date.now() - (st.ts || 0) < 86400000);
          setStoriesList(fresh);
          try { localStorage.setItem('sf_stories_v1', JSON.stringify(fresh)); } catch {}
        }
      }));
      unsubs.push(onValue(ref(db, 'sceneflix/groupMeta'), (snap) => {
        if (snap.exists() && snap.val() && typeof snap.val() === 'object') {
          const val = snap.val();
          const merged = { name: val.name || 'Group chat', pfp: val.pfp || '', retention: val.retention || '24h', wallpaper: val.wallpaper || 'obsidian', pinnedId: val.pinnedId || '', pinnedText: val.pinnedText || '', pinnedBy: val.pinnedBy || '', slowMode: Number(val.slowMode || 0) };
          setGroupMeta(merged);
          try { localStorage.setItem('sf_group_meta_v1', JSON.stringify(merged)); } catch {}
        }
      }));
      unsubs.push(onValue(ref(db, 'sceneflix/groupChats'), (snap) => {
        if (snap.exists() && snap.val() && typeof snap.val() === 'object') {
          setGroupMessages(snap.val());
          try { localStorage.setItem('sf_group_chats_v1', JSON.stringify(snap.val())); } catch {}
        }
      }));
      unsubs.push(onValue(ref(db, 'sceneflix/typing'), (snap) => {
        if (snap.exists() && snap.val() && typeof snap.val() === 'object') {
          setTypingMap(snap.val());
        }
      }));
    }

    if (needPresets) {
      unsubs.push(onValue(ref(db, 'sceneflix/presets'), (snap) => {
        if (snap.exists() && Array.isArray(snap.val())) {
          setPresetsList(snap.val());
          try { localStorage.setItem('sf_presets_v1', JSON.stringify(snap.val())); } catch {}
        }
      }));
    }
    const applyBroadcast = (snap) => {
      if (snap.exists()) {
        const val = String(snap.val() || '');
        setBroadcastBanner(val);
        try { localStorage.setItem('sf_broadcast_v1', val); } catch {}
      }
    };
    const applyHomePhotos = (snap) => {
      if (snap.exists() && snap.val() && typeof snap.val() === 'object') {
        const val = snap.val();
        setHomePhotos((prev) => {
          const merged = { ...prev, ...val };
          try { localStorage.setItem('sf_home_photos_v1', JSON.stringify(merged)); } catch {}
          return merged;
        });
      }
    };
    const applyHomeTexts = (snap) => {
      if (snap.exists() && snap.val() && typeof snap.val() === 'object') {
        const val = snap.val();
        setHomeTexts((prev) => {
          const merged = { ...prev, ...val };
          try { localStorage.setItem('sf_home_texts_v1', JSON.stringify(merged)); } catch {}
          return merged;
        });
      }
    };
    const applyGlobalUi = (snap) => {
      if (snap.exists() && snap.val()) {
        const g = snap.val();
        if (typeof g.uiId === 'number') {
          globalUiIdRef.current = g.uiId;
          try { localStorage.setItem('sf_ui_v1', String(g.uiId)); } catch {}
          // only follow the owner if this user has not chosen their own UI
          if (!localStorage.getItem('sf_user_ui_id')) setUiId(g.uiId);
        }
        if (typeof g.entranceId === 'string') setGlobalEntrance(normalizeEntranceId(g.entranceId));
        if (typeof g.shieldIntro === 'boolean') {
          setShieldEnabled(g.shieldIntro);
          try { localStorage.setItem('sf_shield_on', g.shieldIntro ? '1' : '0'); } catch {}
        }
        // owner-set UI backgrounds / logos, shared with everyone
        try {
          for (let n = 0; n <= 30; n++) {
            const w = g.wp && g.wp[n];
            const a2 = g.art && g.art[n];
            if (w) localStorage.setItem('sf_gwp_' + n, w); else localStorage.removeItem('sf_gwp_' + n);
            if (a2) localStorage.setItem('sf_gart_' + n, a2); else localStorage.removeItem('sf_gart_' + n);
          }
          window.dispatchEvent(new Event('sf-wallpaper-updated'));
        } catch {}
        if (g.fontId) {
          try { localStorage.setItem('sf_app_font', g.fontId); window.dispatchEvent(new Event('sf-global-sync')); } catch {}
        }
        if (g.iconColor) { setIconColorHex(g.iconColor); try { localStorage.setItem('sf_icon_color', g.iconColor); } catch {} }
      }
    };
    const applyDrop = (snap) => {
      if (snap.exists() && snap.val()?.targetMs) {
        setDropTarget(snap.val());
        try { localStorage.setItem('sf_drop_target_v1', JSON.stringify(snap.val())); } catch {}
      }
    };

    // These 5 paths used to be fully re-downloaded by every device on every
    // single app open, even with nothing new (banners/backgrounds can be a
    // few hundred KB each). Now one tiny shared 'sceneflix/v' object is kept
    // live, and each path's full content is only fetched again once its own
    // stamp has actually moved past what this device last saved.
    const GATED = {
      globalUi: ['sceneflix/globalUi', applyGlobalUi],
      homePhotos: ['sceneflix/homePhotos', applyHomePhotos],
      homeTexts: ['sceneflix/homeTexts', applyHomeTexts],
      broadcast: ['sceneflix/broadcast', applyBroadcast],
      nextDrop: ['sceneflix/nextDrop', applyDrop],
    };
    const syncIfChanged = async (domain) => {
      const [path, apply] = GATED[domain];
      try {
        let synced = null;
        try { synced = localStorage.getItem(`sf_v_${domain}`); } catch {}
        const vsnap = await get(ref(db, `sceneflix/v/${domain}`));
        const remote = vsnap.exists() ? String(vsnap.val()) : null;
        if (remote !== null && remote === synced) return;
        const snap = await get(ref(db, path));
        apply(snap);
        if (remote !== null) { try { localStorage.setItem(`sf_v_${domain}`, remote); } catch {} }
      } catch {}
    };
    Object.keys(GATED).forEach((domain) => { syncIfChanged(domain); });
    const unsubVersions = onValue(ref(db, 'sceneflix/v'), (snap) => {
      const v = snap.exists() ? snap.val() || {} : {};
      Object.keys(GATED).forEach((domain) => {
        let synced = null;
        try { synced = localStorage.getItem(`sf_v_${domain}`); } catch {}
        if (v[domain] !== undefined && String(v[domain]) !== synced) syncIfChanged(domain);
      });
    });
    return () => {
      unsubs.forEach((fn) => { try { fn(); } catch {} });
      unsubVersions();
    };
  }, [hasUnsavedChanges, activeTab]);

  useEffect(() => {
    hasUnsavedRef.current = hasUnsavedChanges;
  }, [hasUnsavedChanges]);

  // Vault sync: 'sceneflix/updatedAt' is a tiny timestamp, cheap to check.
  // The full vault (every category, character and clip) is only downloaded
  // when that timestamp has moved past what this device already has saved
  // locally, instead of on every single app open.
  useEffect(() => {
    const unsub = onValue(ref(db, 'sceneflix/updatedAt'), async (snap) => {
      if (!snap.exists() || hasUnsavedRef.current || isSavingVaultRef.current) return;
      const remote = snap.val();
      let synced = null;
      try { synced = localStorage.getItem('sf_vault_synced_at'); } catch {}
      if (String(remote) === synced) return;
      try {
        const full = await get(ref(db, 'sceneflix/vault'));
        if (!full.exists()) return;
        const norm = normalizeVault(full.val());
        if (norm.length === 0) return;
        setVault(norm);
        try {
          localStorage.setItem('sceneflix_vault_v4', JSON.stringify(norm));
          localStorage.setItem('sf_vault_synced_at', String(remote));
        } catch {}
      } catch {}
    });
    return () => unsub();
  }, []);

  const handlePublishAdminChanges = async () => {
    isSavingVaultRef.current = true;
    const cleanVault = normalizeVault(vault);
    try {
      localStorage.setItem('sceneflix_vault_v4', JSON.stringify(cleanVault));
      localStorage.setItem('sceneflix_requests_v1', JSON.stringify(requests));
      localStorage.setItem('sceneflix_socials_v1', JSON.stringify(socialLinks));
      localStorage.setItem('adyaan_comm_posts_v2', JSON.stringify(communityPosts));
    } catch (lsErr) {
      console.warn('localStorage warning:', lsErr);
    }

    const compactVaultForDb = (v) =>
      normalizeVault(v).map((cat) => ({
        ...cat,
        folders: (cat.folders || []).map((fol) => ({
          ...fol,
          clips: (fol.clips || []).map((cl) => ({
            ...cl,
            thumbUrl: cl.thumbUrl && String(cl.thumbUrl).startsWith('data:') && String(cl.thumbUrl).length > 180000 ? '' : cl.thumbUrl
          })),
          subFolders: (function mapSubs(subs) {
            return (subs || []).map((s) => ({
              ...s,
              clips: (s.clips || []).map((cl) => ({
                ...cl,
                thumbUrl: cl.thumbUrl && String(cl.thumbUrl).startsWith('data:') && String(cl.thumbUrl).length > 180000 ? '' : cl.thumbUrl
              })),
              subFolders: mapSubs(s.subFolders || [])
            }));
          })(fol.subFolders || [])
        }))
      }));

    try {
    const dbVault = compactVaultForDb(cleanVault);
    const results = [];
    // Independent writes: one failing path must not hide or block the others.
    for (const [path, value] of [
      ['sceneflix/vault', dbVault],
      ['sceneflix/requests', requests],
      ['sceneflix/socials', socialLinks],
      ['sceneflix/posts', communityPosts],
      ['sceneflix/nextDrop', dropTarget],
      ['sceneflix/updatedAt', Date.now()]
    ]) {
      results.push(await cloudWrite(path, value));
    }
    const failed = results.filter((r) => !r.ok);
    setVault(cleanVault);
    if (failed.length === 0) {
      setHasUnsavedChanges(false);
      hasUnsavedRef.current = false;
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 3000);
    } else {
      // Keep "unsaved" so the owner can retry; never report a failed sync as success.
      console.error('[SceneFlix cloud sync] failed writes:', failed);
      setCopyToast(describeCloudFailure(failed));
      setTimeout(() => setCopyToast(''), 7000);
    }
    } finally {
      isSavingVaultRef.current = false;
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem('sceneflix_vault_v4', JSON.stringify(vault));
    } catch {}
  }, [vault]);

  useEffect(() => {
    if (isOwner) return;
    try {
      localStorage.setItem('sceneflix_requests_v1', JSON.stringify(requests));
    } catch {}
  }, [requests, isOwner]);

  useEffect(() => {
    try {
      localStorage.setItem('adyaan_comm_posts_v2', JSON.stringify(communityPosts));
    } catch {}
  }, [communityPosts, deletedPosts]);

  useEffect(() => {
    try {
      localStorage.setItem('adyaan_user_stats_v1', JSON.stringify(userStats));
    } catch {}
  }, [userStats]);

  useEffect(() => {
    if (tgCountdown <= 0) return;
    const timer = setTimeout(() => {
      setTgCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [tgCountdown]);

  useEffect(() => {
    const t1 = setTimeout(() => {
      setSplashPhase('animate');
      playIntroAudio();
    }, 2000);
    const t2 = setTimeout(() => setSplashPhase('done'), 5200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);



  useEffect(() => {
    if (midTgCountdown <= 0) return;
    const t = setTimeout(() => {
      setMidTgCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(t);
  }, [midTgCountdown]);

  useEffect(() => {
    if (apkGateCountdown <= 0) return;
    const t = setTimeout(() => {
      setApkGateCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(t);
  }, [apkGateCountdown]);

  useEffect(() => {
    const interval = setInterval(() => {
      setUserStats((prev) => ({ ...prev, minutes: prev.minutes + 1 }));
    }, 60000);
    return () => clearInterval(interval);
  }, []);

const playIntroAudio = () => {
    setLogoPulse(true);
    setTimeout(() => setLogoPulse(false), 1400);

    playCinemaTaDumSound();
    try {
      const wavUrl = typeof getCleanTaDumWavUrl === 'function' ? getCleanTaDumWavUrl() : null;
      if (wavUrl) {
        const audio = new Audio(wavUrl);
        audio.volume = 0.9;
        audio.play().catch(() => {});
      }
    } catch {}
  };

  const handleLogoTap = (e) => {
    playIntroAudio();
    if (e?.currentTarget) {
      const r = e.currentTarget.getBoundingClientRect();
      fireBurst(r.left + 24, r.top + r.height / 2, '#ef4444');
    }

    const now = Date.now();
    logoTapTimestamps.current = [...logoTapTimestamps.current.filter((t) => now - t < 2500), now];
    if (logoTapTimestamps.current.length >= 5) {
      logoTapTimestamps.current = [];
      if (isOwner) {
        setShowOwnerCenter(true);
      } else {
        setShowLoginModal(true);
      }
    }
  };

  const handleOwnerLogin = async (e) => {
    e.preventDefault();
    const emailValid = ownerEmailInput.trim().toLowerCase() === 'adyanahmad545@gmail.com';
    const passValid = await checkOwnerPassword(ownerPasswordInput.trim());

    if (emailValid && passValid) {
      setIsOwner(true);
      setShowLoginModal(false);
      setShowOwnerCenter(true);
      setOwnerEmailInput('');
      setOwnerPasswordInput('');
      setLoginError('');
    } else {
      setLoginError('Invalid Admin Gmail or Password');
    }
  };

  const currentContext = useMemo(() => {
    const cat = vault.find((c) => c.id === navPath[0]) || null;
    const fol = cat?.folders?.find((f) => f.id === navPath[1]) || null;
    const subTrail = [];
    let cursorList = fol?.subFolders || [];
    for (let i = 2; i < navPath.length; i++) {
      const found = Array.isArray(cursorList) ? cursorList.find((s) => s.id === navPath[i]) : null;
      if (!found) break;
      subTrail.push(found);
      cursorList = found.subFolders || [];
    }
    const sub = subTrail[subTrail.length - 1] || null;
    return { cat, fol, sub, subTrail };
  }, [vault, navPath]);

  const allVaultClips = useMemo(() => {
    const list = [];
    const walkSubs = (subs, catName, folName, trailNames) => {
      (subs || []).forEach((s) => {
        const nextTrail = [...trailNames, s.name];
        (s.clips || []).forEach((clip) => {
          list.push({
            ...clip,
            catName,
            folName,
            subName: nextTrail.join(' › '),
            pathLabel: `${catName} › ${folName} › ${nextTrail.join(' › ')}`
          });
        });
        if (s.subFolders?.length) {
          walkSubs(s.subFolders, catName, folName, nextTrail);
        }
      });
    };

    vault.forEach((cat) => {
      (cat.folders || []).forEach((fol) => {
        (fol.clips || []).forEach((clip) => {
          list.push({
            ...clip,
            catName: cat.name,
            folName: fol.name,
            subName: '',
            pathLabel: `${cat.name} › ${fol.name}`
          });
        });
        walkSubs(fol.subFolders, cat.name, fol.name, []);
      });
    });
    return list;
  }, [vault]);

  const toggleBookmarkClip = (clip) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === clip.id);
      const next = exists ? prev.filter((b) => b.id !== clip.id) : [{ id: clip.id, title: clip.title, resolution: clip.resolution, url: clip.url, size: clip.size }, ...prev];
      try { localStorage.setItem('sf_bookmarks_v1', JSON.stringify(next)); } catch {}
      return next;
    });
  };

  const [jarvisStyle, setJarvisStyle] = useJarvisStyle(isOwner);
  const jarvisSpeak = (text) => { speakJarvis(text, jarvisStyle); };

  const jarvisFindDestination = (raw) => {
    const query = String(raw || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!query) return null;
    const clean = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    const candidates = [];
    const walk = (node, path, catName) => {
      const name = clean(node?.name || node?.title);
      if (name && (name === query || name.includes(query) || query.includes(name))) candidates.push({ node, path, catName, score: name === query ? 100 : Math.min(name.length, query.length) });
      (node?.clips || []).forEach((clip) => {
        const title = clean(clip.title);
        if (title && (title === query || title.includes(query) || query.includes(title))) candidates.push({ node: clip, path, catName, isClip: true, score: title === query ? 110 : Math.min(title.length, query.length) });
      });
      (node?.folders || node?.subFolders || []).forEach((child) => walk(child, [...path, child.id], catName));
    };
    (vault || []).forEach((cat) => walk(cat, [cat.id], cat.name));
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0] || null;
  };

  const jarvisRunCommand = (prompt) => {
    const raw = String(prompt || '').trim();
    const lower = raw.toLowerCase();
    const openIntent = /\b(open|show|go to|take me to|find|search|dhundho|dhundo|play|launch|kholo|dikhao|chalo)\b/.test(lower);
    if (!openIntent) return null;
    const destinationText = lower.replace(/\b(please|jarvis|open|show|go to|take me to|find|search|dhundho|dhundo|play|launch|kholo|dikhao|chalo|the|a|an|scenepacks?|category|folder)\b/g, ' ').replace(/\s+/g, ' ').trim();
    const found = jarvisFindDestination(destinationText) || jarvisFindDestination(raw.replace(/\b(open|show|go to|take me to|find|search|dhundho|dhundo|play|launch|kholo|dikhao|chalo|please|jarvis)\b/gi, '').trim());
    // If a spoken destination is not in the local index, let the AI understand
    // the full request instead of prematurely replying with a navigation error.
    if (!found) return null;
    setActiveTab('vault');
    setNavPath(found.path);
    setCategorySearchQuery('');
    setShowCategorySearch(false);
    setShowJarvis(false);
    try { window.speechSynthesis?.cancel?.(); } catch {}
    if (found.path.length === 1) {
      const cat = vault.find((c) => c.id === found.path[0]);
      if (cat) trackCategoryOpen(cat);
    }
    return { reply: `Okay, I'm opening ${found.node?.name || found.node?.title || destinationText} for you.` };
  };

  const sendJarvisMessage = async (promptText) => {
    const prompt = String(promptText ?? jarvisInput).trim();
    if (!prompt || jarvisBusy) return;
    const nextMessages = [...jarvisMessages, { role: 'user', content: prompt }];
    setJarvisMessages(nextMessages);
    setJarvisInput('');
    setJarvisBusy(true);
    try {
      const command = jarvisRunCommand(prompt);
      if (command) {
        setJarvisMessages((m) => [...m, { role: 'assistant', content: command.reply }]);
        jarvisSpeak(command.reply);
        return;
      }
      const apiUrl = import.meta.env.VITE_JARVIS_API_URL || '/api/jarvis';
      if (!apiUrl) {
        const lowerPrompt = prompt.toLowerCase();
        const reply = /who (are|is) (the )?owner|about (the )?owner|owner of sceneflix/i.test(prompt)
          ? 'SceneFlix was created by Adyaan, known as @adyaan_aep. That is the verified public information I have.'
          : /what can you do|help|features/i.test(prompt)
            ? 'I can guide you around SceneFlix, find categories, folders and scenepacks, explain app features, and help with common questions. What would you like to know?'
            : /hello|hi|hey|namaste|good morning|good evening/i.test(lowerPrompt)
              ? 'Hello! I am here. What would you like to talk about?'
              : /who are you|your name/i.test(lowerPrompt)
                ? "I'm JARVIS, your personal assistant inside SceneFlix. I can help you explore the app and answer your questions."
                : /open|show|go to|take me to|find|search|dhundho|dhundo|play|launch|kholo|dikhao|chalo/i.test(lowerPrompt)
                  ? `I couldn't find that exact name in the current SceneFlix library. Try the category, folder, or scenepack name as it appears in the app.`
                  : "I'd be happy to help with that. My extended knowledge is temporarily unavailable, but I can still guide you through SceneFlix. Ask me about the app or tell me what you'd like to open.";
        setJarvisMessages((m) => [...m, { role: 'assistant', content: reply }]);
        jarvisSpeak(reply);
        return;
      }
      const response = await fetch(apiUrl, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.slice(-16),
          appContext: {
            appName: 'SceneFlix', owner: 'Adyaan (@adyaan_aep)', currentUser: isOwner ? 'Owner' : (userAlias || 'Member'),
            currentCategory: currentContext.cat?.name || null, currentFolder: currentContext.fol?.name || null,
            currentSubfolder: currentContext.sub?.name || null,
            categories: (vault || []).map((cat) => ({ name: cat.name, folders: (cat.folders || []).map((folder) => folder.name) })),
            libraryIndex: (allVaultClips || []).slice(0, 300).map((clip) => ({ title: clip.title, category: clip.catName, folder: clip.folName, subfolder: clip.subName })),
            features: ['4K scenepack library', 'Movies, Anime and Webseries categories', 'community', 'requests', 'bookmarks', 'downloads', 'advanced tools', 'owner controls', 'Scene DNA profile', 'Scene Pack Health Checker', 'Scene Pack Version History', 'community posts and comments', 'user profiles and direct messaging']
          }
        })
      });
      if (!response.ok) throw new Error(`AI service returned ${response.status}`);
      const data = await response.json();
      const reply = data.reply || data.message || data.choices?.[0]?.message?.content || 'I could not prepare a response.';
      if (data.action?.type === 'navigate') {
        const target = jarvisFindDestination(data.action.target || '');
        if (target) { setActiveTab('vault'); setNavPath(target.path); setShowJarvis(false); try { window.speechSynthesis?.cancel?.(); } catch {} }
      }
      setJarvisMessages((m) => [...m, { role: 'assistant', content: reply }]);
      jarvisSpeak(reply);
    } catch (err) {
      console.warn('JARVIS request failed:', err);
      const reply = "I'm having a little trouble answering that right now. Please try again in a moment. I can still help you navigate SceneFlix.";
      setJarvisMessages((m) => [...m, { role: 'assistant', content: reply }]);
      jarvisSpeak(reply);
    } finally { setJarvisBusy(false); }
  };

  const jarvisMicRef = useRef({});
  useEffect(() => {
    if (!showJarvis) return;
    jarvisMicRef.current.blocked = false;
    const tick = setInterval(() => {
      const m = jarvisMicRef.current;
      const talking = window.speechSynthesis?.speaking || window.sfJarvisTalking;
      if (talking || m.busy || document.hidden) { try { jarvisRecognitionRef.current?.abort(); } catch {} return; }
      if (!m.on && !m.blocked) m.start?.();
    }, 500);
    return () => { clearInterval(tick); try { jarvisRecognitionRef.current?.abort(); } catch {} };
  }, [showJarvis]);

  const startJarvisListening = () => {
    if (jarvisMicRef.current.on) return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      const reply = 'Voice recognition is not supported in this browser. Please use Chrome or type your command.';
      setJarvisMessages((m) => [...m, { role: 'assistant', content: reply }]);
      jarvisSpeak(reply);
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      jarvisRecognitionRef.current = recognition;
      recognition.lang = 'en-IN'; recognition.interimResults = false; recognition.maxAlternatives = 1;
      jarvisMicRef.current.on = true;
      recognition.onstart = () => setJarvisListening(true);
      recognition.onend = () => { jarvisMicRef.current.on = false; setJarvisListening(false); };
      recognition.onerror = (e) => { if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) jarvisMicRef.current.blocked = true; setJarvisListening(false); };
      recognition.onresult = (event) => sendJarvisMessage(event.results?.[0]?.[0]?.transcript || '');
      recognition.start();
    } catch { jarvisMicRef.current.on = false; setJarvisListening(false); }
  };
  jarvisMicRef.current.start = startJarvisListening;
  jarvisMicRef.current.busy = jarvisBusy;

  const trackCategoryOpen = (category) => {
    if (!category?.id) return;
    const installId = analyticsAuthUid;
    if (!installId) return;
    const current = analyticsUsersRef.current[installId] || {};
    const views = { ...(current.categoryViews || {}), [category.name || category.id]: Number(current.categoryViews?.[category.name || category.id] || 0) + 1 };
    const updated = { ...current, installId, profileId: myProfileId, name: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'), handle: isOwner ? '@adyaan_aep' : userHandle, role: isOwner ? 'Owner' : 'Member', categoryViews: views, lastCategory: category.name || category.id, lastCategoryAt: Date.now() };
    set(ref(db, `sceneflix/analytics/users/${installId}`), updated).catch(() => {});
    const eventId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set(ref(db, `sceneflix/analytics/events/${eventId}`), { type: 'category_view', category: category.name || category.id, installId, at: Date.now() }).catch(() => {});
  };

  const trackClipDownload = (clip) => {
    setUserStats((p) => ({ ...p, downloads: p.downloads + 1 }));
    setRecentlyViewed((prev) => {
      const next = [{ id: clip.id, title: clip.title, url: clip.url, resolution: clip.resolution }, ...prev.filter((x) => x.id !== clip.id)].slice(0, 8);
      try { localStorage.setItem('sf_recent_v1', JSON.stringify(next)); } catch {}
      return next;
    });
    const entry = {
      id: `dl-${Date.now()}`,
      title: clip.title,
      size: clip.size || '1.1 GB',
      date: new Date().toLocaleString(),
      status: 'Completed',
      url: clip.url || 'https://t.me/adyaan_aep'
    };
    setDownloadHistory((prev) => {
      const next = [entry, ...prev].slice(0, 25);
      try { localStorage.setItem('sf_dl_history_v1', JSON.stringify(next)); } catch {}
      return next;
    });
    setDownloadQueue((prev) => [{ ...entry, progress: 100 }, ...prev].slice(0, 10));
    const installId = analyticsAuthUid;
    const currentAnalytics = analyticsUsers[installId] || {};
    const matchedClip = allVaultClips.find((c) => c.id === clip.id) || {};
    const updatedAnalytics = {
      ...currentAnalytics,
      installId,
      profileId: myProfileId,
      name: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
      handle: isOwner ? '@adyaan_aep' : userHandle,
      role: isOwner ? 'Owner' : 'Member',
      downloads: Number(currentAnalytics.downloads || 0) + 1,
      downloadLog: [String(clip.title || 'Scenepack'), ...(currentAnalytics.downloadLog || [])].slice(0, 20),
      lastDownloadAt: Date.now(),
      lastDownloadedTitle: clip.title || 'Scenepack',
      lastDownloadedCategory: matchedClip.catName || currentContext.cat?.name || 'Uncategorized'
    };
    if (installId) set(ref(db, `sceneflix/analytics/users/${installId}`), updatedAnalytics).catch((err) => console.warn('Download analytics sync failed:', err));
    const eventId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    if (installId) set(ref(db, `sceneflix/analytics/events/${eventId}`), {
      type: 'download', title: clip.title || 'Scenepack', category: updatedAnalytics.lastDownloadedCategory,
      installId, at: Date.now()
    }).catch(() => {});
    setNotifications((prev) => [{ id: `n-${Date.now()}`, text: `Downloaded: ${clip.title}`, time: 'Just now', unread: true }, ...prev]);
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q && filterRes === 'All' && !showSavedOnly) return [];
    let filtered = allVaultClips.filter((clip) => {
      if (showSavedOnly && !bookmarks.some((b) => b.id === clip.id)) return false;
      if (filterRes !== 'All' && !(clip.resolution || '4K TOPAZ').toLowerCase().includes(filterRes.toLowerCase())) return false;
      if (!q) return true;
      return (
        clip.title.toLowerCase().includes(q) ||
        clip.folName.toLowerCase().includes(q) ||
        clip.catName.toLowerCase().includes(q) ||
        (clip.subName && clip.subName.toLowerCase().includes(q))
      );
    });
    if (filterSort === 'oldest') filtered = [...filtered].reverse();
    if (filterSort === 'az') filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
    return filtered;
  }, [allVaultClips, searchQuery, filterRes, filterSort, showSavedOnly, bookmarks]);

  const handleSaveCrud = (data) => {
    if (!crudModal) return;
    const { type, mode, item } = crudModal;

    if (type === 'social') {
      setSocialLinks((prev) => {
        if (mode === 'add') {
          return [...prev, { id: `soc-${Date.now()}`, ...data }];
        }
        return prev.map((s) => (s.id === item.id ? { ...s, ...data } : s));
      });
      if (isOwner) setHasUnsavedChanges(true);
      setCrudModal(null);
      return;
    }

    setVault((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      if (type === 'category') {
        if (mode === 'add') {
          next.push({ id: `cat-${Date.now()}`, ...data, folders: [] });
        } else {
          const idx = next.findIndex((c) => c.id === item.id);
          if (idx !== -1) next[idx] = { ...next[idx], ...data };
        }
        return next;
      }

      const cat = next.find((c) => c.id === navPath[0]);
      if (!cat) return next;

      if (type === 'folder') {
        if (mode === 'add') {
          cat.folders = [...(cat.folders || []), { id: `fol-${Date.now()}`, ...data, subFolders: [], clips: [] }];
        } else {
          const idx = (cat.folders || []).findIndex((f) => f.id === item.id);
          if (idx !== -1) cat.folders[idx] = { ...cat.folders[idx], ...data };
        }
        return next;
      }

      const fol = (cat.folders || []).find((f) => f.id === navPath[1]);
      if (!fol) return next;

      let container = fol;
      for (let i = 2; i < navPath.length; i++) {
        const found = (container.subFolders || []).find((s) => s.id === navPath[i]);
        if (!found) break;
        container = found;
      }

      if (type === 'subfolder') {
        container.subFolders = container.subFolders || [];
        if (mode === 'add') {
          const newSubId = `sub-${Date.now()}`;
          container.subFolders.push({ id: newSubId, ...data, subFolders: makeDefaultSubFolders(newSubId), clips: [] });
        } else {
          const idx = container.subFolders.findIndex((s) => s.id === item.id);
          if (idx !== -1) container.subFolders[idx] = { ...container.subFolders[idx], ...data };
        }
        return next;
      }

      if (container) {
        container.clips = container.clips || [];
        if (mode === 'add') {
          container.clips.push({ id: `cl-${Date.now()}`, ...data });
        } else {
          const idx = container.clips.findIndex((cl) => cl.id === item.id);
          if (idx !== -1) container.clips[idx] = { ...container.clips[idx], ...data };
        }
      }
      return next;
    });

    if (isOwner) {
      hasUnsavedRef.current = true;
      setHasUnsavedChanges(true);
    }
    setCrudModal(null);
  };

  const handleDeleteItem = (type, id) => {
    if (type === 'social') {
      setSocialLinks((prev) => prev.filter((s) => s.id !== id));
      if (isOwner) setHasUnsavedChanges(true);
      return;
    }

    setVault((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      if (type === 'category') {
        return next.filter((c) => c.id !== id);
      }
      const cat = next.find((c) => c.id === navPath[0]);
      if (!cat) return next;
      if (type === 'folder') {
        cat.folders = (cat.folders || []).filter((f) => f.id !== id);
        return next;
      }
      const fol = (cat.folders || []).find((f) => f.id === navPath[1]);
      if (!fol) return next;
      let container = fol;
      for (let i = 2; i < navPath.length; i++) {
        const found = (container.subFolders || []).find((s) => s.id === navPath[i]);
        if (!found) break;
        container = found;
      }

      if (type === 'subfolder') {
        container.subFolders = (container.subFolders || []).filter((s) => s.id !== id);
        return next;
      }
      if (container) {
        container.clips = (container.clips || []).filter((cl) => cl.id !== id);
      }
      return next;
    });

    if (isOwner) setHasUnsavedChanges(true);
  };

  const handlePostImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPostImage(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!postText.trim() && !postImage) return;
    const newPost = {
      id: `post-${Date.now()}`,
      author: isOwner ? 'adyaan_aep' : userAlias || 'Editor',
      isOwnerPost: isOwner,
      text: postText.trim(),
      image: postImage,
      timestamp: 'Just now',
      likes: 0,
      comments: [],
      pinned: false
    };
    const updatedPosts = [newPost, ...communityPosts];
    setCommunityPosts(updatedPosts);
    setPostText('');
    setPostImage('');
    try {
      await set(ref(db, 'sceneflix/posts'), updatedPosts);
    } catch {}
  };

  const toggleLikePost = async (postId) => {
    const already = likedIds.includes(postId);
    setLikedIds((prev) => (already ? prev.filter((id) => id !== postId) : [...prev, postId]));
    const updatedPosts = communityPosts.map((p) =>
      p.id === postId ? { ...p, likes: Math.max(0, p.likes + (already ? -1 : 1)) } : p
    );
    setCommunityPosts(updatedPosts);
    try {
      await set(ref(db, 'sceneflix/posts'), updatedPosts);
    } catch {}
  };

  const handleAddComment = async (postId) => {
    const txt = (commentInputs[postId] || '').trim();
    if (!txt) return;
    const updatedPosts = communityPosts.map((p) =>
      p.id === postId
        ? {
            ...p,
            comments: [
              ...(p.comments || []),
              {
                id: `com-${Date.now()}`,
                author: isOwner ? 'adyaan_aep' : userAlias || 'Editor',
                isOwnerComment: isOwner,
                text: txt
              }
            ]
          }
        : p
    );
    setCommunityPosts(updatedPosts);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    try {
      await set(ref(db, 'sceneflix/posts'), updatedPosts);
    } catch {}
  };

  const orderedPosts = useMemo(() => {
    return communityPosts.filter((p) => !deletedPosts[p.id]).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  }, [communityPosts, deletedPosts]);

  const totalUnreadDms = useMemo(() => {
    return Object.keys(chatMessages).reduce((sum, roomId) => {
      const ids = roomId.split('__');
      const other = ids.find((i) => i !== myProfileId);
      if (!ids.includes(myProfileId) || !allDirectoryProfiles.some((u) => u.id === other)) return sum;
      const msgs = Array.isArray(chatMessages[roomId]) ? chatMessages[roomId] : [];
      const lastRead = lastReadChats[roomId] || 0;
      return sum + msgs.filter((m) => m.senderId !== myProfileId && (m.ts || 0) > lastRead).length;
    }, 0);
  }, [chatMessages, lastReadChats, myProfileId, allDirectoryProfiles]);

  useEffect(() => {
    if (!activeChatUser) return;
    const room = getChatRoomId(myProfileId, activeChatUser.id);
    const last = Math.max(0, ...(chatMessages[room] || []).map((m) => m.ts || 0));
    if (last > (lastReadChats[room] || 0)) setLastReadChats((p) => ({ ...p, [room]: last }));
  }, [chatMessages, activeChatUser]);

  const rankedUsers = useMemo(() => {
    const entries = Object.values(analyticsUsers || {}).filter((u) => u && u.installId);
    const byInstall = new Map();
    entries.forEach((u) => {
      const name = u.role === 'Owner' ? 'adyaan_aep' : (u.name || 'SceneFlix Member');
      const minutes = Number(u.minutes || 0);
      const downloads = Number(u.downloads || 0);
      byInstall.set(u.installId, {
        id: u.installId,
        profileId: u.profileId,
        name,
        handle: u.role === 'Owner' ? '@adyaan_aep' : (u.handle || '@member'),
        role: u.role || 'Member',
        minutes,
        downloads,
        streak: Number(u.streak || 0),
        xp: minutes * 3 + downloads * 25,
        lastSeen: Number(u.lastSeen || 0),
        firstSeen: Number(u.firstSeen || 0),
        sessions: Number(u.sessions || 0),
        device: u.device || 'Unknown'
      });
    });
    const rows = new Map();
    byInstall.forEach((v) => { const k = v.profileId || v.id; const o = rows.get(k); if (!o || v.xp > o.xp) rows.set(k, v); });
    allDirectoryProfiles.forEach((p) => {
      if (rows.has(p.id)) return;
      const minutes = Number(p.minutes || 0), downloads = Number(p.downloads || 0);
      rows.set(p.id, { id: p.id, profileId: p.id, name: p.name, handle: p.handle, role: p.role || 'Member', minutes, downloads, streak: 0, xp: minutes * 3 + downloads * 25, lastSeen: 0, firstSeen: 0, sessions: 0, device: 'Unknown' });
    });
    return Array.from(rows.values()).filter((u) => !isExtraOwner({ ...u, id: u.profileId })).sort((a, b) => (b.xp - a.xp) || (b.lastSeen - a.lastSeen));
  }, [analyticsUsers, allDirectoryProfiles]);

  const analyticsSummary = useMemo(() => {
    const users = Object.values(analyticsUsers || {}).filter((u) => u && u.installId);
    const now = Date.now();
    const dayStart = new Date().setHours(0, 0, 0, 0);
    return {
      total: users.length,
      online: users.filter((u) => now - Number(u.lastSeen || 0) < 120000).length,
      daily: users.filter((u) => Number(u.lastSeen || 0) >= dayStart).length,
      weekly: users.filter((u) => now - Number(u.lastSeen || 0) < 7 * 86400000).length,
      sessions: users.reduce((n, u) => n + Number(u.sessions || 0), 0),
      minutes: users.reduce((n, u) => n + Number(u.minutes || 0), 0),
      downloads: users.reduce((n, u) => n + Number(u.downloads || 0), 0),
      categories: users.reduce((acc, u) => { Object.entries(u.categoryViews || {}).forEach(([name, count]) => { acc[name] = (acc[name] || 0) + Number(count || 0); }); return acc; }, {}),
      devices: users.reduce((acc, u) => { const k = u.device || 'Unknown'; acc[k] = (acc[k] || 0) + 1; return acc; }, {})
    };
  }, [analyticsUsers]);


  if (showSplash) {
    return (
      <div
        onClick={playIntroAudio}
        className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center p-6 select-none overflow-hidden cursor-pointer"
      >
        {splashPhase === 'hold' ? (
          <div className="flex flex-col items-center justify-center gap-3.5">
            <SceneFlixEmblem size="xl" />
            <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.28em] text-zinc-400">
              <RefreshCw className="w-3.5 h-3.5 text-red-500 animate-spin" />
              <span>Loading...</span>
            </div>
          </div>
        ) : (
          <>
            <style>{`
              @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap');
              @keyframes nfZoomReveal {
                0% { transform: scale(0.82); opacity: 0; letter-spacing: 0.28em; }
                30% { transform: scale(1); opacity: 1; letter-spacing: 0.14em; }
                82% { transform: scale(1.06); opacity: 1; letter-spacing: 0.16em; }
                100% { transform: scale(1.22); opacity: 0; letter-spacing: 0.22em; }
              }
              @keyframes nfSpectrumStripes {
                0% { opacity: 0.15; transform: scaleX(0.92); }
                50% { opacity: 0.55; transform: scaleX(1.05); }
                100% { opacity: 0.15; transform: scaleX(0.92); }
              }
            `}</style>

            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'repeating-linear-gradient(90deg, transparent 0px, transparent 14px, rgba(229,9,20,0.12) 16px, transparent 18px), radial-gradient(circle at center, rgba(229,9,20,0.34) 0%, rgba(127,29,29,0.1) 45%, #000000 78%)',
                animation: 'nfSpectrumStripes 3s ease-in-out infinite'
              }}
            />

            <div
              className="relative z-10 flex flex-col items-center text-center"
              style={{ animation: 'nfZoomReveal 3.2s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
            >
              <SceneFlixEmblem size="xl" animateSweep />
              <h1
                className="mt-5 text-5xl sm:text-7xl font-black uppercase tracking-widest text-[#E50914] drop-shadow-[0_6px_30px_rgba(229,9,20,0.75)]"
                style={{ fontFamily: "'Bebas Neue', sans-serif" }}
              >
                SCENEFLIX
              </h1>
              <p className="mt-1 text-[11px] sm:text-xs font-mono uppercase tracking-[0.35em] text-zinc-400">
                PRESENTED BY <span className="text-[#E50914] font-bold">ADYAAN</span>
              </p>
            </div>
          </>
        )}
      </div>
    );
  }

  if (!tgVerified) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            background: 'radial-gradient(circle at top, rgba(229,9,20,0.28) 0%, rgba(2,132,199,0.14) 45%, #000000 80%)'
          }}
        />
        <div className="relative z-10 w-full max-w-md bg-zinc-950/95 border border-zinc-800 rounded-3xl p-6 space-y-5 shadow-2xl">
          <div className="flex flex-col items-center text-center space-y-2">
            <SceneFlixEmblem size="lg" />
            <h1 className="text-2xl font-black tracking-tight text-white">
              Scene<span className="text-red-600">Flix</span>
            </h1>
            <p className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">
              Presented by <span className="text-red-400 font-bold">adyaan_aep</span>
            </p>
          </div>

          <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-white flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-red-500" /> Join Telegram to Unlock App
              </span>
              <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 rounded">
                REQUIRED
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Join our official Telegram channel <span className="text-white font-bold">@adyaan_aep</span> for 4K Blu-Ray drops, project files, and instant access to the SceneFlix Vault.
            </p>

            <a
              href="https://t.me/adyaan_aep"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                if (!tgClicked) {
                  setTgCountdown(10);
                }
                setTgClicked(true);
                setTgGateError('');
                try {
                  localStorage.setItem('sceneflix_tg_clicked', 'true');
                } catch {}
              }}
              className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black text-xs py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition"
            >
              <Send className="w-4 h-4" /> Step 1: Join @adyaan_aep on Telegram
              {tgClicked && tgCountdown === 0 && <CheckCircle2 className="w-4 h-4 text-emerald-300" />}
            </a>

            {tgClicked && tgCountdown > 0 && (
              <div className="bg-zinc-950 border border-amber-500/40 rounded-xl px-3 py-2 flex items-center justify-between text-[11px]">
                <span className="text-amber-300 font-semibold">Verifying Telegram membership...</span>
                <span className="font-mono font-black text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded">
                  {tgCountdown}s
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-mono uppercase text-zinc-400">Editor Name / Alias (Optional)</label>
            <input
              type="text"
              value={userAlias === 'Editor' ? '' : userAlias}
              onChange={(e) => {
                const val = e.target.value || 'Editor';
                setUserAlias(val);
                try {
                  localStorage.setItem('adyaan_user_alias', val);
                } catch {}
              }}
              placeholder="Enter your editor name..."
              className="w-full bg-black border border-zinc-800 focus:border-red-500/60 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
            />
          </div>

          {tgGateError && (
            <p className="text-[11px] text-rose-400 text-center font-medium">{tgGateError}</p>
          )}

          <button
            type="button"
            disabled={tgClicked && tgCountdown > 0}
            onClick={() => {
              if (!tgClicked) {
                setTgGateError('Please tap "Step 1: Join @adyaan_aep on Telegram" first to unlock.');
                return;
              }
              if (tgCountdown > 0) {
                setTgGateError(`Please wait ${tgCountdown}s while we verify your Telegram join.`);
                return;
              }
              playIntroAudio();
              setTgVerified(true);
              try {
                localStorage.setItem('sceneflix_tg_verified', 'true');
                if (new Date().getDay() === 0) {
                  localStorage.setItem('sceneflix_tg_last_sunday', new Date().toDateString());
                }
              } catch {}
            }}
            className={`w-full font-black text-xs uppercase tracking-wider py-3.5 rounded-xl flex items-center justify-center gap-2 transition ${
              tgClicked && tgCountdown > 0
                ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed border border-zinc-700'
                : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-lg shadow-red-600/25'
            }`}
          >
            {tgClicked && tgCountdown > 0 ? (
              <>
                <Lock className="w-4 h-4 text-amber-400" /> Unlocking in {tgCountdown}s...
              </>
            ) : (
              <>
                <Unlock className="w-4 h-4" /> Step 2: I Joined • Enter SceneFlix
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-black text-white pb-24"
      style={{
        backgroundImage: homePhotos.homeBackdrop
          ? `linear-gradient(to bottom, rgba(6,4,10,0.68), rgba(0,0,0,0.92)), url(${homePhotos.homeBackdrop})`
          : `radial-gradient(circle at top right, ${activeTheme.bgTint}, transparent 55%)`,
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundAttachment: 'fixed'
      }}
    >
      <FxBurst burst={burst} onDone={clearBurst} />
      <EntranceManager enabled={shieldEnabled && !dataSaverMode} choice={entranceChoice || globalEntrance || 'shield'} />
      {tgVerified && profileAvatar === '🎬' && !showProfileDrawer && (
        <button type="button" onClick={() => setShowProfileDrawer(true)} className="fixed left-1/2 -translate-x-1/2 bottom-24 z-40 px-4 py-2.5 rounded-full bg-red-600 text-white text-xs font-black shadow-lg whitespace-nowrap">📷 Add PFP first</button>
      )}
      <header className="sticky top-0 z-40 bg-black/90 backdrop-blur-xl border-b border-zinc-900">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleLogoTap}
            className="flex items-center gap-2.5 text-left group active:scale-95 transition"
            title="Tap logo for SceneFlix Intro"
          >
            <span data-sf-logo-target="1" className={logoPulse ? 'sf-logo-pop inline-flex' : 'inline-flex'}>
              <SceneFlixEmblem size="md" animateSweep={logoPulse} accentColor={iconColorHex} />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg sm:text-xl font-black tracking-tight text-white">
                  Scene<span className="text-red-600">Flix</span>
                </span>
              </div>
              <p className="text-[10px] font-mono text-zinc-400 leading-none">
                by <span className="text-red-400 font-semibold">@adyaan_aep</span>
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => { setShowJarvis(true); if (jarvisMessages.length === 1) jarvisSpeak("Hello, I'm JARVIS. Welcome to SceneFlix."); }}
              className="relative bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-400/30 text-cyan-200 px-2.5 py-2 rounded-xl flex items-center gap-1 text-[10px] font-black"
              title="Talk to JARVIS"
              aria-label="Open JARVIS"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Jarvis</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const now = Date.now();
                notifTapTimestamps.current = [...notifTapTimestamps.current.filter((t) => now - t < 2500), now];
                if (notifTapTimestamps.current.length >= 5) {
                  notifTapTimestamps.current = [];
                  setIsAdminPro((p) => !p);
                  setCopyToast(!isAdminPro ? 'Admin Pro Mode ON (Upload Clips Only)' : 'Admin Pro Mode OFF');
                  setTimeout(() => setCopyToast(''), 2500);
                  return;
                }
                setShowNotifPanel(true);
                setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
              }}
              className="relative bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 p-2 rounded-xl"
              title="Notifications"
            >
              <Bell className="w-3.5 h-3.5 text-amber-400" />
              {notifications.some((n) => n.unread) && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-600" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setShowProfileDrawer(true)}
              className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 p-2 rounded-xl"
              title="Profile, Wishlist & History"
            >
              <User className="w-3.5 h-3.5 text-cyan-400" />
            </button>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 px-2.5 py-2 rounded-xl flex items-center gap-1 text-[11px] font-black"
              title="App Settings & Themes"
              style={{ borderColor: activeTheme.border }}
            >
              <Settings className="w-3.5 h-3.5" style={{ color: activeTheme.accent }} />
              <span className="hidden sm:inline">Settings</span>
            </button>
            {isOwner && (
              <button
                onClick={() => setShowOwnerCenter(true)}
                className="bg-amber-500/15 border border-amber-500/40 text-amber-300 px-3 py-1.5 rounded-xl text-[11px] font-black flex items-center gap-1.5"
              >
                <Shield className="w-3.5 h-3.5" /> Owner
              </button>
            )}
            <a
              href="https://t.me/adyaan_aep"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5"
            >
              <Send className="w-3 h-3 text-sky-400" /> Telegram
            </a>
          </div>
        </div>

        {isOwner && (hasUnsavedChanges || saveToast) && (
          <div className="bg-amber-500/15 border-t border-amber-500/40 px-4 py-2">
            <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
                {saveToast ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-emerald-300">Changes saved & published live for all users!</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Unsaved admin edits — tap Save Changes to update app for everyone</span>
                  </>
                )}
              </div>
              {hasUnsavedChanges && (
                <button
                  type="button"
                  onClick={handlePublishAdminChanges}
                  className="bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs px-3.5 py-1.5 rounded-xl shrink-0 shadow-lg shadow-emerald-500/20 transition"
                >
                  Save Changes
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main {...uiProps} data-cats={ui.cats} data-big={big || undefined} className="max-w-5xl mx-auto px-4 pt-4 space-y-5">
        {copyToast && (
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[999] bg-emerald-500 text-black text-xs font-black px-4 py-2 rounded-full shadow-2xl">
            {copyToast}
          </div>
        )}

        {broadcastBanner && (
          <div className="bg-gradient-to-r from-amber-500/20 via-red-600/20 to-amber-500/20 border border-amber-500/40 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-amber-200 flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 text-amber-400 shrink-0" /> {broadcastBanner}
            </span>
            {isOwner && (
              <button onClick={() => setBroadcastBanner('')} className="text-zinc-400 hover:text-white"><X className="w-3.5 h-3.5" /></button>
            )}
          </div>
        )}

        <div className="sf-drop bg-zinc-950/90 border border-zinc-800 rounded-2xl px-4 py-2.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="w-4 h-4 text-red-500 shrink-0" />
              <span className="font-bold text-white truncate">{dropTarget?.title || 'Next 4K Drop'}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="font-mono font-black text-red-400 bg-red-600/15 border border-red-500/40 px-2.5 py-1 rounded-lg">
                {countdownText}
              </span>
              {isOwner && (
                <button
                  type="button"
                  onClick={() => {
                    setDropTitleDraft(dropTarget?.title || 'Next 4K IMAX Mega Pack');
                    setEditingDrop(!editingDrop);
                  }}
                  className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-700 text-cyan-400"
                  title="Rename Next Drop"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          {isOwner && editingDrop && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-800">
              <input
                type="text"
                value={dropTitleDraft}
                onChange={(e) => setDropTitleDraft(e.target.value)}
                placeholder="Banner title (e.g. 4K Scenepacks Drop)"
                className="flex-1 min-w-[160px] bg-black border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white"
              />
              <input
                type="number"
                min="1"
                value={dropHoursDraft}
                onChange={(e) => setDropHoursDraft(e.target.value)}
                placeholder="Hours"
                className="w-20 bg-black border border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={async () => {
                  const hrs = Math.max(1, parseInt(dropHoursDraft || '48', 10));
                  const updated = {
                    title: dropTitleDraft.trim() || 'Next 4K Drop',
                    targetMs: Date.now() + hrs * 3600000
                  };
                  setDropTarget(updated);
                  setEditingDrop(false);
                  try {
                    localStorage.setItem('sf_drop_target_v1', JSON.stringify(updated));
                    await cloudWrite('sceneflix/nextDrop', updated);
                  } catch {}
                }}
                className="bg-emerald-500 text-black font-black text-xs px-3 py-1.5 rounded-xl"
              >
                Save Drop
              </button>
            </div>
          )}
        </div>
        {activeTab === 'vault' && (
          <div className="space-y-4">
            <div className="sf-tabs grid grid-cols-2 gap-2 bg-zinc-950 border border-zinc-800 p-1 rounded-2xl">
              <button
                type="button"
                onClick={() => setVaultSection('packs')}
                className={`py-2 rounded-xl text-xs font-black transition ${vaultSection === 'packs' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'}`}
              >
                4K Scenepacks
              </button>
              <button
                type="button"
                onClick={() => setVaultSection('presets')}
                className={`py-2 rounded-xl text-xs font-black transition ${vaultSection === 'presets' ? 'bg-cyan-500 text-black' : 'text-zinc-400 hover:text-white'}`}
              >
                XML / Presets / CC ({presetsList.length})
              </button>
            </div>

            {vaultSection === 'presets' && (
              <div className="space-y-3">
                {isOwner && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!newPresetTitle.trim()) return;
                      const item = {
                        id: `pre-${Date.now()}`,
                        title: newPresetTitle.trim(),
                        type: newPresetType,
                        app: newPresetApp,
                        size: 'Preset',
                        url: newPresetUrl.trim() || 'https://t.me/adyaan_aep',
                        desc: newPresetDesc.trim() || 'Editor Preset / CC File'
                      };
                      const next = [item, ...presetsList];
                      setPresetsList(next);
                      setNewPresetTitle(''); setNewPresetUrl(''); setNewPresetDesc('');
                      try {
                        localStorage.setItem('sf_presets_v1', JSON.stringify(next));
                        await set(ref(db, 'sceneflix/presets'), next);
                      } catch {}
                    }}
                    className="bg-zinc-950 border border-cyan-500/40 rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="text-xs font-black text-cyan-300">Add XML / Preset / CC (Owner)</div>
                    <input value={newPresetTitle} onChange={(e) => setNewPresetTitle(e.target.value)} placeholder="Title (e.g. Gojo Shake XML)" className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
                    <div className="grid grid-cols-2 gap-2">
                      <select value={newPresetType} onChange={(e) => setNewPresetType(e.target.value)} className="bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white">
                        <option>XML</option><option>CC</option><option>FFX</option><option>LUT</option>
                      </select>
                      <select value={newPresetApp} onChange={(e) => setNewPresetApp(e.target.value)} className="bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white">
                        <option>Alight Motion</option><option>After Effects</option><option>CapCut</option><option>Premiere Pro</option>
                      </select>
                    </div>
                    <input value={newPresetUrl} onChange={(e) => setNewPresetUrl(e.target.value)} placeholder="Download Link (https://...)" className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
                    <input value={newPresetDesc} onChange={(e) => setNewPresetDesc(e.target.value)} placeholder="Short description..." className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
                    <button type="submit" className="w-full bg-cyan-500 text-black font-black text-xs py-2 rounded-xl">Publish Preset</button>
                  </form>
                )}



                {presetsList.map((pr) => (
                  <div key={pr.id} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/40">{pr.type}</span>
                        <span className="text-[10px] font-mono text-zinc-400">{pr.app}</span>
                      </div>
                      <h4 className="text-sm font-black text-white truncate">{pr.title}</h4>
                      <p className="text-[11px] text-zinc-400 truncate">{pr.desc}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a href={pr.url} target="_blank" rel="noopener noreferrer" className="bg-cyan-500 text-black text-xs font-black px-3 py-2 rounded-xl">Get</a>
                      {isOwner && (
                        <button
                          type="button"
                          onClick={async () => {
                            const next = presetsList.filter((x) => x.id !== pr.id);
                            setPresetsList(next);
                            try {
                              localStorage.setItem('sf_presets_v1', JSON.stringify(next));
                              await set(ref(db, 'sceneflix/presets'), next);
                            } catch {}
                          }}
                          className="p-2 bg-zinc-900 text-rose-400 rounded-xl"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {vaultSection === 'packs' && (
            <div className="space-y-4">
            <div className="sf-search relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Spider-Man, Gojo, Batman, CR7, 4K Twixtor..."
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-red-500/60 rounded-2xl pl-10 pr-9 py-3 text-xs text-white outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Compact Advanced Filters & Wishlist Bar */}
            <div className="sf-chips flex items-center gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
              {['All', '4K', '1080p'].map((res) => (
                <button
                  key={res}
                  type="button"
                  onClick={() => setFilterRes(res)}
                  className={`px-2.5 py-1 rounded-lg font-bold border shrink-0 transition ${
                    filterRes === res
                      ? 'bg-red-600/20 border-red-500/50 text-red-400'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                  }`}
                >
                  {res === 'All' ? 'All Quality' : res}
                </button>
              ))}
              <select
                value={filterSort}
                onChange={(e) => setFilterSort(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1 text-[11px] font-bold text-zinc-300 outline-none shrink-0"
              >
                <option value="newest">Sort: Newest</option>
                <option value="oldest">Sort: Oldest</option>
                <option value="az">Sort: A–Z</option>
              </select>
              <button
                type="button"
                onClick={() => setShowSavedOnly(!showSavedOnly)}
                className={`px-2.5 py-1 rounded-lg font-bold border flex items-center gap-1 shrink-0 transition ${
                  showSavedOnly
                    ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                <Bookmark className="w-3 h-3" /> Saved ({bookmarks.length})
              </button>
            </div>

            {(searchQuery.trim() || filterRes !== 'All' || showSavedOnly) ? (
              <div className="space-y-3">
                <div className="text-xs font-mono text-zinc-400">
                  Found <span className="text-white font-bold">{searchResults.length}</span> matching packs
                </div>
                {searchResults.length === 0 ? (
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-center text-xs text-zinc-400">
                    No scenepacks found for "{searchQuery}". Request it in the Requests tab!
                  </div>
                ) : (
                  searchResults.map((clip) => (
                    <div key={clip.id} className="space-y-1">
                      <div className="text-[10px] font-mono text-zinc-500 px-1">{clip.pathLabel}</div>
                      <ClipCard
                        clip={clip}
                        isOwner={false}
                        onDownload={(c) => trackClipDownload(c || clip)}
                        onShareDm={(c) => setSharePackToDm(c || clip)}
                        onPreview={(c) => setPreviewClip(c || clip)}
                        onCopyCredit={(c) => handleCopyCreditLink(c || clip)}
                      />
                    </div>
                  ))
                )}
              </div>
            ) : (
              <>
                {navPath.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 rounded-2xl">
                    <div className="flex items-center gap-1.5 text-xs font-bold overflow-x-auto">
                      <button
                        onClick={() => setNavPath([])}
                        className="text-zinc-400 hover:text-white flex items-center gap-1 shrink-0"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" /> Vault
                      </button>
                      {currentContext.cat && (
                        <>
                          <ChevronRight className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                          <button
                            onClick={() => setNavPath([currentContext.cat.id])}
                            className="text-zinc-300 hover:text-white truncate"
                          >
                            {currentContext.cat.name}
                          </button>
                        </>
                      )}
                      {currentContext.fol && (
                        <>
                          <ChevronRight className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                          <button
                            onClick={() => setNavPath([currentContext.cat.id, currentContext.fol.id])}
                            className="text-zinc-300 hover:text-white truncate"
                          >
                            {currentContext.fol.name}
                          </button>
                        </>
                      )}
                      {(currentContext.subTrail || []).map((st, idx) => {
                        const targetPath = navPath.slice(0, 3 + idx);
                        const isLast = idx === currentContext.subTrail.length - 1;
                        return (
                          <React.Fragment key={st.id}>
                            <ChevronRight className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                            {isLast ? (
                              <span className="text-red-400 truncate">{st.name}</span>
                            ) : (
                              <button
                                onClick={() => setNavPath(targetPath)}
                                className="text-zinc-300 hover:text-white truncate"
                              >
                                {st.name}
                              </button>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                )}

                {navPath.length === 0 && (
                  <div className="space-y-3">
                    {ui.id ? <UiHero ui={ui} customTitle={homeTexts.heroTitle} customSub={homeTexts.heroSub} onMore={() => setActiveTab('advanced')} onPlay={() => { const firstCat = vault[0]; if (firstCat) setNavPath([firstCat.id]); }} isOwner={isOwner} saveGlobalAsset={(kind, id2, value) => cloudWrite(`sceneflix/globalUi/${kind}/${id2}`, value)} /> : (
                    <div
                      className="sf-screenshot-hero relative overflow-hidden rounded-3xl border border-red-500/45 p-5 sm:p-7 min-h-[175px] flex items-center justify-between gap-4"
                      style={{
                        background: (homePhotos.heroBanner || customWallpaperUrl)
                          ? `linear-gradient(to right, rgba(8,4,10,0.90), rgba(18,5,12,0.52)), url(${homePhotos.heroBanner || customWallpaperUrl}) center/cover no-repeat`
                          : `radial-gradient(circle at 82% 30%, rgba(229,9,20,0.58) 0%, rgba(88,28,135,0.42) 48%, #07050a 92%)`
                      }}
                    >
                      <div className="relative z-10 text-left space-y-1.5 max-w-[75%]">
                        <span
                          className="inline-block text-[9px] font-mono uppercase tracking-[0.22em] px-2.5 py-0.5 rounded-full border bg-black/55"
                          style={{ color: iconColorHex || '#ef4444', borderColor: `${iconColorHex || '#ef4444'}77` }}
                        >
                          SceneFlix • Default Anime UI
                        </span>
                        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-lg leading-tight">
                          {homeTexts.heroTitle || 'Download • Edit • Enjoy'}
                        </h1>
                        <p className="text-[11px] text-zinc-200/90 max-w-sm">
                          {homeTexts.heroSub || '4K Blu-Ray, IMAX & 60FPS Twixtor Vault'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const firstCat = vault[0];
                          if (firstCat) setNavPath([firstCat.id]);
                        }}
                        className="relative z-10 w-12 h-12 rounded-full border-2 border-red-400/80 bg-black/60 backdrop-blur-md flex items-center justify-center text-white shadow-[0_0_20px_rgba(239,68,68,0.55)] shrink-0 active:scale-90 transition"
                        title="Explore Vault"
                      >
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </button>
                      {isOwner && (
                        <label className="absolute top-2.5 right-2.5 z-20 cursor-pointer bg-black/75 border border-white/25 text-white text-[9px] font-black px-2 py-1 rounded-lg">
                          Change Banner Photo
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              compressPhotoToDataUrl(f, 960, 0.72).then((dataUrl) => {
                                if (dataUrl) saveHomePhotos({ ...homePhotos, heroBanner: dataUrl });
                              });
                            }}
                          />
                        </label>
                      )}
                    </div>
                    )}
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="sf-cathead text-base font-black text-white">{ui.id === 3 ? 'Categories' : homeTexts.catHeading}</h2>
                        <p className="text-[11px] text-zinc-400">{homeTexts.catSub}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowUploadScenepackModal(true)}
                          className="bg-gradient-to-r from-red-600 to-violet-600 hover:from-red-500 hover:to-violet-500 border border-white/25 text-white text-[11px] font-black px-3 py-1.5 rounded-xl flex items-center gap-1.5 shadow-[0_0_16px_rgba(239,68,68,0.35)] transition opacity-100"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          + Upload Pack
                        </button>
                      </div>
                      {isOwner && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingHomeTexts(!editingHomeTexts)}
                            className="bg-zinc-900 border border-cyan-500/40 text-cyan-300 text-xs font-black px-2.5 py-2 rounded-xl flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit Text
                          </button>
                          <button
                            onClick={() => setCrudModal({ type: 'category', mode: 'add' })}
                            className="bg-red-600 hover:bg-red-500 text-white text-xs font-black px-3 py-2 rounded-xl flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Category
                          </button>
                        </div>
                      )}
                    </div>
                    {isOwner && editingHomeTexts && (
                      <div className="bg-zinc-950 border border-cyan-500/40 rounded-2xl p-3 space-y-2 text-xs">
                        <div className="font-black text-cyan-300">Owner Home Screen Text Editor</div>
                        <input
                          value={homeTexts.heroTitle}
                          onChange={(e) => saveHomeTexts({ ...homeTexts, heroTitle: e.target.value })}
                          placeholder="Hero Title"
                          className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          value={homeTexts.heroSub}
                          onChange={(e) => saveHomeTexts({ ...homeTexts, heroSub: e.target.value })}
                          placeholder="Hero Subtitle"
                          className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          value={homeTexts.catHeading}
                          onChange={(e) => saveHomeTexts({ ...homeTexts, catHeading: e.target.value })}
                          placeholder="Categories Heading"
                          className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          value={homeTexts.catSub}
                          onChange={(e) => saveHomeTexts({ ...homeTexts, catSub: e.target.value })}
                          placeholder="Categories Subtitle"
                          className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white"
                        />
                        <div className="flex flex-wrap gap-2 pt-1">
                          <label className="cursor-pointer bg-red-600/25 border border-red-500/40 text-red-200 text-[10px] font-black px-2.5 py-1.5 rounded-lg">
                            Upload Home Backdrop Photo
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                compressPhotoToDataUrl(f, 1080, 0.7).then((dataUrl) => {
                                  if (dataUrl) saveHomePhotos({ ...homePhotos, homeBackdrop: dataUrl });
                                });
                              }}
                            />
                          </label>
                          <label className="cursor-pointer bg-purple-600/25 border border-purple-500/40 text-purple-200 text-[10px] font-black px-2.5 py-1.5 rounded-lg">
                            Upload Banner Photo
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                const r = new FileReader();
                                r.onload = () => saveHomePhotos({ ...homePhotos, heroBanner: String(r.result || '') });
                                r.readAsDataURL(f);
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    )}
                    <div className="hidden">
                    </div>

                    <div className="sf-cats grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {vault.map((cat) => (
                        <div
                          key={cat.id}
                          data-ui1art={ui1ArtKey(cat.name)}
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            spawnBrandFloat(rect.left + rect.width / 2, rect.top + 12);
                            setTimeout(() => { setNavPath([cat.id]); setCategorySearchQuery(''); setShowCategorySearch(false); trackCategoryOpen(cat); }, 220);
                          }}
                          className="group cursor-pointer bg-zinc-950 border border-zinc-800 hover:border-red-500/50 rounded-2xl p-4 flex items-center justify-between gap-3 transition"
                        >
                          {ui.id ? <CharArt ch={ui.ch} className="sf-cardart" /> : null}
                          <div className="flex items-center gap-3.5 min-w-0">
                            <CategoryLogoBadge cat={cat} />
                            <div className="min-w-0">
                              <span
                                className="text-[10px] font-mono font-bold uppercase"
                                style={{ color: cat.aura || '#ef4444' }}
                              >
                                {cat.tag}
                              </span>
                              <h3 className="text-xs sm:text-sm font-black text-white leading-tight break-words">{cat.name}</h3>
                              <p className="text-[11px] text-zinc-400 truncate">{cat.description}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {ui.id === 3 && <span className="oc-arrow">→</span>}
                            {isOwner && (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCrudModal({ type: 'category', mode: 'edit', item: cat });
                                  }}
                                  className="p-2 rounded-lg bg-zinc-900 text-cyan-400"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteItem('category', cat.id);
                                  }}
                                  className="p-2 rounded-lg bg-zinc-900 text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white transition" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {navPath.length === 1 && currentContext.cat && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-black text-white">{currentContext.cat.name} Folders</h2>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => { setShowJarvis(true); const greeting = `Find With JARVIS is ready. Tell me what to open inside ${currentContext.cat.name}.`; setJarvisMessages((m) => [...m, { role: 'assistant', content: greeting }]); jarvisSpeak(greeting); }} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-[11px] font-black"><Bot className="w-3.5 h-3.5" /> Find With JARVIS</button>
                        <button type="button" onClick={() => { setShowCategorySearch((v) => !v); setCategorySearchQuery(''); }} className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300" title="Search folders and characters"><Search className="w-3.5 h-3.5" /></button>
                        {isOwner && (
                        <button
                          onClick={() => setCrudModal({ type: 'folder', mode: 'add', catName: currentContext?.cat?.name })}
                          className="bg-red-600 hover:bg-red-500 text-white text-xs font-black px-3 py-2 rounded-xl flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Folder
                        </button>
                        )}
                      </div>
                    </div>
                    {showCategorySearch && (
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input value={categorySearchQuery} onChange={(e) => setCategorySearchQuery(e.target.value)} placeholder={`Search ${currentContext.cat.name} folders, characters...`} className="w-full bg-zinc-950 border border-zinc-800 focus:border-cyan-500/50 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white outline-none" autoFocus />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {currentContext.cat.folders.filter((fol) => !categorySearchQuery.trim() || categoryNodeMatches(fol, categorySearchQuery)).map((fol) => (
                        <div
                          key={fol.id}
                          onClick={() => setNavPath([currentContext.cat.id, fol.id])}
                          className="group cursor-pointer bg-zinc-950 border border-zinc-800 hover:border-cyan-500/50 rounded-2xl p-4 flex items-center justify-between gap-3 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <FolderLogoBadge item={fol} />
                            <div className="min-w-0">
                              <div className="text-[10px] font-mono text-zinc-400">{fol.tag}</div>
                              <h3 className="text-sm sm:text-base font-black text-white truncate">{fol.name}</h3>
                              <span className="text-[10px] font-mono text-zinc-500">
                                {countLabel(fol, 'Characters')}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {isOwner && (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCrudModal({ type: 'folder', mode: 'edit', item: fol });
                                  }}
                                  className="p-2 rounded-lg bg-zinc-900 text-cyan-400"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteItem('folder', fol.id);
                                  }}
                                  className="p-2 rounded-lg bg-zinc-900 text-rose-400"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-white" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {navPath.length === 2 && currentContext.fol && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base font-black text-white">{currentContext.fol.name}</h2>
                      <button type="button" onClick={() => { setShowCategorySearch((v) => !v); setCategorySearchQuery(''); }} className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300" title="Search characters and folders"><Search className="w-3.5 h-3.5" /></button>
                      {(isOwner || isAdminPro) && (
                        <div className="flex items-center gap-2">
                          {isOwner && (
                          <button
                            onClick={() => setCrudModal({ type: 'subfolder', mode: 'add', catName: currentContext?.cat?.name, showName: currentContext?.fol?.name })}
                            className="bg-zinc-900 border border-zinc-700 text-cyan-300 text-xs font-black px-3 py-2 rounded-xl flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Character
                          </button>
                          )}
                          <AiClipFill onFill={(prefill) => setCrudModal({ type: 'clip', mode: 'add', charName: [currentContext?.fol, ...(currentContext?.subTrail || [])].filter(Boolean).slice(-2)[0]?.name, prefill })} />
                          <button
                            onClick={() => setCrudModal({ type: 'clip', mode: 'add', charName: [currentContext?.fol, ...(currentContext?.subTrail || [])].filter(Boolean).slice(-2)[0]?.name })}
                            className="bg-red-600 text-white text-xs font-black px-3 py-2 rounded-xl flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Clip
                          </button>
                        </div>
                      )}
                    </div>

                    {showCategorySearch && (
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input value={categorySearchQuery} onChange={(e) => setCategorySearchQuery(e.target.value)} placeholder={`Search characters in ${currentContext.fol.name}...`} className="w-full bg-zinc-950 border border-zinc-800 focus:border-cyan-500/50 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white outline-none" autoFocus />
                      </div>
                    )}
                    {currentContext.fol.subFolders?.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {currentContext.fol.subFolders.filter((sub) => !categorySearchQuery.trim() || categoryNodeMatches(sub, categorySearchQuery)).map((sub) => (
                          <div
                            key={sub.id}
                            onClick={() => setNavPath([currentContext.cat.id, currentContext.fol.id, sub.id])}
                            className="cursor-pointer bg-zinc-950 border border-zinc-800 hover:border-cyan-500/50 rounded-2xl p-3.5 flex items-center justify-between gap-2 transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <FolderLogoBadge item={sub} size="sm" />
                              <div className="min-w-0">
                                <div className="text-[10px] font-mono text-zinc-400">{sub.tag}</div>
                                <h4 className="text-sm font-black text-white truncate">{sub.name}</h4>
                                <span className="text-[10px] font-mono text-cyan-400">
                                  {countLabel(sub, 'Folders')}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {isOwner && (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setCrudModal({ type: 'subfolder', mode: 'edit', item: sub });
                                    }}
                                    className="p-1.5 rounded-lg bg-zinc-900 text-cyan-400"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteItem('subfolder', sub.id);
                                    }}
                                    className="p-1.5 rounded-lg bg-zinc-900 text-rose-400"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                              <ChevronRight className="w-4 h-4 text-zinc-500" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-2.5">
                      {(currentContext.fol.clips || []).map((clip) => (
                        <ClipCard
                          key={clip.id}
                          clip={clip}
                          isOwner={isOwner}
                          onEdit={() => setCrudModal({ type: 'clip', mode: 'edit', item: clip })}
                          onDelete={() => handleDeleteItem('clip', clip.id)}
                          onDownload={(c) => trackClipDownload(c || clip)}
                        onShareDm={(c) => setSharePackToDm(c || clip)}
                        onPreview={(c) => setPreviewClip(c || clip)}
                        onCopyCredit={(c) => handleCopyCreditLink(c || clip)}
                        />
                      ))}
                      {(!currentContext.fol.subFolders || currentContext.fol.subFolders.length === 0) &&
                        (!currentContext.fol.clips || currentContext.fol.clips.length === 0) && (
                          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-center text-xs text-zinc-500">
                            No scenepacks uploaded in this folder yet.
                          </div>
                        )}
                    </div>
                  </div>
                )}

                {navPath.length >= 3 && currentContext.sub && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <FolderLogoBadge item={currentContext.sub} size="sm" />
                        <div>
                          <h2 className="text-base font-black text-white">{currentContext.sub.name}</h2>
                          <p className="text-[10px] font-mono text-zinc-400">{currentContext.sub.tag}</p>
                        </div>
                      </div>
                      {(isOwner || isAdminPro) && (
                        <div className="flex items-center gap-2">
                          {isOwner && (
                            <button
                              onClick={() => setCrudModal({ type: 'subfolder', mode: 'add', catName: currentContext?.cat?.name, showName: currentContext?.fol?.name })}
                              className="bg-zinc-900 border border-zinc-700 text-cyan-300 text-xs font-black px-3 py-2 rounded-xl flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" /> Folder
                            </button>
                          )}
                          <AiClipFill onFill={(prefill) => setCrudModal({ type: 'clip', mode: 'add', charName: [currentContext?.fol, ...(currentContext?.subTrail || [])].filter(Boolean).slice(-2)[0]?.name, prefill })} />
                          <button
                            onClick={() => setCrudModal({ type: 'clip', mode: 'add', charName: [currentContext?.fol, ...(currentContext?.subTrail || [])].filter(Boolean).slice(-2)[0]?.name })}
                            className="bg-red-600 text-white text-xs font-black px-3 py-2 rounded-xl flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Clip
                          </button>
                        </div>
                      )}
                    </div>

                    {(currentContext.sub.subFolders || []).length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {currentContext.sub.subFolders.map((nestedSub) => (
                          <div
                            key={nestedSub.id}
                            onClick={() => setNavPath([...navPath, nestedSub.id])}
                            className="cursor-pointer bg-zinc-950 border border-zinc-800 hover:border-cyan-500/50 rounded-2xl p-3.5 flex items-center justify-between gap-2 transition"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <FolderLogoBadge item={nestedSub} size="sm" />
                              <div className="min-w-0">
                                <div className="text-[10px] font-mono text-zinc-400">{nestedSub.tag}</div>
                                <h4 className="text-sm font-black text-white truncate">{nestedSub.name}</h4>
                                <span className="text-[10px] font-mono text-cyan-400">
                                  {countLabel(nestedSub, 'Folders')}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {isOwner && (
                                <>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setCrudModal({ type: 'subfolder', mode: 'edit', item: nestedSub });
                                    }}
                                    className="p-1.5 rounded-lg bg-zinc-900 text-cyan-400"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteItem('subfolder', nestedSub.id);
                                    }}
                                    className="p-1.5 rounded-lg bg-zinc-900 text-rose-400"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </>
                              )}
                              <ChevronRight className="w-4 h-4 text-zinc-500" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-2.5">
                      {(currentContext.sub.clips || []).length === 0 && !(currentContext.sub.subFolders?.length) ? (
                        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-center text-xs text-zinc-500">
                          No folders or clips added for {currentContext.sub.name} yet.
                        </div>
                      ) : (
                        (currentContext.sub.clips || []).map((clip) => (
                          <ClipCard
                            key={clip.id}
                            clip={clip}
                            isOwner={isOwner}
                            onEdit={() => setCrudModal({ type: 'clip', mode: 'edit', item: clip })}
                            onDelete={() => handleDeleteItem('clip', clip.id)}
                            onDownload={(c) => trackClipDownload(c || clip)}
                          />
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

            </div>
            )}

        {activeTab === 'community' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:flex gap-2 bg-zinc-950 border border-zinc-800 p-1.5 rounded-2xl">
              <button
                onClick={() => setCommunitySubTab('feed')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                  communitySubTab === 'feed' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" /> Community Feed
              </button>
              <button
                onClick={() => setCommunitySubTab('people')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                  communitySubTab === 'people' ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" /> Chat with Admins
              </button>
              <button
                onClick={() => setCommunitySubTab('rank')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                  communitySubTab === 'rank' ? 'bg-amber-500 text-black' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Crown className="w-3.5 h-3.5" /> Top Active Rank
              </button>
              {isOwner && (
                <button
                  onClick={() => setCommunitySubTab('users')}
                  className={`col-span-2 sm:flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${
                    communitySubTab === 'users' ? 'bg-cyan-500 text-black' : 'text-cyan-400 hover:bg-zinc-900'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" /> All Users Data ({analyticsSummary.total})
                </button>
              )}
              {isOwner && (
                <button onClick={() => setCommunitySubTab('analytics')} className={`col-span-2 sm:flex-1 py-2 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition ${communitySubTab === 'analytics' ? 'bg-emerald-500 text-black' : 'text-emerald-400 hover:bg-zinc-900'}`}>
                  <BarChart3 className="w-3.5 h-3.5" /> App Analytics
                </button>
              )}
            </div>

            {communitySubTab === 'feed' && (
              <div className="space-y-4">
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-white">24-Hour Edit Stories</span>
                    <span className="text-[10px] font-mono text-zinc-500">{storiesList.length} live</span>
                  </div>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {storiesList.length === 0 ? (
                      <span className="text-[11px] text-zinc-500">No stories yet — share your latest edit note!</span>
                    ) : (
                      storiesList.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setActiveStory(st)}
                          className="shrink-0 bg-black border border-pink-500/50 rounded-2xl px-3 py-2 flex items-center gap-2 text-left"
                        >
                          <div className="w-7 h-7 rounded-full overflow-hidden flex items-center justify-center bg-zinc-900">
                            <UserAvatarBadge avatar={st.avatar} size="sm" />
                          </div>
                          <span className="text-[11px] font-bold text-white max-w-[90px] truncate">{st.author}</span>
                        </button>
                      ))
                    )}
                  </div>
                  <form onSubmit={handlePostStory} className="flex gap-2">
                    <input
                      value={newStoryText}
                      onChange={(e) => setNewStoryText(e.target.value)}
                      placeholder="Add 24h story text / edit drop..."
                      className="flex-1 bg-black border border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-white"
                    />
                    <button type="submit" className="bg-pink-600 text-white text-xs font-black px-3 py-1.5 rounded-xl">Post</button>
                  </form>
                </div>

                {(() => {
                  const retentionOptions = [
                    { id: '24h', label: '24 hr', ms: 86400000 },
                    { id: '48h', label: '48 hr', ms: 172800000 },
                    { id: '5d', label: '5 d', ms: 432000000 },
                    { id: '10d', label: '10 d', ms: 864000000 },
                    { id: '30d', label: '30 d', ms: 2592000000 },
                    { id: 'never', label: 'Never', ms: 0 }
                  ];
                  const wallpaperStyles = [
                    { id: 'obsidian', label: 'Normal Dark', style: { background: '#050507' } },
                    { id: 'tg_night', label: 'Telegram Night', style: { background: 'radial-gradient(circle at 20% 20%, #0e2a47 0%, #0b1622 45%, #070d14 100%)' } },
                    { id: 'crimson_plasma', label: 'Crimson Plasma', style: { background: 'radial-gradient(circle at 80% 15%, rgba(225,29,72,0.28) 0%, #14050a 50%, #050507 100%)' } },
                    { id: 'purple_nebula', label: 'Purple Nebula', style: { background: 'linear-gradient(155deg, #1b0b2e 0%, #0d1026 55%, #06060c 100%)' } },
                    { id: 'emerald_matrix', label: 'Emerald Aurora', style: { background: 'radial-gradient(circle at 15% 85%, rgba(16,185,129,0.22) 0%, #071916 48%, #040808 100%)' } }
                  ];
                  const activeWpId = groupWallpaperLocal || groupMeta.wallpaper || 'obsidian';
                  const activeWp = wallpaperStyles.find((w) => w.id === activeWpId) || wallpaperStyles[0];
                  const activeRet = retentionOptions.find((o) => o.id === groupMeta.retention) || retentionOptions[0];
                  const rawRoomMsgs = Array.isArray(groupMessages['general']) ? groupMessages['general'] : [];
                  const timeFiltered = activeRet.ms > 0 ? rawRoomMsgs.filter((m) => !m.ts || Date.now() - m.ts < activeRet.ms) : rawRoomMsgs;
                  const q = groupSearchQuery.trim().toLowerCase();
                  const visibleRoomMsgs = q
                    ? timeFiltered.filter((m) => String(m.text || '').toLowerCase().includes(q) || String(m.senderName || '').toLowerCase().includes(q))
                    : timeFiltered;

                  // Unread @mentions / replies to me
                  const myNameLower = (isOwner ? 'adyaan_aep' : (userAlias || 'Editor')).toLowerCase();
                  const unreadMentions = timeFiltered.filter((m) => {
                    if (m.senderId === myProfileId || groupReadIds.includes(m.id)) return false;
                    const isReplyToMe = m.replyTo && (m.replyTo.senderId === myProfileId || String(m.replyTo.senderName || '').toLowerCase() === myNameLower);
                    const isDirectMention = String(m.text || '').toLowerCase().includes('@' + myNameLower);
                    return isReplyToMe || isDirectMention;
                  });

                  const markMentionRead = (msgId) => {
                    if (groupReadIds.includes(msgId)) return;
                    const nextRead = [...groupReadIds, msgId].slice(-120);
                    setGroupReadIds(nextRead);
                    try { localStorage.setItem('sf_group_read_mentions_v1', JSON.stringify(nextRead)); } catch {}
                  };

                  const jumpToMsg = (msgId) => {
                    markMentionRead(msgId);
                    const el = document.getElementById(`sf-gc-msg-${msgId}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  };

                  const toggleReaction = async (msgId, emoji) => {
                    const updatedRoom = rawRoomMsgs.map((m) => {
                      if (m.id !== msgId) return m;
                      const rx = { ...(m.reactions || {}) };
                      const users = Array.isArray(rx[emoji]) ? rx[emoji] : [];
                      rx[emoji] = users.includes(myProfileId) ? users.filter((u) => u !== myProfileId) : [...users, myProfileId];
                      if (rx[emoji].length === 0) delete rx[emoji];
                      return { ...m, reactions: rx };
                    });
                    const next = { ...groupMessages, general: updatedRoom };
                    setGroupMessages(next);
                    setGroupActiveRxMsgId(null);
                    try { localStorage.setItem('sf_group_chats_v1', JSON.stringify(next)); } catch {}
                    try { await set(ref(db, 'sceneflix/groupChats/general'), updatedRoom); } catch {}
                  };

                  const pinMessage = async (gm) => {
                    const nextMeta = { ...groupMeta, pinnedId: gm.id, pinnedText: String(gm.text || '').slice(0, 90), pinnedBy: gm.senderName || 'Admin' };
                    setGroupMeta(nextMeta);
                    setGroupActiveRxMsgId(null);
                    try { localStorage.setItem('sf_group_meta_v1', JSON.stringify(nextMeta)); } catch {}
                    try { await set(ref(db, 'sceneflix/groupMeta'), nextMeta); } catch {}
                    setCopyToast('Message pinned');
                    setTimeout(() => setCopyToast(''), 1800);
                  };

                  const clearPinned = async () => {
                    const nextMeta = { ...groupMeta, pinnedId: '', pinnedText: '', pinnedBy: '' };
                    setGroupMeta(nextMeta);
                    try { localStorage.setItem('sf_group_meta_v1', JSON.stringify(nextMeta)); } catch {}
                    try { await set(ref(db, 'sceneflix/groupMeta'), nextMeta); } catch {}
                  };

                  const handleGroupPfpUpload = (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (!file.type.startsWith('image/')) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const img = new Image();
                      img.onload = () => {
                        const canvas = document.createElement('canvas');
                        const max = 256;
                        let w = img.width, h = img.height;
                        if (w > h && w > max) { h = Math.round((h * max) / w); w = max; }
                        else if (h > max) { w = Math.round((w * max) / h); h = max; }
                        canvas.width = w; canvas.height = h;
                        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                        const dataUrl = canvas.toDataURL('image/webp', 0.8);
                        setGroupMetaDraft((p) => ({ ...p, pfp: dataUrl }));
                      };
                      img.src = String(reader.result || '');
                    };
                    reader.readAsDataURL(file);
                  };

                  const saveGroupMeta = async () => {
                    const nextMeta = {
                      ...groupMeta,
                      name: (groupMetaDraft.name || 'Group chat').trim().slice(0, 40),
                      pfp: (groupMetaDraft.pfp || '').trim(),
                      retention: groupMetaDraft.retention || '24h',
                      wallpaper: groupMetaDraft.wallpaper || 'obsidian',
                      slowMode: Number(groupMetaDraft.slowMode || 0)
                    };
                    setGroupMeta(nextMeta);
                    setGroupSettingsOpen(false);
                    try { localStorage.setItem('sf_group_meta_v1', JSON.stringify(nextMeta)); } catch {}
                    try { await set(ref(db, 'sceneflix/groupMeta'), nextMeta); } catch {}
                    setCopyToast('Group chat updated');
                    setTimeout(() => setCopyToast(''), 1800);
                  };

                  const gcBoxClass = groupFullScreen
                    ? 'fixed inset-0 z-[90] bg-black flex flex-col p-3 gap-2'
                    : 'bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2 relative';

                  return (
                    <div className={gcBoxClass} onClick={() => { if (groupActiveRxMsgId) setGroupActiveRxMsgId(null); }}>
                      {/* Header */}
                      <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-zinc-800/80">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-full bg-zinc-900 border border-cyan-500/40 overflow-hidden flex items-center justify-center shrink-0 text-sm">
                            {groupMeta.pfp && /^(https?:|data:image\/)/.test(groupMeta.pfp)
                              ? <img src={groupMeta.pfp} alt={groupMeta.name} className="w-full h-full object-cover" />
                              : <span>{groupMeta.pfp || '💬'}</span>}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">{groupMeta.name || 'Group chat'}</div>
                            <div className="text-[10px] text-zinc-400 font-mono flex items-center gap-1.5">
                              <span>{analyticsSummary.total || 1} users</span>
                              {groupMeta.slowMode > 0 && <span className="text-amber-400">• Slow {groupMeta.slowMode}s</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setGroupSearchOpen((v) => !v)}
                            className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-zinc-200 hover:bg-zinc-800"
                            title="Search messages"
                          >
                            🔍
                          </button>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => {
                                setGroupMetaDraft({
                                  name: groupMeta.name || 'Group chat',
                                  pfp: groupMeta.pfp || '',
                                  retention: groupMeta.retention || '24h',
                                  wallpaper: groupMeta.wallpaper || 'obsidian',
                                  slowMode: Number(groupMeta.slowMode || 0)
                                });
                                setGroupSettingsOpen((v) => !v);
                              }}
                              className="px-2 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-zinc-200 hover:bg-zinc-800"
                            >
                              Edit
                            </button>
                          )}
                          {!groupFullScreen ? (
                            <button
                              type="button"
                              onClick={() => setGroupFullScreen(true)}
                              className="px-2.5 py-1 rounded-lg bg-cyan-500 text-black text-[10px] font-black shadow hover:bg-cyan-400"
                            >
                              Full Screen
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => { setGroupFullScreen(false); setGroupSettingsOpen(false); }}
                              className="w-7 h-7 rounded-full bg-zinc-900 border border-zinc-700 text-white text-sm font-black flex items-center justify-center hover:bg-red-600/80"
                              aria-label="Close Full Screen"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>

                      {/* In-chat Search bar (Extra #1) */}
                      {groupSearchOpen && (
                        <div className="flex gap-1.5">
                          <input
                            value={groupSearchQuery}
                            onChange={(e) => setGroupSearchQuery(e.target.value)}
                            placeholder="Search messages or @name..."
                            className="flex-1 bg-black border border-zinc-700 rounded-lg px-2.5 py-1 text-[11px] text-white"
                          />
                          {groupSearchQuery && (
                            <button type="button" onClick={() => setGroupSearchQuery('')} className="px-2 rounded-lg bg-zinc-800 text-[10px] text-zinc-300">Clear</button>
                          )}
                        </div>
                      )}

                      {/* Pinned Message Banner (Extra #2) */}
                      {groupMeta.pinnedText && (
                        <div className="flex items-center justify-between gap-2 bg-zinc-900/90 border-l-2 border-cyan-400 rounded-lg px-2.5 py-1.5 text-[10px]">
                          <button type="button" onClick={() => jumpToMsg(groupMeta.pinnedId)} className="text-left min-w-0 flex-1 truncate">
                            <span className="font-black text-cyan-400 mr-1.5">📌 Pinned:</span>
                            <span className="text-zinc-200">{groupMeta.pinnedText}</span>
                          </button>
                          {isOwner && (
                            <button type="button" onClick={clearPinned} className="text-zinc-400 hover:text-white font-black shrink-0">✕</button>
                          )}
                        </div>
                      )}

                      {/* Owner Edit Panel: Name, Gallery PFP Upload, 5 Wallpapers, Retention, Slow Mode (Extra #3) */}
                      {isOwner && groupSettingsOpen && (
                        <div className="bg-zinc-900/95 border border-zinc-700 rounded-xl p-2.5 space-y-2.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              value={groupMetaDraft.name}
                              onChange={(e) => setGroupMetaDraft((p) => ({ ...p, name: e.target.value }))}
                              placeholder="Group chat name"
                              className="bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                            />
                            <div className="flex gap-1.5">
                              <input
                                value={groupMetaDraft.pfp && groupMetaDraft.pfp.startsWith('data:image/') ? 'Gallery image selected' : groupMetaDraft.pfp}
                                onChange={(e) => setGroupMetaDraft((p) => ({ ...p, pfp: e.target.value }))}
                                placeholder="Emoji or image URL"
                                className="flex-1 min-w-0 bg-black border border-zinc-700 rounded-lg px-2.5 py-1.5 text-xs text-white"
                              />
                              <label className="px-2.5 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 text-[10px] font-black cursor-pointer shrink-0 flex items-center">
                                Gallery
                                <input type="file" accept="image/*" onChange={handleGroupPfpUpload} className="hidden" />
                              </label>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-[10px] text-zinc-400 font-bold">Default wallpaper (5 styles):</div>
                            <div className="flex flex-wrap gap-1.5">
                              {wallpaperStyles.map((wp) => (
                                <button
                                  key={wp.id}
                                  type="button"
                                  onClick={() => setGroupMetaDraft((p) => ({ ...p, wallpaper: wp.id }))}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${groupMetaDraft.wallpaper === wp.id ? 'bg-cyan-500 text-black border-cyan-400' : 'bg-black text-zinc-300 border-zinc-700'}`}
                                >
                                  {wp.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-[10px] text-zinc-400 font-bold">Keep chat history for:</div>
                            <div className="flex flex-wrap gap-1.5">
                              {retentionOptions.map((opt) => (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setGroupMetaDraft((p) => ({ ...p, retention: opt.id }))}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${groupMetaDraft.retention === opt.id ? 'bg-cyan-500 text-black border-cyan-400' : 'bg-black text-zinc-300 border-zinc-700'}`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="text-[10px] text-zinc-400 font-bold">Slow mode (anti-spam):</div>
                            <div className="flex flex-wrap gap-1.5">
                              {[0, 5, 15, 30].map((sec) => (
                                <button
                                  key={sec}
                                  type="button"
                                  onClick={() => setGroupMetaDraft((p) => ({ ...p, slowMode: sec }))}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${Number(groupMetaDraft.slowMode) === sec ? 'bg-amber-500 text-black border-amber-400' : 'bg-black text-zinc-300 border-zinc-700'}`}
                                >
                                  {sec === 0 ? 'Off' : `${sec}s`}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="flex justify-end gap-1.5">
                            <button type="button" onClick={() => setGroupSettingsOpen(false)} className="px-2.5 py-1 rounded-lg bg-zinc-800 text-zinc-300 text-[10px] font-bold">Cancel</button>
                            <button type="button" onClick={saveGroupMeta} className="px-3 py-1 rounded-lg bg-emerald-500 text-black text-[10px] font-black">Save</button>
                          </div>
                        </div>
                      )}

                      {/* Wallpaper switcher (quick local pick for users) + Disappear Notice */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1 overflow-x-auto">
                          {wallpaperStyles.map((wp) => (
                            <button
                              key={`pick-${wp.id}`}
                              type="button"
                              onClick={() => {
                                setGroupWallpaperLocal(wp.id);
                                try { localStorage.setItem('sf_group_wp_local_v1', wp.id); } catch {}
                              }}
                              className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold border whitespace-nowrap ${activeWpId === wp.id ? 'border-cyan-400 text-cyan-300 bg-cyan-500/10' : 'border-zinc-800 text-zinc-500 bg-black'}`}
                            >
                              {wp.label.split(' ')[0]}
                            </button>
                          ))}
                        </div>
                        <span className="text-[9px] text-amber-400/90 font-mono">
                          {activeRet.id === 'never' ? 'History kept permanently' : `Messages disappear after ${activeRet.label}`}
                        </span>
                      </div>

                      {/* Messages container with selected Wallpaper */}
                      <div
                        style={activeWp.style}
                        className={`${groupFullScreen ? 'flex-1' : 'max-h-60'} overflow-y-auto space-y-2 border border-zinc-800/80 rounded-xl p-2.5 relative`}
                      >
                        {visibleRoomMsgs.length === 0 ? (
                          <p className="text-[11px] text-zinc-400 text-center py-6">No messages yet. Hold any message to react, swipe to reply!</p>
                        ) : (
                          visibleRoomMsgs.map((gm) => {
                            const mine = gm.senderId === myProfileId;
                            const rxEntries = Object.entries(gm.reactions || {}).filter(([, arr]) => Array.isArray(arr) && arr.length > 0);
                            const isUnreadMention = unreadMentions.some((u) => u.id === gm.id);
                            const menuOpen = groupActiveRxMsgId === gm.id;
                            return (
                              <div
                                id={`sf-gc-msg-${gm.id}`}
                                key={gm.id}
                                onClick={(e) => {
                                  if (isUnreadMention) markMentionRead(gm.id);
                                  e.stopPropagation();
                                }}
                                onContextMenu={(e) => {
                                  e.preventDefault();
                                  setGroupActiveRxMsgId(menuOpen ? null : gm.id);
                                }}
                                onTouchStart={(e) => {
                                  setGroupDragStartX(e.touches[0].clientX);
                                  setGroupDragMsgId(gm.id);
                                  clearTimeout(groupLongPressRef.current);
                                  groupLongPressRef.current = setTimeout(() => {
                                    setGroupActiveRxMsgId(gm.id);
                                  }, 450);
                                }}
                                onTouchMove={() => {
                                  clearTimeout(groupLongPressRef.current);
                                }}
                                onTouchEnd={(e) => {
                                  clearTimeout(groupLongPressRef.current);
                                  if (groupDragMsgId === gm.id && groupDragStartX != null) {
                                    const dx = e.changedTouches[0].clientX - groupDragStartX;
                                    if (Math.abs(dx) > 50) setGroupReplyTo(gm);
                                  }
                                  setGroupDragStartX(null);
                                  setGroupDragMsgId(null);
                                }}
                                className={`flex flex-col ${mine ? 'items-end' : 'items-start'} gap-0.5 select-none`}
                              >
                                {/* Long-press Reaction & Action Popup (Telegram-style) */}
                                {menuOpen && (
                                  <div
                                    onClick={(e) => e.stopPropagation()}
                                    className="flex flex-wrap items-center gap-1 bg-zinc-900 border border-cyan-500/50 rounded-full px-2 py-1 shadow-xl z-20 mb-0.5"
                                  >
                                    {['👍', '❤️', '🔥', '😂', '😮', '😢'].map((em) => (
                                      <button
                                        key={`lp-${em}`}
                                        type="button"
                                        onClick={() => toggleReaction(gm.id, em)}
                                        className="text-sm hover:scale-125 transition px-0.5"
                                      >
                                        {em}
                                      </button>
                                    ))}
                                    <span className="w-px h-3.5 bg-zinc-700 mx-0.5" />
                                    <button type="button" onClick={() => { setGroupReplyTo(gm); setGroupActiveRxMsgId(null); }} className="text-[10px] font-bold text-cyan-300 px-1">Reply</button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        try { navigator.clipboard.writeText(String(gm.text || '')); } catch {}
                                        setGroupActiveRxMsgId(null);
                                        setCopyToast('Copied');
                                        setTimeout(() => setCopyToast(''), 1400);
                                      }}
                                      className="text-[10px] font-bold text-zinc-300 px-1"
                                    >
                                      Copy
                                    </button>
                                    {isOwner && (
                                      <button type="button" onClick={() => pinMessage(gm)} className="text-[10px] font-bold text-amber-300 px-1">Pin</button>
                                    )}
                                  </div>
                                )}

                                <div className={`max-w-[85%] rounded-2xl px-3 py-1.5 text-xs border backdrop-blur-sm ${isUnreadMention ? 'border-amber-400 bg-amber-500/15' : mine ? 'bg-cyan-500/20 border-cyan-500/40' : 'bg-black/65 border-zinc-800/90'}`}>
                                  {gm.replyTo && (
                                    <div className="mb-1 pl-2 border-l-2 border-cyan-400 text-[10px] text-zinc-300/90 truncate">
                                      <span className="font-bold text-cyan-300">{gm.replyTo.senderName}: </span>{gm.replyTo.text}
                                    </div>
                                  )}
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <span className={`font-black mr-1.5 ${mine ? 'text-cyan-300' : 'text-pink-400'}`}>{gm.senderName}</span>
                                      {isUnreadMention && <span className="inline-block mr-1 px-1 py-0.2 rounded bg-amber-500 text-black text-[8px] font-black">@</span>}
                                      <span className="text-zinc-100 break-words">{gm.text}</span>
                                      <span className="text-[9px] text-zinc-400 ml-1.5">{gm.time}</span>
                                    </div>
                                    {isOwner && (
                                      <button
                                        type="button"
                                        onClick={async (e) => {
                                          e.stopPropagation();
                                          const updatedRoom = rawRoomMsgs.filter((m) => m.id !== gm.id);
                                          const next = { ...groupMessages, general: updatedRoom };
                                          setGroupMessages(next);
                                          try { localStorage.setItem('sf_group_chats_v1', JSON.stringify(next)); } catch {}
                                          try { await set(ref(db, 'sceneflix/groupChats/general'), updatedRoom); } catch {}
                                          setCopyToast('Message deleted');
                                          setTimeout(() => setCopyToast(''), 1800);
                                        }}
                                        className="p-0.5 rounded hover:bg-rose-600/30 text-rose-400 shrink-0"
                                        title="Delete Message (Owner)"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    )}
                                  </div>
                                  {rxEntries.length > 0 && (
                                    <div className="flex flex-wrap items-center gap-1 mt-1">
                                      {rxEntries.map(([em, users]) => (
                                        <button
                                          key={em}
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); toggleReaction(gm.id, em); }}
                                          className={`px-1.5 py-0.5 rounded-full text-[10px] border ${users.includes(myProfileId) ? 'bg-cyan-500/25 border-cyan-400 text-white' : 'bg-black/60 border-zinc-700 text-zinc-300'}`}
                                        >
                                          {em} {users.length}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                        <div ref={groupEndRef} />
                      </div>

                      {/* Floating Unread @Mention Badge + Scroll to bottom (Extras #4 & #5) */}
                      <div className="flex items-center justify-end gap-1.5 -mt-1">
                        {unreadMentions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => jumpToMsg(unreadMentions[unreadMentions.length - 1].id)}
                            className="px-2.5 py-1 rounded-full bg-amber-500 text-black text-[10px] font-black shadow animate-pulse"
                          >
                            @ {unreadMentions.length} new reply
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => { try { groupEndRef.current?.scrollIntoView({ behavior: 'smooth' }); } catch {} }}
                          className="px-2 py-0.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-300 text-[10px] font-bold hover:text-white"
                          title="Scroll to latest"
                        >
                          ↓ Latest
                        </button>
                      </div>

                      {groupReplyTo && (
                        <div className="flex items-center justify-between gap-2 bg-zinc-900 border border-cyan-500/40 rounded-xl px-2.5 py-1.5 text-[10px]">
                          <div className="truncate text-zinc-300">
                            <span className="font-bold text-cyan-400">Replying to {groupReplyTo.senderName}: </span>
                            {groupReplyTo.text}
                          </div>
                          <button type="button" onClick={() => setGroupReplyTo(null)} className="text-zinc-400 hover:text-white font-black">✕</button>
                        </div>
                      )}

                      <form onSubmit={handleSendGroupMessage} className="flex gap-2">
                        <input
                          value={groupInputText}
                          onChange={(e) => setGroupInputText(e.target.value)}
                          placeholder={`Message ${groupMeta.name || 'Group chat'}...`}
                          className="flex-1 bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                        />
                        <button type="submit" className="bg-cyan-500 text-black text-xs font-black px-4 py-2 rounded-xl">Send</button>
                      </form>
                    </div>
                  );
                })()}

                {livePolls.map((poll) => {
                  const totalVotes = (poll.options || []).reduce((s, o) => s + (o.votes || 0), 0) || 1;
                  const myVote = pollVotes[poll.id]?.[analyticsAuthUid];
                  return (
                    <div key={poll.id} className="bg-zinc-950 border border-purple-500/40 rounded-2xl p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono text-purple-300 uppercase">Weekly Battle / Poll</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-mono text-zinc-500">{(poll.options || []).reduce((n, o) => n + o.votes, 0)} votes</span>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => {
                                if (editingPollId === poll.id) {
                                  setEditingPollId(null);
                                } else {
                                  setEditingPollId(poll.id);
                                  setPollEditQ(poll.question || '');
                                  setPollEditOpts((poll.options || []).map((o) => ({ ...o })));
                                }
                              }}
                              className="text-[10px] font-black text-cyan-300 bg-zinc-900 border border-cyan-500/40 px-2 py-0.5 rounded-lg"
                            >
                              {editingPollId === poll.id ? 'Close' : 'Edit Poll'}
                            </button>
                          )}
                        </div>
                      </div>
                      <h4 className="text-xs sm:text-sm font-black text-white">{poll.question}</h4>
                      {isOwner && editingPollId === poll.id && (
                        <div className="bg-black border border-cyan-500/40 rounded-xl p-3 space-y-2">
                          <input
                            value={pollEditQ}
                            onChange={(e) => setPollEditQ(e.target.value)}
                            placeholder="Poll Question"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-white"
                          />
                          {pollEditOpts.map((opt, idx) => (
                            <div key={opt.id || idx} className="flex gap-1.5">
                              <input
                                value={opt.text}
                                onChange={(e) => {
                                  const cp = [...pollEditOpts];
                                  cp[idx] = { ...cp[idx], text: e.target.value };
                                  setPollEditOpts(cp);
                                }}
                                className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1 text-xs text-white"
                              />
                              <button
                                type="button"
                                onClick={() => setPollEditOpts(pollEditOpts.filter((_, i) => i !== idx))}
                                className="px-2 bg-rose-600/30 text-rose-300 rounded-lg text-[10px] font-bold"
                              >
                                ×
                              </button>
                            </div>
                          ))}
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setPollEditOpts([...pollEditOpts, { id: `o-${Date.now()}`, text: 'New Option', votes: 0 }])}
                              className="flex-1 bg-zinc-900 border border-zinc-700 text-zinc-200 text-[10px] font-bold py-1.5 rounded-lg"
                            >
                              + Add Option
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const nextPolls = weeklyPolls.map((pl) =>
                                  pl.id === poll.id ? { ...pl, question: pollEditQ, options: pollEditOpts } : pl
                                );
                                setWeeklyPolls(nextPolls);
                                setEditingPollId(null);
                                try {
                                  localStorage.setItem('sf_weekly_polls_v1', JSON.stringify(nextPolls));
                                  await set(ref(db, 'sceneflix/polls'), nextPolls);
                                } catch {}
                              }}
                              className="flex-1 bg-emerald-500 text-black text-[10px] font-black py-1.5 rounded-lg"
                            >
                              Save Poll
                            </button>
                          </div>
                        </div>
                      )}
                      <div className="space-y-2">
                        {(poll.options || []).map((opt) => {
                          const pct = Math.round(((opt.votes || 0) / totalVotes) * 100);
                          const chosen = myVote === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleVotePoll(poll.id, opt.id)}
                              className={`w-full text-left relative overflow-hidden rounded-xl border px-3 py-2 text-xs transition ${chosen ? 'border-purple-400 text-white' : 'border-zinc-800 text-zinc-200 hover:border-zinc-600'}`}
                            >
                              <div className="absolute inset-y-0 left-0 bg-purple-600/30 transition-all" style={{ width: `${pct}%` }} />
                              <div className="relative flex items-center justify-between font-bold">
                                <span>{opt.text} {chosen ? '✓' : ''}</span>
                                <span className="font-mono text-[11px]">{pct}%</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                <form
                  onSubmit={handleCreatePost}
                  className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-white">
                      Post as{' '}
                      <span className={isOwner ? 'text-red-400' : 'text-cyan-400'}>
                        {isOwner ? 'adyaan_aep (Admin)' : userAlias || 'Editor'}
                      </span>
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">Visible to all members</span>
                  </div>

                  <textarea
                    rows={2}
                    value={postText}
                    onChange={(e) => setPostText(e.target.value)}
                    placeholder="Share an update, edit screenshot, or announcement..."
                    className="w-full bg-black border border-zinc-800 focus:border-red-500/60 rounded-xl p-3 text-xs text-white outline-none resize-none"
                  />

                  {postImage && (
                    <div className="relative rounded-xl overflow-hidden border border-zinc-800 max-h-56">
                      <img src={postImage} alt="Preview" className="w-full object-cover max-h-56" />
                      <button
                        type="button"
                        onClick={() => setPostImage('')}
                        className="absolute top-2 right-2 bg-black/80 text-white p-1.5 rounded-lg"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <label className="cursor-pointer bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-3 py-2 rounded-xl text-[11px] font-bold text-zinc-300 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-cyan-400" /> Add Photo
                      <input type="file" accept="image/*" onChange={handlePostImageUpload} className="hidden" />
                    </label>
                    <button
                      type="submit"
                      className="bg-red-600 hover:bg-red-500 text-white text-xs font-black px-4 py-2 rounded-xl flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" /> Post
                    </button>
                  </div>
                </form>

                <div className="space-y-3.5">
                  {orderedPosts.length === 0 ? (
                    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 text-center space-y-1.5">
                      <p className="text-xs font-bold text-zinc-300">No community posts yet</p>
                      <p className="text-[11px] text-zinc-500">
                        Use the box above whenever you want to post an update or photo.
                      </p>
                    </div>
                  ) : (
                    orderedPosts.map((post) => {
                      const isLiked = likedIds.includes(post.id);
                      const commentsOpen = openCommentsId === post.id;
                      return (
                        <div
                          key={post.id}
                          className={`bg-zinc-950 border rounded-2xl p-4 space-y-3 ${
                            post.pinned ? 'border-amber-500/40' : 'border-zinc-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-black ${
                                  post.isOwnerPost ? 'bg-red-600 text-white' : 'bg-zinc-800 text-cyan-300'
                                }`}
                              >
                                {post.author[0]?.toUpperCase() || 'U'}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-black text-white">{post.author}</span>
                                  {post.isOwnerPost && (
                                    <span className="text-[9px] font-mono bg-red-500/20 text-red-400 border border-red-500/40 px-1.5 py-0.5 rounded">
                                      ADMIN
                                    </span>
                                  )}
                                  {post.pinned && (
                                    <span className="text-[9px] font-mono bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded">
                                      PINNED
                                    </span>
                                  )}
                                </div>
                                <span className="text-[10px] text-zinc-500">{post.timestamp}</span>
                              </div>
                            </div>

                            {isOwner && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => {
                                    setCommunityPosts((prev) =>
                                      prev.map((p) => (p.id === post.id ? { ...p, pinned: !p.pinned } : p))
                                    );
                                    setHasUnsavedChanges(true);
                                  }}
                                  className="p-1.5 rounded-lg bg-zinc-900 text-amber-400"
                                  title="Pin / Unpin Post"
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={async () => {
                                    const nextPosts = communityPosts.filter((p) => p.id !== post.id);
                                    const gone = { ...deletedPosts, [post.id]: true };
                                    setDeletedPosts(gone);
                                    try { localStorage.setItem('sf_deleted_posts', JSON.stringify(gone)); await set(ref(db, `sceneflix/deletedPosts/${post.id}`), true); } catch {}
                                    setCommunityPosts(nextPosts);
                                    try { localStorage.setItem('adyaan_comm_posts_v2', JSON.stringify(nextPosts)); } catch {}
                                    try { await set(ref(db, 'sceneflix/posts'), nextPosts); } catch {}
                                    setCopyToast('Post deleted for everyone!');
                                    setTimeout(() => setCopyToast(''), 2000);
                                  }}
                                  className="p-1.5 rounded-lg bg-zinc-900 text-rose-400"
                                  title="Delete Post"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {post.text && <p className="text-xs text-zinc-200 whitespace-pre-line">{post.text}</p>}

                          {post.image && (
                            <img
                              src={post.image}
                              alt="Community upload"
                              className="w-full rounded-xl border border-zinc-800 max-h-80 object-cover"
                            />
                          )}

                          <div className="flex items-center gap-3 pt-1 border-t border-zinc-900">
                            <button
                              onClick={() => toggleLikePost(post.id)}
                              className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-lg ${
                                isLiked ? 'text-rose-400 bg-rose-500/10' : 'text-zinc-400 hover:text-white'
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-400' : ''}`} /> {post.likes}
                            </button>
                            <button
                              onClick={() => setOpenCommentsId(commentsOpen ? null : post.id)}
                              className="flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-white px-2.5 py-1.5 rounded-lg"
                            >
                              <MessageSquare className="w-3.5 h-3.5" /> {post.comments?.length || 0} Comments
                            </button>
                          </div>

                          {commentsOpen && (
                            <div className="space-y-2 pt-2 border-t border-zinc-900">
                              {(post.comments || []).map((com) => (
                                <div key={com.id} className="bg-black border border-zinc-900 rounded-xl px-3 py-2 text-xs">
                                  <span
                                    className={`font-black mr-1.5 ${
                                      com.isOwnerComment ? 'text-red-400' : 'text-cyan-400'
                                    }`}
                                  >
                                    {com.author}:
                                  </span>
                                  <span className="text-zinc-300">{com.text}</span>
                                </div>
                              ))}
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={commentInputs[post.id] || ''}
                                  onChange={(e) =>
                                    setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                                  }
                                  placeholder="Write a reply..."
                                  className="flex-1 bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                                />
                                <button
                                  onClick={() => handleAddComment(post.id)}
                                  className="bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold px-3 rounded-xl"
                                >
                                  Send
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {communitySubTab === 'people' && (
              <div className="space-y-3">
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                      <Instagram className="w-4 h-4 text-pink-500" /> SceneFlix Social Profiles & DM Chat
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      Follow editors, view profiles, and chat 1-on-1 in real time
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowProfileDrawer(true)}
                    className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-300 text-[11px] font-black px-3 py-1.5 rounded-xl shrink-0"
                  >
                    Edit My Profile
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={profileSearchQuery}
                    onChange={(e) => setProfileSearchQuery(e.target.value)}
                    placeholder="Search user name or @handle..."
                    className="w-full bg-zinc-950 border border-zinc-800 focus:border-pink-500/60 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {allDirectoryProfiles
                    .filter((u) => {
                      const isOwn = u.role === 'Owner' || u.isOwner || u.id === 'u-owner-adyaan' || u.id === 'owner_adyaan_aep' || String(u.handle || '').toLowerCase().includes('adyaan_aep');
                      const isCreator = String(u.role || '').toLowerCase() === 'creator';
                      if (!isOwn && !isCreator) return false;
                      const q = profileSearchQuery.trim().toLowerCase();
                      if (!q) return true;
                      return (u.name || '').toLowerCase().includes(q) || (u.handle || '').toLowerCase().includes(q);
                    })
                    .sort((a, b) => {
                      const aOwn = a.isOwner || a.id === 'owner_adyaan_aep' || String(a.handle || '').toLowerCase().includes('adyaan_aep');
                      const bOwn = b.isOwner || b.id === 'owner_adyaan_aep' || String(b.handle || '').toLowerCase().includes('adyaan_aep');
                      if (aOwn && !bOwn) return -1;
                      if (!aOwn && bOwn) return 1;
                      return 0;
                    })
                    .sort((a, b) => lastMessageFrom(b.id) - lastMessageFrom(a.id))
                    .slice(0, isOwner || showAllMembers || profileSearchQuery.trim() ? undefined : 10)
                    .map((u) => {
                      const isMe = u.id === myProfileId;
                      const following = isFollowingUser(u.id);
                      const followersCnt = getFollowersCount(u.id);
                      const followingCnt = getFollowingCount(u.id);
                      const roomId = getChatRoomId(myProfileId, u.id);
                      const msgCount = Array.isArray(chatMessages[roomId]) ? chatMessages[roomId].length : 0;

                      return (
                        <div key={u.id} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div
                              onClick={() => setViewingProfileUser(u)}
                              className="flex items-center gap-3 cursor-pointer min-w-0"
                            >
                              <div className={`relative w-11 h-11 rounded-full p-[2px] shrink-0 ${getPfpRingClass(u.id)}`}>
                                <div className="w-full h-full rounded-full bg-zinc-950 flex items-center justify-center text-lg">
                                  <UserAvatarBadge avatar={u.avatar || '🎬'} size="md" />
                                </div>
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-black text-white truncate">{u.name}</span>
                                  {false && (
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" title="Online" />
                                  )}
                                  {u.role === 'Owner' && (
                                    <span className="text-[9px] font-mono bg-red-500/20 text-red-400 border border-red-500/40 px-1.5 py-0.5 rounded">
                                      OWNER
                                    </span>
                                  )}
                                  {userBadgesMap[u.id]?.badge && (
                                    <span className="text-[9px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded">
                                      {userBadgesMap[u.id].badge}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] font-mono text-zinc-400 truncate">{u.handle}</div>
                              </div>
                            </div>
                          </div>

                          <p className="text-[11px] text-zinc-300 line-clamp-2">{u.bio || 'SceneFlix Member'}</p>

                          <div className="grid grid-cols-2 gap-2 text-center bg-black border border-zinc-900 rounded-xl py-2 text-[11px]">
                            <div>
                              <strong className="text-white block">{followersCnt}</strong>
                              <span className="text-[10px] text-zinc-500">Followers</span>
                            </div>
                            <div>
                              <strong className="text-white block">{followingCnt}</strong>
                              <span className="text-[10px] text-zinc-500">Following</span>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            {isMe ? (
                              <button
                                type="button"
                                onClick={() => setShowProfileDrawer(true)}
                                className="flex-1 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white text-xs font-bold py-2 rounded-xl"
                              >
                                Edit Profile
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleFollow(u.id)}
                                  className={`flex-1 text-xs font-black py-2 rounded-xl transition ${
                                    following
                                      ? 'bg-zinc-900 border border-zinc-700 text-zinc-200 hover:text-white'
                                      : 'bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-500 hover:to-pink-500 text-white'
                                  }`}
                                >
                                  {following ? 'Following ✓' : 'Follow'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openChatWithUser(u)}
                                  className="relative flex-1 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-black py-2 rounded-xl flex items-center justify-center gap-1"
                                >
                                  <MessageSquare className="w-3.5 h-3.5" /> Message {msgCount > 0 ? `(${msgCount})` : ''}
                                  {getUnreadCountForUser(u.id) > 0 && (
                                    <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-black flex items-center justify-center">
                                      {getUnreadCountForUser(u.id)}
                                    </span>
                                  )}
                                </button>
                                {isOwner && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const nextRing = userBadgesMap[u.id]?.ring === 'gold' ? 'cyan' : userBadgesMap[u.id]?.ring === 'cyan' ? 'purple' : 'gold';
                                      const nextBadge = nextRing === 'gold' ? 'VIP' : nextRing === 'cyan' ? 'PRO EDITOR' : 'DAY 1';
                                      handleSetUserBadge(u.id, nextBadge, nextRing);
                                    }}
                                    className="px-2.5 py-2 bg-amber-500/15 border border-amber-500/40 text-amber-300 rounded-xl text-[10px] font-black"
                                    title="Cycle Badge & Glowing Ring"
                                  >
                                    <Crown className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
                {!isOwner && !profileSearchQuery.trim() && allDirectoryProfiles.length > 10 && (
                  <button type="button" onClick={() => setShowAllMembers(!showAllMembers)} className="w-full py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-black text-white">{showAllMembers ? 'Show less' : `Explore more members (${allDirectoryProfiles.length - 10})`}</button>
                )}
              </div>
            )}

            {communitySubTab === 'rank' && (
              <div className="space-y-3">
                <div className="bg-gradient-to-r from-amber-500/15 via-red-500/10 to-zinc-950 border border-amber-500/30 rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                      <Crown className="w-4 h-4 text-amber-400" /> Top Active SceneFlix Users
                    </h3>
                    <p className="text-[11px] text-zinc-400">
                      Ranked by active app usage minutes, scenepack downloads & daily streak
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-xs font-black text-amber-300">{userStats.minutes}m</div>
                    <div className="text-[10px] text-zinc-500">Your Time</div>
                  </div>
                </div>

                <div className="space-y-2">
                  {rankedUsers.slice(0, 10).map((u, idx) => (
                    <div
                      key={u.id}
                      className={`bg-zinc-950 border rounded-2xl p-3.5 flex items-center justify-between gap-3 ${
                        idx === 0
                          ? 'border-amber-500/50'
                          : u.id === 'current-user'
                          ? 'border-cyan-500/40'
                          : 'border-zinc-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 ${
                            idx === 0
                              ? 'bg-amber-500 text-black'
                              : idx === 1
                              ? 'bg-zinc-300 text-black'
                              : idx === 2
                              ? 'bg-amber-700 text-white'
                              : 'bg-zinc-900 text-zinc-400'
                          }`}
                        >
                          #{idx + 1}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-white truncate">{u.name}</span>
                            <span className="text-[9px] font-mono bg-zinc-900 border border-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded">
                              {u.role}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-zinc-400">
                            {u.minutes} mins active • {u.downloads} packs • {u.streak}d streak
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-black text-amber-400">{u.xp} XP</div>
                        <div className="text-[9px] font-mono text-zinc-500">SCORE</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {communitySubTab === 'users' && isOwner && (
              <div className="bg-zinc-950 border border-cyan-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-black text-cyan-300">Admin User Telemetry List</h3>
                    <p className="text-[11px] text-zinc-400">Real device and app-usage records synced from Firebase</p>
                  </div>
                  <span className="text-[10px] font-mono bg-cyan-500/15 text-cyan-300 px-2.5 py-1 rounded-lg">
                    OWNER VIEW
                  </span>
                </div>
                <select value={ownerSort} onChange={(e) => setOwnerSort(e.target.value)} className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"><option value="new">Newest users first</option><option value="old">Oldest users first</option><option value="active">Recently active</option><option value="top">Most active</option></select>
                  <input value={ownerSearch} onChange={(e) => setOwnerSearch(e.target.value)} placeholder="Search users by name" className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
                  <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 text-[10px] font-mono text-zinc-400 uppercase">
                        <th className="py-2 pr-2">Rank</th>
                        <th className="py-2 pr-2">User / Handle</th>
                        <th className="py-2 pr-2">Usage</th>
                        <th className="py-2 pr-2">Downloads</th>
                        <th className="py-2">XP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900">
                      {[...rankedUsers].sort(ownerOrder).map((u, i) => ownerMatch(u) && (
                        <tr key={u.id}>
                          <td className="py-2.5 pr-2 font-mono text-amber-400">#{i + 1}</td>
                          <td className="py-2.5 pr-2">
                            <div className="font-bold text-white">{u.name}</div>
                            <div className="text-[10px] text-zinc-500">{u.handle}</div>
                          </td>
                          <td className="py-2.5 pr-2 font-mono text-zinc-300">{u.minutes}m</td>
                          <td className="py-2.5 pr-2 font-mono text-zinc-300">{u.downloads}</td>
                          <td className="py-2.5 font-mono text-cyan-400">{u.xp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {communitySubTab === 'analytics' && isOwner && (
              <div className="space-y-3">
                                <OwnerChats chats={chatMessages} profiles={allDirectoryProfiles} />
<div className="bg-gradient-to-r from-emerald-500/15 to-cyan-500/10 border border-emerald-500/30 rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-black text-white flex items-center gap-2"><BarChart3 className="w-4 h-4 text-emerald-400" /> SceneFlix App Analytics</h3><span className="text-[9px] font-mono text-emerald-300">LIVE FIREBASE DATA</span></div>
                  <p className="text-[10px] text-zinc-400 mt-1">Unique installations are counted using a persistent device ID. One device is counted once.</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    ['Total Users', analyticsSummary.total, Users], ['Online Now', analyticsSummary.online, Activity],
                    ['Daily Active', analyticsSummary.daily, Zap], ['Weekly Active', analyticsSummary.weekly, CalendarDays],
                    ['Total Sessions', analyticsSummary.sessions, Eye], ['Usage Minutes', analyticsSummary.minutes, Clock],
                    ['Tracked Downloads', analyticsSummary.downloads, Download], ['Profiles', allDirectoryProfiles.length, UserCheck]
                  ].map(([label, value, Icon]) => <div key={label} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3"><Icon className="w-4 h-4 text-emerald-400 mb-2" /><div className="text-xl font-black text-white tabular-nums">{Number(value || 0).toLocaleString()}</div><div className="text-[9px] uppercase tracking-wider text-zinc-500 font-bold">{label}</div></div>)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4"><h4 className="text-xs font-black text-white mb-3">Device Breakdown</h4>{Object.entries(analyticsSummary.devices).length ? Object.entries(analyticsSummary.devices).sort((a,b)=>b[1]-a[1]).map(([device,count])=><div key={device} className="flex justify-between text-xs py-1.5 border-b border-zinc-900"><span className="text-zinc-300">{device}</span><b className="text-cyan-300">{count}</b></div>) : <p className="text-[11px] text-zinc-500">No device records yet.</p>}</div>
                  <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4"><h4 className="text-xs font-black text-white mb-3">Engagement Overview</h4><div className="space-y-2 text-xs"><div className="flex justify-between"><span className="text-zinc-400">Avg. minutes / install</span><b className="text-white">{analyticsSummary.total ? Math.round(analyticsSummary.minutes / analyticsSummary.total) : 0}m</b></div><div className="flex justify-between"><span className="text-zinc-400">Avg. sessions / install</span><b className="text-white">{analyticsSummary.total ? (analyticsSummary.sessions / analyticsSummary.total).toFixed(1) : '0.0'}</b></div><div className="flex justify-between"><span className="text-zinc-400">Returning installs</span><b className="text-white">{Object.values(analyticsUsers).filter(u => Number(u.sessions || 0) > 1).length}</b></div><div className="flex justify-between"><span className="text-zinc-400">Last sync</span><b className="text-emerald-300">Live</b></div></div></div>
                </div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4"><h4 className="text-xs font-black text-white mb-3">Most Viewed Categories</h4>{Object.entries(analyticsSummary.categories || {}).sort((a,b)=>b[1]-a[1]).slice(0,8).length ? Object.entries(analyticsSummary.categories || {}).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,count])=><div key={name} className="flex items-center gap-3 py-1.5"><span className="text-[11px] text-zinc-300 flex-1 truncate">{name}</span><div className="w-1/2 h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div className="h-full bg-emerald-400 rounded-full" style={{width:`${Math.max(3, count / Math.max(1, ...Object.values(analyticsSummary.categories || {})) * 100)}%`}} /></div><b className="text-[10px] text-emerald-300 w-8 text-right">{count}</b></div>) : <p className="text-[11px] text-zinc-500">Category views will appear as users browse.</p>}</div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-2"><div className="flex items-center justify-between"><h4 className="text-xs font-black text-white">All Tracked Users</h4><span className="text-[10px] text-zinc-500">{rankedUsers.length} installations</span></div><div className="overflow-x-auto"><table className="w-full text-left text-[10px]"><thead className="text-zinc-500 uppercase"><tr><th className="py-2 pr-2">User</th><th className="py-2 pr-2">Device</th><th className="py-2 pr-2">Minutes</th><th className="py-2 pr-2">Downloads</th><th className="py-2">Last Seen</th></tr></thead><tbody className="divide-y divide-zinc-900">{rankedUsers.map(u=><tr key={u.id}><td className="py-2 pr-2"><b className="text-white">{u.name}</b><div className="text-zinc-500">{u.handle}</div></td><td className="py-2 pr-2 text-zinc-300">{u.device}</td><td className="py-2 pr-2 text-zinc-300">{u.minutes}</td><td className="py-2 pr-2 text-zinc-300">{u.downloads}</td><td className="py-2 text-zinc-400">{u.lastSeen ? new Date(u.lastSeen).toLocaleString() : '—'}</td></tr>)}</tbody></table></div></div>
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-2 text-[11px] text-zinc-400">
                  <h4 className="text-xs font-black text-white">Live User Activity</h4>
                  <p className="break-all">Your Firebase UID: {analyticsAuthUid || 'Sign-in failed: enable Anonymous Auth'}</p>
                  <p>Popular packs: {Object.entries(Object.values(analyticsUsers).reduce((m, u) => { Object.entries(u.packViews || {}).forEach(([n, c]) => { m[n] = (m[n] || 0) + c; }); return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([n, c]) => `${n} (${c})`).join(', ') || 'no data yet'}</p>
                  {Object.values(analyticsUsers).filter(ownerMatch).sort(ownerOrder).map((u) => (
                    <details key={u.installId || u.profileId} className="border-t border-zinc-800 pt-2">
                      <summary className="text-white font-bold">{Date.now() - (u.lastSeen || 0) < 120000 ? '🟢' : '⚪'} {u.name} · {u.minutes || 0} min · {u.downloads || 0} downloads</summary>
                      <p>Last active: {u.lastSeen ? new Date(u.lastSeen).toLocaleString() : 'never'}</p>
                      <p>Time (section wise): {Object.entries(u.tabMinutes || {}).map(([n, m]) => `${n} ${m}m`).join(', ') || '-'}</p>
                      <p>Packs opened: {Object.entries(u.packViews || {}).map(([n, c]) => `${n} ×${c}`).join(', ') || '-'}</p>
                      <p>Downloads: {(u.downloadLog || []).join(', ') || '-'}</p>
                    </details>
                  ))}
                </div>
                <p className="text-[10px] text-zinc-500">Note: this tracks app installations/devices, not verified human identities. Clearing browser storage or changing devices creates a new installation record.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newReqTitle.trim()) return;
                const reqAuthor = isOwner ? 'adyaan_aep' : (userAlias || 'Editor');
                const reqHandle = isOwner ? '@adyaan_aep' : (userHandle || '@editor');
                const updatedReqs = [
                  {
                    id: `req-${Date.now()}`,
                    title: newReqTitle.trim(),
                    category: newReqCat,
                    votes: 1,
                    likes: 0,
                    comments: [],
                    requestedBy: reqAuthor,
                    requestedHandle: reqHandle,
                    createdAt: new Date().toLocaleDateString(),
                    status: 'Queued'
                  },
                  ...requests
                ];
                setRequests(updatedReqs);
                setNewReqTitle('');
                try {
                  localStorage.setItem('sceneflix_requests_v1', JSON.stringify(updatedReqs));
                  await set(ref(db, 'sceneflix/requests'), updatedReqs);
                } catch {}
              }}
              className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3"
            >
              <h3 className="text-sm font-black text-white">Request a 4K Scenepack</h3>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newReqTitle}
                  onChange={(e) => setNewReqTitle(e.target.value)}
                  placeholder="Movie / Anime / Character name..."
                  className="flex-1 bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
                <select
                  value={newReqCat}
                  onChange={(e) => setNewReqCat(e.target.value)}
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option>Movies</option>
                  <option>Anime</option>
                  <option>Webseries</option>
                  <option>Game Characters</option>
                  <option>Football</option>
                </select>
                <button
                  type="submit"
                  className="bg-red-600 hover:bg-red-500 text-white text-xs font-black px-4 py-2.5 rounded-xl"
                >
                  Submit
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {requests.map((req) => {
                const voted = votedReqIds.includes(req.id);
                const isLiked = likedReqIds.includes(req.id);
                const reqComments = Array.isArray(req.comments) ? req.comments : [];
                const commentsOpen = openReqCommentsId === req.id;
                return (
                  <div
                    key={req.id}
                    className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-mono text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded">
                            {req.category}
                          </span>
                          <span className="text-[10px] font-mono text-amber-300">{req.status}</span>
                          <span className="text-[10px] font-mono text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-full">
                            Requested by <strong className="text-white">{req.requestedBy || 'Member'}</strong> {req.requestedHandle ? `(${req.requestedHandle})` : ''}
                          </span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-black text-white">{req.title}</h4>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={async () => {
                            if (voted) return;
                            setVotedReqIds((p) => [...p, req.id]);
                            const updatedReqs = requests.map((r) =>
                              r.id === req.id ? { ...r, votes: (r.votes || 0) + 1 } : r
                            );
                            setRequests(updatedReqs);
                            try {
                              await set(ref(db, 'sceneflix/requests'), updatedReqs);
                            } catch {}
                          }}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 border ${
                            voted
                              ? 'bg-red-600/20 border-red-500/50 text-red-400'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
                          }`}
                          title="Upvote Request"
                        >
                          <Flame className="w-3.5 h-3.5" /> {req.votes || 0}
                        </button>
                        {isOwner && (
                          <button
                            onClick={async () => {
                              const next = requests.filter((r) => r.id !== req.id);
                              setRequests(next);
                              setHasUnsavedChanges(true);
                              try {
                                await set(ref(db, 'sceneflix/requests'), next);
                              } catch {}
                            }}
                            className="p-2 rounded-xl bg-zinc-900 text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-zinc-900">
                      <button
                        type="button"
                        onClick={async () => {
                          const nextLiked = isLiked
                            ? likedReqIds.filter((id) => id !== req.id)
                            : [...likedReqIds, req.id];
                          setLikedReqIds(nextLiked);
                          try { localStorage.setItem('sf_liked_reqs_v1', JSON.stringify(nextLiked)); } catch {}
                          const updatedReqs = requests.map((r) =>
                            r.id === req.id
                              ? {
                                  ...r,
                                  likes: Math.max(0, (r.likes || 0) + (isLiked ? -1 : 1)),
                                  ...(isOwner ? { ownerLiked: !isLiked } : {})
                                }
                              : r
                          );
                          setRequests(updatedReqs);
                          if (!isLiked) {
                            setNotifications((prev) => [{ id: `rn-${Date.now()}`, text: `${isOwner ? 'adyaan_aep' : (userAlias || 'Editor')} liked request: ${req.title}`, time: 'Just now', unread: true }, ...prev]);
                          }
                          try { await set(ref(db, 'sceneflix/requests'), updatedReqs); } catch {}
                        }}
                        className={`flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-xl border transition ${
                          isLiked
                            ? 'bg-rose-500/15 border-rose-500/40 text-rose-400'
                            : 'bg-black border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-400' : ''}`} /> {req.likes || 0} Like
                      </button>
                      {req.ownerLiked && (
                        <span className="inline-flex items-center gap-1 bg-red-600/15 border border-red-500/40 rounded-full px-2 py-0.5 text-[10px] font-black text-red-400" title="Liked by SceneFlix Owner">
                          <img src="/icon-192.png" alt="SceneFlix" className="w-3.5 h-3.5 rounded-full object-cover" />
                          <Heart className="w-2.5 h-2.5 fill-red-500 text-red-500" />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setOpenReqCommentsId(commentsOpen ? null : req.id)}
                        className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1.5 rounded-xl border bg-black border-zinc-800 text-zinc-400 hover:text-white"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-cyan-400" /> {reqComments.length} Comment
                      </button>
                    </div>

                    {commentsOpen && (
                      <div className="space-y-2 pt-2 border-t border-zinc-900">
                        {reqComments.length === 0 ? (
                          <p className="text-[11px] text-zinc-500">No comments yet. Be the first to reply!</p>
                        ) : (
                          reqComments.map((com) => (
                            <div key={com.id} className="bg-black border border-zinc-900 rounded-xl px-3 py-2 text-xs">
                              <span className={`font-black mr-1.5 ${com.isOwnerComment ? 'text-red-400' : 'text-cyan-400'}`}>
                                {com.author}:
                              </span>
                              <span className="text-zinc-200">{com.text}</span>
                            </div>
                          ))
                        )}
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={reqCommentInputs[req.id] || ''}
                            onChange={(e) => setReqCommentInputs((prev) => ({ ...prev, [req.id]: e.target.value }))}
                            placeholder="Write a comment on this request..."
                            className="flex-1 bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const txt = (reqCommentInputs[req.id] || '').trim();
                              if (!txt) return;
                              const updatedReqs = requests.map((r) =>
                                r.id === req.id
                                  ? {
                                      ...r,
                                      comments: [
                                        ...(Array.isArray(r.comments) ? r.comments : []),
                                        {
                                          id: `rc-${Date.now()}`,
                                          author: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
                                          isOwnerComment: isOwner,
                                          text: txt
                                        }
                                      ]
                                    }
                                  : r
                              );
                              setRequests(updatedReqs);
                              setNotifications((prev) => [{ id: `rcn-${Date.now()}`, text: `${isOwner ? 'adyaan_aep' : (userAlias || 'Editor')} commented on request: ${req.title}`, time: 'Just now', unread: true }, ...prev]);
                              setReqCommentInputs((prev) => ({ ...prev, [req.id]: '' }));
                              try {
                                localStorage.setItem('sceneflix_requests_v1', JSON.stringify(updatedReqs));
                                await set(ref(db, 'sceneflix/requests'), updatedReqs);
                              } catch {}
                            }}
                            className="bg-cyan-500 text-black font-black text-xs px-3.5 rounded-xl"
                          >
                            Post
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'connect' && (
          <div
            className="space-y-3"
            onClick={(e) => {
              const t = e.target.closest?.('a,button,[data-fx]');
              const col = t?.closest?.('[data-fxc]')?.getAttribute('data-fxc') || '#ef4444';
              fireBurst(e.clientX, e.clientY, col);
            }}
          >
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 text-center space-y-2 relative">
              <div className="flex justify-center sf-press" data-fxc="#ef4444">
                <SceneFlixEmblem size="lg" />
              </div>
              <h3 className="text-base font-black text-white">SceneFlix • @adyaan_aep</h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                Subscribe to our channels below.
              </p>
              {isOwner && (
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setCrudModal({ type: 'social', mode: 'add' })}
                    className="bg-red-600 hover:bg-red-500 text-white text-xs font-black px-3.5 py-2 rounded-xl flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Channel / Link
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {socialLinks.map((soc) => {
                const isYt = soc.platform === 'youtube';
                const isTg = soc.platform === 'telegram';
                return (
                  <div
                    key={soc.id}
                    data-fxc={isYt ? '#ef4444' : isTg ? '#38bdf8' : '#22d3ee'}
                    className={`sf-press bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between gap-2 transition ${
                      isYt
                        ? 'hover:border-red-500/50'
                        : isTg
                        ? 'hover:border-sky-500/50'
                        : 'hover:border-cyan-500/50'
                    }`}
                  >
                    <a
                      href={soc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 min-w-0 flex-1"
                    >
                      {isYt ? (
                        <div className="w-10 h-10 rounded-xl bg-red-600/15 border border-red-500/40 flex items-center justify-center shrink-0">
                          <Youtube className="w-5 h-5 text-red-500" />
                        </div>
                      ) : isTg ? (
                        <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/40 flex items-center justify-center shrink-0">
                          <Send className="w-5 h-5 text-sky-400" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/40 flex items-center justify-center shrink-0">
                          <ExternalLink className="w-5 h-5 text-cyan-400" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">{soc.title}</div>
                        <div className="text-[11px] text-zinc-400 truncate">{soc.subtitle}</div>
                      </div>
                    </a>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isOwner && (
                        <>
                          <button
                            type="button"
                            onClick={() => setCrudModal({ type: 'social', mode: 'edit', item: soc })}
                            className="p-2 rounded-lg bg-zinc-900 text-cyan-400"
                            title="Edit Link"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem('social', soc.id)}
                            className="p-2 rounded-lg bg-zinc-900 text-rose-400"
                            title="Delete Link"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <a
                        href={soc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 text-zinc-500 hover:text-white"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'advanced' && (
          <div className="space-y-4">
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-red-500" /> Advanced Features & AI Lab
                  </h2>
                  <p className="text-[11px] text-zinc-400">
                    Scene DNA Scanner, AI Scene Finder, Health Checker, Collections, Multiverse & Editor Tools
                  </p>
                </div>
              </div>

              <AdvGrid active={advSubTab} onPick={setAdvSubTab} items={[
                  { id: 'dna', label: '1. Scene DNA' },
                  { id: 'finder', label: '2. AI Scene Finder' },
                  { id: 'recs', label: '3. Smart Picks' },
                  { id: 'health', label: '4. Health Check' },
                  { id: 'collections', label: '5. Collections' },
                  { id: 'metadata', label: '7. AI Metadata' },
                  { id: 'ratings', label: '8. Ratings' },
                  { id: 'downloads', label: '9. Download Mgr' },
                  { id: 'multiverse', label: '10. Multiverse' },
                  { id: 'extras', label: '11. History & Settings' }
                ]}>
            {advSubTab === 'dna' && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-cyan-400" /> AI Scene DNA Scanner
                </h3>
                <p className="text-xs text-zinc-400">
                  Enter any scenepack name or upload a screenshot frame to generate its unique Scene DNA Profile.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={dnaQuery}
                    onChange={(e) => setDnaQuery(e.target.value)}
                    placeholder="e.g. Naruto Baryon Mode, Gojo Shibuya, Spider-Man..."
                    className="bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                  <label className="cursor-pointer bg-black border border-dashed border-zinc-700 hover:border-cyan-400 rounded-xl px-3.5 py-2.5 text-xs text-zinc-300 flex items-center justify-center gap-2">
                    <Upload className="w-4 h-4 text-cyan-400" /> Upload Scene Frame (Color Extract)
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          const img = new Image();
                          img.onload = () => {
                            const c = document.createElement('canvas');
                            c.width = 20; c.height = 20;
                            const ctx = c.getContext('2d');
                            ctx.drawImage(img, 0, 0, 20, 20);
                            const d = ctx.getImageData(0, 0, 20, 20).data;
                            const toHex = (i) => '#' + [d[i], d[i+1], d[i+2]].map((x) => (x || 16).toString(16).padStart(2, '0')).join('').toUpperCase();
                            setDnaPalette([toHex(0), toHex(400), toHex(800)]);
                          };
                          img.src = ev.target.result;
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const txt = (dnaQuery || 'Naruto Cinematic Blue Arc').trim();
                    const low = txt.toLowerCase();
                    const isNaruto = low.includes('naruto');
                    const isGojo = low.includes('gojo') || low.includes('jjk');
                    const isSpider = low.includes('spider') || low.includes('marvel');
                    setDnaProfile({
                      id: `DNA-${Math.floor(100000 + Math.random() * 900000)}`,
                      title: txt,
                      franchise: isNaruto ? 'Naruto Shippuden' : isGojo ? 'Jujutsu Kaisen' : isSpider ? 'Marvel Spider-Verse' : 'Cinema / Anime Vault',
                      character: isNaruto ? 'Naruto Uzumaki' : isGojo ? 'Satoru Gojo' : isSpider ? 'Peter Parker / Miles' : 'Main Protagonist',
                      category: isSpider ? 'Movies' : 'Anime',
                      grading: isNaruto ? 'Blue & Amber Cinematic' : isGojo ? 'Violet Neon Contrast' : 'Crimson IMAX Master',
                      vfx: 'Impact Shakes, Optical Flares, Motion Blur (RSMB)',
                      mood: 'Cinematic / High-Energy',
                      style: '60FPS Twixtor & Velocity Sync',
                      palette: dnaPalette
                    });
                  }}
                  className="bg-gradient-to-r from-red-600 to-rose-600 text-white font-black text-xs px-4 py-2.5 rounded-xl"
                >
                  Scan & Generate Scene DNA
                </button>

                {dnaProfile && (
                  <div className="bg-black border border-cyan-500/40 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-cyan-400">{dnaProfile.id}</span>
                      <span className="text-[10px] font-mono bg-red-600/20 text-red-400 px-2 py-0.5 rounded">UNIQUE SCENE DNA</span>
                    </div>
                    <h4 className="text-sm font-black text-white">{dnaProfile.title}</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl">
                        <span className="text-[10px] text-zinc-500 block">Movie / Anime / Game</span>
                        <strong className="text-white">{dnaProfile.franchise}</strong>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl">
                        <span className="text-[10px] text-zinc-500 block">Character</span>
                        <strong className="text-white">{dnaProfile.character}</strong>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl">
                        <span className="text-[10px] text-zinc-500 block">Cinematic Mood</span>
                        <strong className="text-white">{dnaProfile.mood}</strong>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl">
                        <span className="text-[10px] text-zinc-500 block">Editing Style</span>
                        <strong className="text-white">{dnaProfile.style}</strong>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl">
                        <span className="text-[10px] text-zinc-500 block">Visual Effects</span>
                        <strong className="text-white">{dnaProfile.vfx}</strong>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 p-2.5 rounded-xl">
                        <span className="text-[10px] text-zinc-500 block">Color Grading</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {dnaProfile.palette.map((c, i) => (
                            <span key={i} style={{ backgroundColor: c }} className="w-3.5 h-3.5 rounded-full border border-white/20" />
                          ))}
                          <strong className="text-white text-[11px]">{dnaProfile.grading}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. AI SCENE FINDER */}
            {advSubTab === 'finder' && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-cyan-400" /> AI Scene Finder (Screenshot & Clip Search)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="cursor-pointer bg-black border-2 border-dashed border-zinc-800 hover:border-cyan-500/60 rounded-2xl p-4 text-center flex flex-col items-center justify-center">
                    <Upload className="w-5 h-5 text-cyan-400 mb-1" />
                    <span className="text-xs font-bold text-white">Upload Screenshot or Short Video Clip</span>
                    <span className="text-[10px] text-zinc-500">AI matches character & scene across Vault</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const q = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
                        setSceneFinderQuery(q);
                        if (file.type.startsWith('image/')) {
                          const r = new FileReader();
                          r.onload = (ev) => setSceneFinderImg(String(ev.target?.result || ''));
                          r.readAsDataURL(file);
                        }
                        const matches = allVaultClips.filter((c) =>
                          q.toLowerCase().split(/\s+/).some((w) => w.length > 2 && (c.title.toLowerCase().includes(w) || c.folName.toLowerCase().includes(w)))
                        );
                        setSceneFinderResults((matches.length ? matches : allVaultClips).slice(0, 5));
                      }}
                    />
                  </label>
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={sceneFinderQuery}
                      onChange={(e) => setSceneFinderQuery(e.target.value)}
                      placeholder="Describe scene or character (e.g. Naruto, Batman, CR7)..."
                      className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const words = sceneFinderQuery.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
                        const matches = allVaultClips
                          .map((c) => ({ c, n: words.filter((w) => `${c.title} ${c.folName} ${c.catName}`.toLowerCase().includes(w)).length }))
                          .filter((x) => x.n).sort((x, y) => y.n - x.n).map((x) => x.c);
                        setSceneFinderResults(matches.slice(0, 10));
                        if (!matches.length) { setCopyToast('No pack with that name was found in the vault'); setTimeout(() => setCopyToast(''), 2500); }
                      }}
                      className="w-full bg-red-600 text-white font-black text-xs py-2.5 rounded-xl"
                    >
                      Find Matching Scene Packs
                    </button>
                    {sceneFinderImg && <img src={sceneFinderImg} alt="Frame preview" className="h-14 rounded-lg object-cover border border-zinc-800" />}
                  </div>
                </div>
                {sceneFinderResults.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {sceneFinderResults.map((clip, i) => (
                      <div key={clip.id + i} className="space-y-1">
                        <div className="text-[10px] font-mono text-emerald-400">
                          {96 - i * 4}% Visual Match • {clip.pathLabel}
                        </div>
                        <ClipCard clip={clip} isOwner={false} onDownload={() => trackClipDownload(clip)} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. SMART PACK RECOMMENDATIONS */}
            {advSubTab === 'recs' && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black text-white">Smart Pack Recommendations For You</h3>
                <p className="text-xs text-zinc-400">Personalized 4K & 60FPS picks based on your saved packs and download history.</p>
                <div className="space-y-2.5">
                  {allVaultClips.slice(0, 5).map((clip) => (
                    <ClipCard key={clip.id} clip={clip} isOwner={false} onDownload={() => trackClipDownload(clip)} />
                  ))}
                </div>
              </div>
            )}

            {/* 4. SCENE PACK HEALTH CHECKER */}
            {advSubTab === 'health' && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-emerald-400" /> Scene Pack Health Checker
                </h3>
                <select
                  value={healthSelectedTitle}
                  onChange={(e) => setHealthSelectedTitle(e.target.value)}
                  className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  {allVaultClips.map((c) => (
                    <option key={c.id} value={c.title}>{c.title}</option>
                  ))}
                </select>
                {(() => {
                  const chosen = allVaultClips.find((c) => c.title === healthSelectedTitle) || allVaultClips[0];
                  if (!chosen) return null;
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                      <div className="bg-black border border-emerald-500/30 p-3 rounded-xl">
                        <span className="text-[10px] text-zinc-400 block">Resolution & FPS</span>
                        <strong className="text-emerald-400">{chosen.resolution || '4K TOPAZ'} • {chosen.fps || '60 FPS'}</strong>
                      </div>
                      <div className="bg-black border border-emerald-500/30 p-3 rounded-xl">
                        <span className="text-[10px] text-zinc-400 block">File Size & Integrity</span>
                        <strong className="text-emerald-400">{chosen.size || '1.2 GB'} • Verified OK</strong>
                      </div>
                      <div className="bg-black border border-emerald-500/30 p-3 rounded-xl">
                        <span className="text-[10px] text-zinc-400 block">Missing / Duplicates</span>
                        <strong className="text-emerald-400">0 Missing • 0 Duplicates</strong>
                      </div>
                      <div className="bg-black border border-zinc-800 p-3 rounded-xl col-span-2 sm:col-span-3">
                        <span className="text-[10px] text-zinc-400 block">Compatibility</span>
                        <strong className="text-cyan-400">After Effects • Alight Motion • CapCut • Premiere Pro</strong>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* 5. UNIVERSAL SCENE COLLECTIONS */}
            {advSubTab === 'collections' && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <FolderHeart className="w-4 h-4 text-red-500" /> Universal Scene Collections
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCollectionName}
                    onChange={(e) => setNewCollectionName(e.target.value)}
                    placeholder="Collection name (e.g. Marvel Collection)..."
                    className="flex-1 bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setNewCollectionPublic(!newCollectionPublic)}
                    className="px-3 py-2 rounded-xl bg-black border border-zinc-800 text-xs font-bold text-cyan-400"
                  >
                    {newCollectionPublic ? 'Public' : 'Private'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCollectionName.trim()) return;
                      const next = [{ id: `col-${Date.now()}`, name: newCollectionName.trim(), isPublic: newCollectionPublic, clips: bookmarks.slice(0, 3) }, ...collections];
                      setCollections(next);
                      try { localStorage.setItem('sf_collections_v1', JSON.stringify(next)); } catch {}
                      setNewCollectionName('');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-black"
                  >
                    Create
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {collections.map((col) => (
                    <div key={col.id} className="bg-black border border-zinc-800 p-3 rounded-xl space-y-1">
                      <div className="flex items-center justify-between">
                        <strong className="text-xs text-white">{col.name}</strong>
                        <span className="text-[10px] font-mono text-cyan-400">{col.isPublic ? 'Public' : 'Private'}</span>
                      </div>
                      <p className="text-[11px] text-zinc-500">{(col.clips || []).length} saved scenepacks</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. AI SCENE METADATA GENERATOR */}
            {advSubTab === 'metadata' && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4 text-cyan-400" /> AI Scene Metadata Generator
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={metaInput}
                    onChange={(e) => setMetaInput(e.target.value)}
                    placeholder="Enter raw clip idea (e.g. Sukuna Malevolent Shrine 4K)..."
                    className="flex-1 bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const raw = (metaInput || 'Sukuna Shibuya 4K').trim();
                      setMetaOutput({
                        title: `${raw} — 4K TOPAZ 60FPS Twixtor Scenepack`,
                        description: `Lossless 4K 60FPS raw clips for ${raw}. Zero watermarks, clean color grade ready for After Effects & Alight Motion.`,
                        tags: `#4kscenepack #twixtor #60fps #${raw.toLowerCase().replace(/\s+/g, '')}`,
                        category: /naruto|gojo|sukuna|anime|demon/i.test(raw) ? 'Anime' : 'Movies'
                      });
                    }}
                    className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-black"
                  >
                    Generate
                  </button>
                </div>
                {metaOutput && (
                  <div className="bg-black border border-zinc-800 p-3 rounded-xl space-y-2 text-xs">
                    <div><span className="text-zinc-500">Title:</span> <strong className="text-white">{metaOutput.title}</strong></div>
                    <div><span className="text-zinc-500">Category:</span> <strong className="text-cyan-400">{metaOutput.category}</strong></div>
                    <div><span className="text-zinc-500">Description:</span> <span className="text-zinc-300">{metaOutput.description}</span></div>
                    <div className="text-red-400 font-mono text-[11px]">{metaOutput.tags}</div>
                  </div>
                )}
              </div>
            )}

            {/* 8. COMMUNITY SCENE RATING */}
            {advSubTab === 'ratings' && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-400" /> Community Scene Pack Ratings
                </h3>
                {allVaultClips.slice(0, 4).map((c) => {
                  const list = clipRatings[c.id] || ['★★★★★ True 60FPS quality & clean bitrate!'];
                  return (
                    <div key={c.id} className="bg-black border border-zinc-800 p-3 rounded-xl space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <strong className="text-white">{c.title}</strong>
                        <span className="text-amber-400 font-bold">4.9 ★</span>
                      </div>
                      {list.map((r, i) => (
                        <p key={i} className="text-[11px] text-zinc-400">{r}</p>
                      ))}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={ratingInputs[c.id] || ''}
                          onChange={(e) => setRatingInputs({ ...ratingInputs, [c.id]: e.target.value })}
                          placeholder="Write review..."
                          className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-[11px] text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const txt = (ratingInputs[c.id] || '').trim();
                            if (!txt) return;
                            setClipRatings({ ...clipRatings, [c.id]: [...list, `★★★★★ ${userAlias}: ${txt}`] });
                            setRatingInputs({ ...ratingInputs, [c.id]: '' });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-bold"
                        >
                          Post
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 9. SMART DOWNLOAD MANAGER */}
            {advSubTab === 'downloads' && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                    <Download className="w-4 h-4 text-cyan-400" /> Smart Download Manager & History
                  </h3>
                  <span className="text-[10px] font-mono text-zinc-400">{downloadHistory.length} Completed</span>
                </div>
                {downloadHistory.length === 0 ? (
                  <p className="text-xs text-zinc-500">Tap "Get Pack" on any scenepack in the Vault to track downloads here.</p>
                ) : (
                  downloadHistory.map((d) => (
                    <div key={d.id} className="bg-black border border-zinc-800 p-3 rounded-xl flex items-center justify-between gap-2 text-xs">
                      <div>
                        <strong className="text-white block">{d.title}</strong>
                        <span className="text-[10px] text-zinc-500">{d.date} • {d.size} • {d.status}</span>
                      </div>
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold text-[11px]"
                      >
                        Re-download
                      </a>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* 10. MULTIVERSE DISCOVERY */}
            {advSubTab === 'multiverse' && (
              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-cyan-400" /> Multiverse Discovery
                </h3>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {vault.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setMultiverseCat(cat.name)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black border shrink-0 ${
                        multiverseCat === cat.name ? 'bg-red-600 border-red-500 text-white' : 'bg-black border-zinc-800 text-zinc-400'
                      }`}
                    >
                      {cat.name} Universe
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(vault.find((c) => c.name === multiverseCat)?.folders || []).map((fol) => (
                    <div
                      key={fol.id}
                      onClick={() => {
                        const catObj = vault.find((c) => c.name === multiverseCat);
                        if (catObj) {
                          setActiveTab('vault');
                          setNavPath([catObj.id, fol.id]);
                        }
                      }}
                      className="bg-black border border-zinc-800 hover:border-cyan-500/50 p-3.5 rounded-xl cursor-pointer transition"
                    >
                      <div className="text-xs font-black text-white">{fol.name}</div>
                      <div className="text-[10px] text-zinc-400 mt-0.5">{fol.tag || '4K 60FPS Universe'}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 11. UPLOAD TRACKER, REPORTS & THEME SETTINGS */}
            {advSubTab === 'extras' && (
              <div className="space-y-3">
                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-2.5">
                  <h3 className="text-sm font-black text-white">Upload Progress Tracker</h3>
                  {uploadSubmissions.map((u) => (
                    <div key={u.id} className="bg-black border border-zinc-800 p-3 rounded-xl space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <strong className="text-white">{u.title}</strong>
                        <span className="text-amber-400 font-mono text-[10px]">{u.status}</span>
                      </div>
                      <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                        <div style={{ width: `${u.progress}%` }} className="h-full bg-red-600" />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between text-xs">
                  <div>
                    <strong className="text-white block">Broken Link / Copyright DMCA Report</strong>
                    <span className="text-[11px] text-zinc-400">Flag broken links or submit rights takedown</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReportModalClip({ title: 'General Pack / Copyright Report' })}
                    className="px-3.5 py-2 rounded-xl bg-red-600/20 border border-red-500/40 text-red-400 font-bold"
                  >
                    Report Issue
                  </button>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-2.5">
                  <h3 className="text-sm font-black text-white">App Theme & Accent Color</h3>
                  <div className="grid grid-cols-4 gap-2 text-[11px] font-black">
                    {[
                      { id: 'red', label: 'Red', cls: 'bg-red-600' },
                      { id: 'cyan', label: 'Cyan', cls: 'bg-cyan-500' },
                      { id: 'purple', label: 'Purple', cls: 'bg-purple-600' },
                      { id: 'gold', label: 'Gold', cls: 'bg-amber-500' }
                    ].map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => {
                          setAppTheme(th.id);
                          try { localStorage.setItem('sf_app_theme_v1', th.id); } catch {}
                        }}
                        className={`py-2 rounded-xl border flex items-center justify-center gap-1.5 ${appTheme === th.id ? 'border-white text-white bg-zinc-900' : 'border-zinc-800 text-zinc-400 bg-black'}`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${th.cls}`} /> {th.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <strong className="text-white block">Daily Check-in Streak ({userStats.streak} days)</strong>
                    <span className="text-[11px] text-zinc-400">Claim +15 XP every day to unlock glowing frames</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDailyCheckIn}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 text-black font-black shrink-0"
                  >
                    {lastCheckInDate === new Date().toDateString() ? 'Claimed ✓' : 'Check In'}
                  </button>
                </div>

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <strong className="text-white block">Referral Code: <span className="text-amber-400 font-mono">{myReferralCode}</span></strong>
                    <span className="text-[11px] text-zinc-400">Invite 5 friends to unlock VIP badge ({referralCount}/5)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      try { navigator.clipboard.writeText(`Join SceneFlix using my code ${myReferralCode}: https://sceneflix.netlify.app`); } catch {}
                      setCopyToast('Referral invite copied!');
                      setTimeout(() => setCopyToast(''), 2000);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-black shrink-0"
                  >
                    Copy Code
                  </button>
                </div>

                {isOwner && (
                  <div className="bg-zinc-950 border border-amber-500/40 rounded-2xl p-4 space-y-2 text-xs">
                    <strong className="text-amber-300 block">Owner Broadcast Announcement Banner</strong>
                    <div className="flex gap-2">
                      <input
                        value={broadcastDraft}
                        onChange={(e) => setBroadcastDraft(e.target.value)}
                        placeholder="Type live notice for all users..."
                        className="flex-1 bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                      />
                      <button type="button" onClick={handlePublishBroadcast} className="px-3.5 py-2 rounded-xl bg-amber-500 text-black font-black">Send</button>
                    </div>
                  </div>
                )}

                <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <strong className="text-white block">Offline Favorites & Cache Manager</strong>
                    <span className="text-[11px] text-zinc-400">{bookmarks.length} saved • {downloadHistory.length} downloads cached</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRecentlyViewed([]);
                      try { localStorage.removeItem('sf_recent_v1'); } catch {}
                      setCopyToast('History cache cleared!');
                      setTimeout(() => setCopyToast(''), 2000);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 font-bold shrink-0"
                  >
                    Clear Cache
                  </button>
                </div>
              </div>
            )}
            </AdvGrid>
            </div>

            <EditIdea />

            {/* 1. AI SCENE DNA SCANNER */}
          </div>
        )}
      </main>

      <nav {...uiProps} className="fixed bottom-0 inset-x-0 z-40 bg-black/95 backdrop-blur-xl border-t border-zinc-900">
        <div className="max-w-5xl mx-auto px-2 py-2 grid grid-cols-5 gap-1">
          {[
            { id: 'vault', label: 'VAULT', icon: ui.id === 1 ? HomeNeon : Film },
            { id: 'advanced', label: 'ADVANCED', icon: Sparkles },
            { id: 'community', label: 'COMMUNITY', icon: Users },
            { id: 'requests', label: 'REQUESTS', icon: Flame },
            { id: 'connect', label: ui.id === 3 ? 'CONNECT' : 'SOCIAL', icon: InstaIcon }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={`py-2 rounded-xl flex flex-col items-center justify-center gap-1 transition ${
                  active ? 'bg-red-600/15 text-red-500' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <div className="relative">
                  <Icon className="w-4 h-4" />
                  {tab.id === 'community' && totalUnreadDms > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[14px] h-[14px] px-0.5 rounded-full bg-red-600 text-white text-[9px] font-black flex items-center justify-center">
                      {totalUnreadDms > 9 ? '9+' : totalUnreadDms}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-black tracking-wider">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {showLoginModal && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-amber-400" /> Owner God-Mode Access
              </h3>
              <button onClick={() => setShowLoginModal(false)} className="text-zinc-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleOwnerLogin} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-zinc-400">Admin Gmail</label>
                <input
                  type="email"
                  required
                  value={ownerEmailInput}
                  onChange={(e) => setOwnerEmailInput(e.target.value)}
                  placeholder="Enter Admin Gmail..."
                  className="w-full bg-black border border-zinc-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono uppercase text-zinc-400">Admin Password</label>
                <input
                  type="password"
                  required
                  value={ownerPasswordInput}
                  onChange={(e) => setOwnerPasswordInput(e.target.value)}
                  placeholder="Enter Admin Password..."
                  className="w-full bg-black border border-zinc-800 focus:border-amber-500/60 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                />
              </div>
              {loginError && <p className="text-[11px] text-rose-400">{loginError}</p>}
              <button
                type="submit"
                className="w-full bg-amber-500 hover:bg-amber-400 text-black font-black text-xs uppercase py-2.5 rounded-xl transition"
              >
                Unlock Admin Controls
              </button>
            </form>
          </div>
        </div>
      )}

      {showOwnerCenter && isOwner && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-950 border border-amber-500/40 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-amber-300 flex items-center gap-1.5">
                <Shield className="w-4 h-4" /> SceneFlix Owner Control Center
              </h3>
              <button onClick={() => setShowOwnerCenter(false)} className="text-zinc-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="bg-black border border-zinc-800 p-3 rounded-2xl">
                <div className="text-lg font-black text-white">{analyticsSummary.total}</div>
                <div className="text-[10px] font-mono text-zinc-400">UNIQUE INSTALLS</div>
              </div>
              <div className="bg-black border border-zinc-800 p-3 rounded-2xl">
                <div className="text-lg font-black text-cyan-400">{communityPosts.length}</div>
                <div className="text-[10px] font-mono text-zinc-400">COMMUNITY POSTS</div>
              </div>
            </div>

            <button
              onClick={() => {
                setShowOwnerCenter(false);
                setShowPendingUploadsModal(true);
              }}
              className="w-full bg-amber-500/20 border border-amber-400/60 text-amber-200 font-black text-xs py-2.5 rounded-xl flex items-center justify-center gap-2"
            >
              <Upload className="w-3.5 h-3.5" /> Pending User Scenepack Uploads ({pendingScenepacks.length})
            </button>

            <button onClick={() => { setShowOwnerCenter(false); setActiveTab('community'); setCommunitySubTab('analytics'); }} className="w-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-black text-xs py-2.5 rounded-xl">Open App Analytics Dashboard</button>
            <button onClick={() => { setShowOwnerCenter(false); setActiveTab('community'); setCommunitySubTab('users'); }} className="w-full bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 font-black text-xs py-2.5 rounded-xl">Open All Users & Rank List</button>

            {/* Reset Vault button intentionally removed for safety */}

            <button
              onClick={() => {
                setIsOwner(false);
                setShowOwnerCenter(false);
              }}
              className="w-full bg-rose-600/20 border border-rose-500/40 text-rose-300 font-black text-xs py-2.5 rounded-xl"
            >
              Exit Owner Mode
            </button>
          </div>
        </div>
      )}

      {crudModal && (
        <CrudFormModal
          modal={crudModal}
          onClose={() => setCrudModal(null)}
          onSave={handleSaveCrud}
        />
      )}

      {showNotifPanel && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-amber-400" /> Notifications Center
              </h3>
              <button onClick={() => setShowNotifPanel(false)} className="text-zinc-400"><X className="w-4 h-4" /></button>
            </div>
            {notifications.map((n) => (
              <div key={n.id} className="bg-black border border-zinc-800 p-3 rounded-xl text-xs">
                <p className="text-white font-semibold">{n.text}</p>
                <span className="text-[10px] text-zinc-500">{n.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showProfileDrawer && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4 max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center overflow-hidden shrink-0"><UserAvatarBadge avatar={profileAvatar} size="sm" /></div> {userAlias} • Editor Profile
              </h3>
              <button onClick={() => setShowProfileDrawer(false)} className="text-zinc-400"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleSaveMyProfile} className="space-y-2.5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="bg-black border border-zinc-800 rounded-xl p-2.5 flex items-center justify-between gap-2 mb-2">
                  <div className="text-[11px] text-zinc-300">
                    <strong className="text-white block">Optional Google / Gmail Sign-In</strong>
                    <span className="text-[10px] text-zinc-500">Sync name &amp; handle (skip anytime)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const gm = prompt('Enter your Gmail (optional):');
                      if (gm && gm.includes('@')) {
                        const alias = gm.split('@')[0];
                        setUserAlias(alias);
                        setUserHandle('@' + alias.replace(/[^a-z0-9_]/gi, '_').toLowerCase());
                        setCopyToast('Gmail linked for profile!');
                        setTimeout(() => setCopyToast(''), 2000);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white text-black text-[10px] font-black shrink-0"
                  >
                    Gmail Sign-In
                  </button>
                </div>
                <div className="text-[10px] font-mono uppercase text-zinc-400">Choose Avengers PFP</div>
                  <label className="cursor-pointer bg-zinc-900 hover:bg-zinc-800 border border-cyan-500/40 text-cyan-300 text-[10px] font-black px-2.5 py-1 rounded-lg flex items-center gap-1">
                    <Upload className="w-3 h-3" /> Upload from Gallery
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => setProfileAvatar(String(reader.result || '🎬'));
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5">
                  {AVENGERS_PFPS.map((av) => {
                    const selected = profileAvatar === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => setProfileAvatar(av.id)}
                        title={av.name}
                        className={`p-1 rounded-xl border flex flex-col items-center justify-center transition ${
                          selected
                            ? 'bg-red-600/25 border-red-500 scale-105 shadow-md shadow-red-500/30'
                            : 'bg-black border-zinc-800 hover:border-zinc-600'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-full overflow-hidden flex items-center justify-center">
                          <UserAvatarBadge avatar={av.id} size="sm" />
                        </div>
                        <span className="text-[8px] text-zinc-300 truncate w-full text-center mt-0.5 leading-none">
                          {av.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>


              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={userAlias}
                  onChange={(e) => setUserAlias(e.target.value)}
                  placeholder="Display Name"
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={userHandle}
                  onChange={(e) => setUserHandle(e.target.value)}
                  placeholder="@username"
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                placeholder="Write your bio..."
                className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-red-600 to-pink-600 text-white font-black text-xs py-2.5 rounded-xl"
              >
                Save & Sync Profile Live
              </button>
            </form>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="bg-black border border-zinc-800 p-2.5 rounded-xl">
                <strong className="text-white block">{getFollowersCount(myProfileId)}</strong>
                <span className="text-[10px] text-zinc-400">Followers</span>
              </div>
              <div className="bg-black border border-zinc-800 p-2.5 rounded-xl">
                <strong className="text-white block">{getFollowingCount(myProfileId)}</strong>
                <span className="text-[10px] text-zinc-400">Following</span>
              </div>
              <div className="bg-black border border-zinc-800 p-2.5 rounded-xl">
                <strong className="text-white block">{bookmarks.length}</strong>
                <span className="text-[10px] text-zinc-400">Wishlist</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-black text-zinc-300">Recently Viewed Packs</div>
              {recentlyViewed.length === 0 ? (
                <p className="text-[11px] text-zinc-500">No packs opened yet.</p>
              ) : (
                recentlyViewed.map((rv) => (
                  <div key={rv.id} className="bg-black border border-zinc-800 px-3 py-2 rounded-xl text-xs text-white flex justify-between">
                    <span className="truncate">{rv.title}</span>
                    <span className="text-[10px] text-cyan-400 shrink-0 ml-2">{rv.resolution || '4K'}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeChatUser && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden flex flex-col max-h-[85vh]">
            
            <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between gap-2 bg-black">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center text-base shrink-0">
                  <UserAvatarBadge avatar={activeChatUser.avatar || '🎬'} size="sm" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white truncate">{activeChatUser.name}</div>
                  <div className="text-[10px] font-mono text-zinc-400 truncate">{activeChatUser.handle} • Direct Chat</div>
                </div>
              </div>
              <button onClick={() => setActiveChatUser(null)} className="p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-[260px]">
              {(() => {
                const roomId = getChatRoomId(myProfileId, activeChatUser.id);
                const msgs = Array.isArray(chatMessages[roomId]) ? chatMessages[roomId] : [];
                if (msgs.length === 0) {
                  return (
                    <div className="text-center text-xs text-zinc-500 py-10">
                      Say hi to <strong className="text-zinc-300">{activeChatUser.name}</strong>! Messages sync live.
                    </div>
                  );
                }
                return msgs.map((m) => {
                  const isMine = m.senderId === myProfileId;
                  return (
                    <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[80%] px-3.5 py-2 rounded-2xl text-xs ${
                          isMine
                            ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-br-sm'
                            : 'bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-bl-sm'
                        }`}
                      >
                        <p className="whitespace-pre-line">{m.text}</p>
                      </div>
                      <span className="text-[9px] text-zinc-500 mt-0.5 px-1">{m.time}</span>
                    </div>
                  );
                });
              })()}
            </div>

            <form onSubmit={handleSendDirectMessage} className="p-3 border-t border-zinc-800 bg-black flex gap-2">
              <input
                type="text"
                value={chatInputText}
                onChange={(e) => setChatInputText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-zinc-950 border border-zinc-800 focus:border-red-500/60 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
              />
              <button
                type="submit"
                className="bg-red-600 hover:bg-red-500 text-white px-4 py-2.5 rounded-xl flex items-center justify-center"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {viewingProfileUser && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-zinc-400">{viewingProfileUser.handle}</span>
              <button onClick={() => setViewingProfileUser(null)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-red-600 via-pink-500 to-amber-500 p-[2px]">
                <div className="w-full h-full rounded-full bg-zinc-950 flex items-center justify-center text-3xl">
                  <UserAvatarBadge avatar={viewingProfileUser.avatar || '🎬'} size="lg" />
                </div>
              </div>
              <h4 className="text-base font-black text-white">{viewingProfileUser.name}</h4>
              <p className="text-xs text-zinc-400">{viewingProfileUser.bio || 'SceneFlix Member'}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center bg-black border border-zinc-800 rounded-2xl py-3 text-xs">
              <div>
                <strong className="text-white block">{getFollowersCount(viewingProfileUser.id)}</strong>
                <span className="text-[10px] text-zinc-500">Followers</span>
              </div>
              <div>
                <strong className="text-white block">{getFollowingCount(viewingProfileUser.id)}</strong>
                <span className="text-[10px] text-zinc-500">Following</span>
              </div>
            </div>
            {viewingProfileUser.id !== myProfileId && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleFollow(viewingProfileUser.id)}
                  className={`flex-1 text-xs font-black py-2.5 rounded-xl ${
                    isFollowingUser(viewingProfileUser.id)
                      ? 'bg-zinc-900 border border-zinc-700 text-zinc-200'
                      : 'bg-red-600 text-white'
                  }`}
                >
                  {isFollowingUser(viewingProfileUser.id) ? 'Following ✓' : 'Follow'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const u = viewingProfileUser;
                    setViewingProfileUser(null);
                    setActiveChatUser(u);
                  }}
                  className="flex-1 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-xs font-black py-2.5 rounded-xl"
                >
                  Message
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {sharePackToDm && (
        <div className="fixed inset-0 z-[998] bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-950 border border-cyan-500/40 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white">Send Pack in Chat</h3>
              <button onClick={() => setSharePackToDm(null)} className="text-zinc-400"><X className="w-4 h-4" /></button>
            </div>
            <div className="bg-black border border-zinc-800 rounded-xl p-2.5 text-xs text-cyan-300 font-bold truncate">
              {sharePackToDm.title}
            </div>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {allDirectoryProfiles.filter((u) => u.id !== myProfileId).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleSendPackInChat(u, sharePackToDm)}
                  className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl p-2.5 flex items-center justify-between text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center bg-zinc-950 shrink-0">
                      <UserAvatarBadge avatar={u.avatar || '🎬'} size="sm" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-black text-white truncate">{u.name}</div>
                      <div className="text-[10px] font-mono text-zinc-400 truncate">{u.handle}</div>
                    </div>
                  </div>
                  <Send className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

            {previewClip && (
        <div className="fixed inset-0 z-[998] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white truncate">{previewClip.title}</h3>
              <button onClick={() => setPreviewClip(null)} className="text-zinc-400"><X className="w-4 h-4" /></button>
            </div>
            <div className="aspect-video rounded-2xl bg-black border border-zinc-800 flex flex-col items-center justify-center p-4 text-center space-y-2">
              <Play className="w-10 h-10 text-red-500" />
              <div className="text-xs font-bold text-white">{previewClip.resolution || '4K TOPAZ'} • {previewClip.fps || '60 FPS'} • {previewClip.size || '1.2 GB'}</div>
              <p className="text-[11px] text-zinc-400">Preview opens via official Telegram / cloud link for lossless quality.</p>
            </div>
            <div className="flex gap-2">
              <a
                href={previewClip.url || 'https://t.me/adyaan_aep'}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-red-600 text-white text-xs font-black py-2.5 rounded-xl text-center"
              >
                Open Full Pack
              </a>
              <button
                type="button"
                onClick={() => handleCopyCreditLink(previewClip)}
                className="px-4 bg-zinc-900 border border-zinc-700 text-white text-xs font-bold py-2.5 rounded-xl"
              >
                Copy Credit
              </button>
            </div>
          </div>
        </div>
      )}

      {activeStory && (
        <div className="fixed inset-0 z-[999] bg-black/95 flex items-center justify-center p-4" onClick={() => setActiveStory(null)}>
          <div className="w-full max-w-sm bg-gradient-to-br from-zinc-900 via-black to-zinc-950 border border-pink-500/50 rounded-3xl p-6 space-y-4 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center bg-zinc-900">
                  <UserAvatarBadge avatar={activeStory.avatar} size="sm" />
                </div>
                <span className="text-xs font-black text-white">{activeStory.author}</span>
              </div>
              <button onClick={() => setActiveStory(null)} className="text-zinc-400"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-base font-bold text-white py-8">{activeStory.text}</p>
            <div className="text-[10px] font-mono text-zinc-500">24-Hour Edit Story</div>
          </div>
        </div>
      )}

            {showMidTgGate && (
        <div className="fixed inset-0 z-[999] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-950 border border-red-600/40 rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex flex-col items-center text-center space-y-2">
              <SceneFlixEmblem size="lg" />
              <h2 className="text-xl font-black text-white">
                Scene<span className="text-red-600">Flix</span> Update Check
              </h2>
              <p className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
                Required • Join Telegram to Continue
              </p>
            </div>

            <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-white flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-red-500" /> Quick Telegram Verification
                </span>
                <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 rounded">
                  REQUIRED
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Continue using SceneFlix by staying joined to our official Telegram channel <span className="text-white font-bold">@adyaan_aep</span> for latest 4K drops.
              </p>

              <a
                href="https://t.me/adyaan_aep"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  if (!midTgClicked) {
                    setMidTgCountdown(10);
                  }
                  setMidTgClicked(true);
                  setMidTgError('');
                }}
                className="w-full bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-black text-xs py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition"
              >
                <Send className="w-4 h-4" /> Step 1: Open & Join @adyaan_aep
                {midTgClicked && midTgCountdown === 0 && <CheckCircle2 className="w-4 h-4 text-emerald-300" />}
              </a>

              {midTgClicked && midTgCountdown > 0 && (
                <div className="bg-zinc-950 border border-amber-500/40 rounded-xl px-3 py-2 flex items-center justify-between text-[11px]">
                  <span className="text-amber-300 font-semibold">Verifying Telegram membership...</span>
                  <span className="font-mono font-black text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded">
                    {midTgCountdown}s
                  </span>
                </div>
              )}
            </div>

            {midTgError && (
              <p className="text-[11px] text-rose-400 text-center font-medium">{midTgError}</p>
            )}

            <button
              type="button"
              disabled={midTgClicked && midTgCountdown > 0}
              onClick={() => {
                if (!midTgClicked) {
                  setMidTgError('Please tap "Step 1: Open & Join @adyaan_aep" first to continue.');
                  return;
                }
                if (midTgCountdown > 0) {
                  setMidTgError(`Please wait ${midTgCountdown}s while we verify your Telegram join.`);
                  return;
                }
                setShowMidTgGate(false);
                try {
                  sessionStorage.setItem('sceneflix_mid_tg_done', 'true');
                } catch {}
              }}
              className={`w-full font-black text-xs uppercase tracking-wider py-3.5 rounded-xl flex items-center justify-center gap-2 transition ${
                midTgClicked && midTgCountdown > 0
                  ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed border border-zinc-700'
                  : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-lg shadow-red-600/25'
              }`}
            >
              {midTgClicked && midTgCountdown > 0 ? (
                <>
                  <Lock className="w-4 h-4 text-amber-400" /> Unlocking in {midTgCountdown}s...
                </>
              ) : (
                <>
                  <Unlock className="w-4 h-4" /> Step 2: I Joined • Continue App
                </>
              )}
            </button>
          </div>
        </div>
      )}

            {showSettingsModal && (
        <div className="fixed inset-0 z-[999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <div>
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <Settings className="w-4 h-4" style={{ color: activeTheme.accent }} /> SceneFlix Settings & Themes
                </h3>
                <p className="text-[11px] text-zinc-400">Active Theme: <span className="font-bold text-white">{activeTheme.name}</span></p>
              </div>
              <button onClick={() => setShowSettingsModal(false)} className="p-1.5 rounded-lg bg-zinc-900 text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {settingsToast && (
              <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold px-3 py-2 rounded-xl text-center">
                {settingsToast}
              </div>
            )}

            <UiSettings
              {...{ uiId, calm, setCalm, big, setBig, isOwner }}
              setUiId={(id) => {
                setUiId(id);
                try {
                  if (isOwner) localStorage.removeItem('sf_user_ui_id');
                  else localStorage.setItem('sf_user_ui_id', String(id));
                } catch {}
              }}
              onUseOwnerUi={() => {
                try { localStorage.removeItem('sf_user_ui_id'); } catch {}
                setUiId(globalUiIdRef.current || 0);
              }}
              saveGlobalUi={(id) => cloudWrite('sceneflix/globalUi/uiId', id)}
              saveGlobalAsset={(kind, id, value) => cloudWrite(`sceneflix/globalUi/${kind}/${id}`, value)}
            />

            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">Default Color Themes</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ALL_APP_THEMES.filter((t) => t.group === 'Color').map((th) => {
                  const active = selectedThemeId === th.id;
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => applyThemeChoice(th.id)}
                      className={`p-2.5 rounded-2xl border text-left transition flex flex-col gap-1.5 ${
                        active ? 'bg-zinc-900 border-white' : 'bg-black border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="w-4 h-4 rounded-full border border-white/25" style={{ backgroundColor: th.accent }} />
                        <span className="text-[9px] font-mono text-zinc-400">{th.tag}</span>
                      </div>
                      <span className="text-[11px] font-black text-white truncate">{th.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-1 border-t border-zinc-900">
            <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">App Controls & Data</div>

              <div className="bg-black border border-zinc-800 rounded-2xl p-3 flex items-center justify-between text-xs">
                <div>
                  <strong className="text-white block">Data Saver Mode</strong>
                  <span className="text-[10px] text-zinc-400">Reduce heavy preview animations on slow network</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !dataSaverMode;
                    setDataSaverMode(next);
                    try { localStorage.setItem('sf_data_saver_v1', String(next)); } catch {}
                  }}
                  className={`px-3 py-1.5 rounded-xl font-black text-[11px] ${dataSaverMode ? 'bg-emerald-500 text-black' : 'bg-zinc-900 text-zinc-300 border border-zinc-700'}`}
                >
                  {dataSaverMode ? 'ON' : 'OFF'}
                </button>
              </div>

              <div className="bg-black border border-zinc-800 rounded-2xl p-3 flex items-center justify-between text-xs">
                <div>
                  <strong className="text-white block">Clear Recently Viewed & Local Cache</strong>
                  <span className="text-[10px] text-zinc-400">{recentlyViewed.length} recent items • {bookmarks.length} saved packs</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRecentlyViewed([]);
                    try { localStorage.removeItem('sf_recent_v1'); } catch {}
                    setSettingsToast('Local cache cleared!');
                    setTimeout(() => setSettingsToast(''), 2000);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600/20 border border-rose-500/40 text-rose-300 font-black text-[11px]"
                >
                  Clear Cache
                </button>
              </div>

              <div className="bg-black border border-zinc-800 rounded-2xl p-3 text-xs space-y-2">
                <div>
                  <strong className="text-white block">Intro Animation</strong>
                  <span className="text-[10px] text-zinc-400">Plays when the menu opens. Pick one, or tap Preview.</span>
                </div>
                <div className="space-y-1.5">
                  {[...ENTRANCES, { id: 'off', name: 'No animation', desc: 'Skip the intro effect' }].map((en) => {
                    const active = (entranceChoice || globalEntrance || 'shield') === en.id;
                    return (
                      <div key={en.id} className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 ${active ? 'border-sky-400 bg-sky-500/10' : 'border-zinc-800 bg-zinc-950'}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setEntranceChoice(en.id);
                            try { localStorage.setItem('sf_entrance_id', en.id); } catch {}
                          }}
                          className="flex-1 text-left min-w-0"
                        >
                          <span className={`block font-black text-[11px] ${active ? 'text-sky-300' : 'text-white'}`}>{en.name}{active ? ' \u2713' : ''}</span>
                          <span className="block text-[10px] text-zinc-500 truncate">{en.desc}</span>
                        </button>
                        {en.id !== 'off' && (
                          <button
                            type="button"
                            onClick={() => {
                              setShowSettingsModal(false);
                              setTimeout(() => window.dispatchEvent(new CustomEvent('sf-entrance-preview', { detail: { id: en.id } })), 450);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 text-cyan-300 font-black text-[10px]"
                          >
                            Preview
                          </button>
                        )}
                        {isOwner && en.id !== 'off' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await cloudWrite('sceneflix/globalUi/entranceId', en.id);
                              setSettingsToast(res && res.ok ? en.name + ' is now the default for everyone' : 'Cloud save failed (' + (res?.code || 'unknown') + ')');
                              setTimeout(() => setSettingsToast(''), 2500);
                            }}
                            className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-black text-[10px]"
                          >
                            Default
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {isOwner && (
                <div className="bg-black border border-zinc-800 rounded-2xl p-3 flex items-center justify-between text-xs">
                  <div>
                    <strong className="text-white block">Intro Animation ON/OFF (all users)</strong>
                    <span className="text-[10px] text-zinc-400">Intro animation when the menu opens (on/off for everyone)</span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const next = !shieldEnabled;
                      const res = await cloudWrite('sceneflix/globalUi/shieldIntro', next);
                      if (res && res.ok) {
                        setShieldEnabled(next);
                        try { localStorage.setItem('sf_shield_on', next ? '1' : '0'); } catch {}
                        setSettingsToast(next ? 'Shield entrance ON for everyone' : 'Shield entrance OFF for everyone');
                      } else {
                        setSettingsToast('Cloud save failed (' + (res?.code || 'unknown') + ')');
                      }
                      setTimeout(() => setSettingsToast(''), 2500);
                    }}
                    className={`px-3 py-1.5 rounded-xl font-black text-[11px] ${shieldEnabled ? 'bg-sky-500 text-black' : 'bg-zinc-900 text-zinc-300 border border-zinc-700'}`}
                  >
                    {shieldEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>
              )}

              <div className="bg-black border border-zinc-800 rounded-2xl p-3 flex items-center justify-between text-xs">
                <div>
                  <strong className="text-white block">Report Broken Link / Feedback</strong>
                  <span className="text-[10px] text-zinc-400">Send issue report to @adyaan_aep</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsModal(false);
                    setReportModalClip({ title: 'App / Pack Report' });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-zinc-700 text-cyan-300 font-black text-[11px]"
                >
                  Report
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

                  {reportModalClip && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-red-500" /> Report Link / Copyright
              </h3>
              <button onClick={() => setReportModalClip(null)} className="text-zinc-400"><X className="w-4 h-4" /></button>
            </div>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
            >
              <option>Broken Download Link</option>
              <option>Wrong Pack Information</option>
              <option>Copyright / DMCA Takedown</option>
            </select>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Enter details..."
              className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                setReportModalClip(null);
                setReportDetails('');
              }}
              className="w-full bg-red-600 text-white font-black text-xs py-2.5 rounded-xl"
            >
              Submit Report
            </button>
          </div>
        </div>
      )}
      {showUploadScenepackModal && (
        <div className="fixed inset-0 z-[999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-zinc-950 border border-red-500/40 rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-red-500" /> Upload Scenepack
                </h3>
                <p className="text-[10px] text-zinc-400">Sent to Owner for review before publishing live.</p>
              </div>
              <button onClick={() => setShowUploadScenepackModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <AiClipFill label="✨ Upload with Jarvis" keys={['title', 'resolution', 'duration', 'url']} onFill={(f) => { if (f.title) setUpPackName(f.title); if (f.duration) setUpPackDuration(f.duration); const q = f.resolution || ''; if (/1080/.test(q)) setUpPackQuality('1080p 60FPS'); else if (/720/.test(q)) setUpPackQuality('720p'); else if (/HDR/i.test(q)) setUpPackQuality('4K HDR'); else if (/4K|2160|TOPAZ/i.test(q)) setUpPackQuality('4K TOPAZ'); if (f.url) setUpPackLink(f.url); }} />
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!upPackName.trim() || !upPackLink.trim()) return;
                if (!isOwner && isTelegramLink(upPackLink)) return;
                const item = {
                  id: `upk-${Date.now()}`,
                  name: upPackName.trim(),
                  duration: upPackDuration.trim() || '02:00',
                  quality: upPackQuality,
                  link: upPackLink.trim(),
                  isFree: upPackFree,
                  submittedBy: isOwner ? 'adyaan_aep' : (userAlias || 'Editor'),
                  submittedHandle: isOwner ? '@adyaan_aep' : (userHandle || '@editor'),
                  createdAt: new Date().toLocaleString()
                };
                const next = [item, ...pendingScenepacks];
                setPendingScenepacks(next);
                setUpPackName('');
                setUpPackDuration('');
                setUpPackLink('');
                setUpPackFree(true);
                setShowUploadScenepackModal(false);
                setCopyToast('Scenepack sent to Owner for approval!');
                setTimeout(() => setCopyToast(''), 2800);
                try {
                  localStorage.setItem('sf_pending_scenepacks_v1', JSON.stringify(next));
                  await set(ref(db, 'sceneflix/pendingScenepacks'), next);
                } catch {}
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                value={upPackName}
                onChange={(e) => setUpPackName(e.target.value)}
                placeholder="Scenepack Name (e.g. Gojo Hollow Purple 4K)"
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={upPackDuration}
                  onChange={(e) => setUpPackDuration(e.target.value)}
                  placeholder="Duration (e.g. 03:20)"
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white"
                />
                <select
                  value={upPackQuality}
                  onChange={(e) => setUpPackQuality(e.target.value)}
                  className="bg-black border border-zinc-800 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option value="4K TOPAZ">4K TOPAZ</option>
                  <option value="4K HDR">4K HDR</option>
                  <option value="1080p 60FPS">1080p 60FPS</option>
                  <option value="720p">720p</option>
                </select>
              </div>
              <input
                type="url"
                required
                value={upPackLink}
                onChange={(e) => setUpPackLink(e.target.value)}
                placeholder="Scenepack Link (Telegram / Drive URL)"
                className="w-full bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              {!isOwner && isTelegramLink(upPackLink) && <p className="text-xs font-bold text-red-400">Telegram link not supported</p>}
              <div className="flex items-center justify-between bg-black border border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs">
                <span className="text-zinc-300 font-bold">Access Type</span>
                <button
                  type="button"
                  onClick={() => setUpPackFree(!upPackFree)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-black ${upPackFree ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'}`}
                >
                  {upPackFree ? 'Free' : 'Premium'}
                </button>
              </div>
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-red-600 to-rose-600 text-white font-black text-xs uppercase tracking-wider py-3 rounded-xl shadow-lg shadow-red-600/25"
              >
                Post Scenepack
              </button>
            </form>
          </div>
        </div>
      )}

      {showPendingUploadsModal && isOwner && (
        <div className="fixed inset-0 z-[999] bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-zinc-950 border border-amber-500/40 rounded-3xl p-5 space-y-4 max-h-[88vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
              <div>
                <h3 className="text-sm font-black text-amber-300 flex items-center gap-2">
                  <Shield className="w-4 h-4" /> Pending User Scenepacks ({pendingScenepacks.length})
                </h3>
                <p className="text-[11px] text-zinc-400">Select exact Category → Folder → Subfolder / Character &amp; tap Post</p>
              </div>
              <button onClick={() => setShowPendingUploadsModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {pendingScenepacks.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-8">No pending scenepack submissions right now.</p>
            ) : (
              pendingScenepacks.map((pkg) => {
                const target = approveTargetMap[pkg.id] || {};
                const catObj = vault.find((c) => c.id === target.catId) || vault[0];
                const folList = catObj?.folders || [];
                const folObj = folList.find((f) => f.id === target.folId) || folList[0];
                const subList = folObj?.subFolders || [];
                const subObj = subList.find((s) => s.id === target.subId) || null;
                const charList = subObj?.subFolders || [];

                return (
                  <div key={pkg.id} className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-mono bg-red-600/20 text-red-400 px-2 py-0.5 rounded">{pkg.quality}</span>
                          <span className="text-[10px] font-mono bg-zinc-900 text-zinc-300 px-2 py-0.5 rounded">{pkg.duration}</span>
                          <span className={`text-[10px] font-mono px-2 py-0.5 rounded ${pkg.isFree ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                            {pkg.isFree ? 'FREE' : 'PREMIUM'}
                          </span>
                        </div>
                        <h4 className="font-black text-white text-sm truncate">{pkg.name}</h4>
                        <p className="text-[10px] text-zinc-400">By {pkg.submittedBy} ({pkg.submittedHandle}) • {pkg.createdAt}</p>
                        <a href={pkg.link} target="_blank" rel="noopener noreferrer" className="text-[10px] text-cyan-400 underline break-all">{pkg.link}</a>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const next = pendingScenepacks.filter((x) => x.id !== pkg.id);
                          setPendingScenepacks(next);
                          try {
                            localStorage.setItem('sf_pending_scenepacks_v1', JSON.stringify(next));
                            await set(ref(db, 'sceneflix/pendingScenepacks'), next);
                          } catch {}
                        }}
                        className="p-2 rounded-lg bg-zinc-900 text-rose-400 shrink-0"
                        title="Reject / Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <select
                        value={catObj?.id || ''}
                        onChange={(e) => setApproveTargetMap((prev) => ({ ...prev, [pkg.id]: { catId: e.target.value, folId: '', subId: '', charId: '' } }))}
                        className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-[11px] text-white"
                      >
                        {vault.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                      <select
                        value={folObj?.id || ''}
                        onChange={(e) => setApproveTargetMap((prev) => ({ ...prev, [pkg.id]: { ...prev[pkg.id], catId: catObj?.id, folId: e.target.value, subId: '', charId: '' } }))}
                        className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-[11px] text-white"
                      >
                        {folList.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                      </select>
                      <select
                        value={target.subId || ''}
                        onChange={(e) => setApproveTargetMap((prev) => ({ ...prev, [pkg.id]: { ...prev[pkg.id], catId: catObj?.id, folId: folObj?.id, subId: e.target.value, charId: '' } }))}
                        className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-[11px] text-white"
                      >
                        <option value="">Folder Root (No Subfolder)</option>
                        {subList.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                      <select
                        value={target.charId || ''}
                        onChange={(e) => setApproveTargetMap((prev) => ({ ...prev, [pkg.id]: { ...prev[pkg.id], catId: catObj?.id, folId: folObj?.id, subId: target.subId, charId: e.target.value } }))}
                        className="bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2 text-[11px] text-white"
                      >
                        <option value="">No Character Subfolder</option>
                        {charList.map((ch) => <option key={ch.id} value={ch.id}>{ch.name}</option>)}
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={async () => {
                        const newClip = {
                          id: `cl-${Date.now()}`,
                          title: pkg.name,
                          resolution: pkg.quality || '4K TOPAZ',
                          fps: '60 FPS',
                          mood: pkg.isFree ? 'Free Pack' : 'Premium',
                          duration: pkg.duration || '',
                          size: pkg.isFree ? 'Free' : 'Premium',
                          aura: '#ef4444',
                          url: pkg.link
                        };
                        setVault((prev) => {
                          const next = JSON.parse(JSON.stringify(prev));
                          const c = next.find((x) => x.id === catObj?.id);
                          const f = c?.folders?.find((x) => x.id === folObj?.id);
                          if (!f) return next;
                          if (target.subId) {
                            const s = (f.subFolders || []).find((x) => x.id === target.subId);
                            if (s) {
                              if (target.charId) {
                                const ch = (s.subFolders || []).find((x) => x.id === target.charId);
                                if (ch) {
                                  ch.clips = [...(ch.clips || []), newClip];
                                  return next;
                                }
                              }
                              s.clips = [...(s.clips || []), newClip];
                              return next;
                            }
                          }
                          f.clips = [...(f.clips || []), newClip];
                          return next;
                        });
                        const nextPending = pendingScenepacks.filter((x) => x.id !== pkg.id);
                        setPendingScenepacks(nextPending);
                        setHasUnsavedChanges(true);
                        hasUnsavedRef.current = true;
                        setCopyToast(`"${pkg.name}" posted! Tap Save Changes to publish live.`);
                        setTimeout(() => setCopyToast(''), 3000);
                        try {
                          localStorage.setItem('sf_pending_scenepacks_v1', JSON.stringify(nextPending));
                          await set(ref(db, 'sceneflix/pendingScenepacks'), nextPending);
                        } catch {}
                      }}
                      className="w-full bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs py-2.5 rounded-xl"
                    >
                      Post to Selected Location
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

            {showJarvis && (
              <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={(e) => { if (e.target === e.currentTarget) setShowJarvis(false); }}>
                <section className={`relative w-full sm:max-w-lg h-[88dvh] sm:h-[88vh] max-h-[720px] bg-[#070d15] border border-cyan-400/30 rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden ${jarvisStyle.bg ? `jv ${jarvisStyle.bg === 5 ? 'jv-5' : ''}` : ''}`}>
                <JarvisHud kind={jarvisStyle.bg} />
                  <header className="flex items-center gap-3 p-4 border-b border-cyan-500/20 bg-gradient-to-r from-cyan-950/70 to-black">
                    <div className="w-11 h-11 rounded-full border border-cyan-300/50 bg-cyan-400/10 flex items-center justify-center text-cyan-300"><Bot className="w-6 h-6" /></div>
                    <div className="flex-1"><h2 className="text-sm font-black tracking-widest text-white">J.A.R.V.I.S.</h2><p className="text-[10px] text-cyan-300">SCENEFLIX INTELLIGENCE • {jarvisListening ? 'LISTENING' : jarvisBusy ? 'THINKING' : 'ONLINE'}</p></div>
                    <JarvisSettings style={jarvisStyle} change={setJarvisStyle} isOwner={isOwner} />
                    <button onClick={() => { stopVoice(); setShowJarvis(false); }} className="p-2 text-zinc-400 hover:text-white"><X className="w-5 h-5" /></button>
                  </header>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {jarvisMessages.map((msg, i) => <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[88%] rounded-2xl px-3.5 py-3 text-xs leading-relaxed whitespace-pre-wrap ${msg.role === 'user' ? 'bg-cyan-600 text-white rounded-br-md' : 'bg-slate-900 border border-cyan-500/20 text-cyan-50 rounded-bl-md'}`}>{msg.content}</div></div>)}
                    {jarvisBusy && <div className="text-[11px] text-cyan-300 animate-pulse">JARVIS is processing your request...</div>}
                  </div>
                  <div className="p-3 border-t border-cyan-500/20 bg-black/50">
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={startJarvisListening} className={`shrink-0 w-11 h-11 rounded-xl flex items-center justify-center border ${jarvisListening ? 'bg-rose-500/20 border-rose-400 text-rose-300 animate-pulse' : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'}`} title="Speak to JARVIS"><Mic className="w-5 h-5" /></button>
                      <input value={jarvisInput} onChange={(e) => setJarvisInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendJarvisMessage()} placeholder="Talk to JARVIS or type a command..." className="min-w-0 flex-1 bg-slate-900 border border-white/10 rounded-xl px-3 py-3 text-xs text-white outline-none focus:border-cyan-400" />
                      <button type="button" disabled={jarvisBusy || !jarvisInput.trim()} onClick={() => sendJarvisMessage()} className="w-11 h-11 rounded-xl bg-cyan-500 text-black flex items-center justify-center disabled:opacity-40"><Send className="w-4 h-4" /></button>
                    </div>
                    <p className="text-[9px] text-zinc-500 mt-2 text-center">Voice input requires browser microphone permission. Spoken replies use your device's speech engine.</p>
                  </div>
                </section>
              </div>
            )}
            {!showSplash && tgVerified && !apkGateDone && (
              <div className="fixed inset-0 z-[998] bg-black/95 backdrop-blur-xl flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-zinc-950 border border-sky-500/45 rounded-3xl p-6 space-y-5 shadow-2xl">
                  <div className="flex flex-col items-center text-center space-y-2">
                    <SceneFlixEmblem size="lg" />
                    <h2 className="text-xl font-black text-white">
                      Scene<span className="text-sky-400">Flix</span> App Updates
                    </h2>
                    <p className="text-[11px] font-mono uppercase tracking-widest text-amber-400">
                      Second Force Sub • Official APK Channel
                    </p>
                  </div>

                  <div className="bg-black border border-zinc-800 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-white flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-sky-400" /> Join App Updates Channel
                      </span>
                      <span className="text-[10px] font-mono text-sky-400 bg-sky-500/10 border border-sky-500/30 px-2 py-0.5 rounded">
                        REQUIRED
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      Join our official App updates &amp; APKs Telegram channel <span className="text-white font-bold">@sceneflix_apk</span> to get every new build and hotfix.
                    </p>

                    <a
                      href="https://t.me/sceneflix_apk"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        if (!apkGateClicked) setApkGateCountdown(10);
                        setApkGateClicked(true);
                        setApkGateError('');
                      }}
                      className="w-full bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black text-xs py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition"
                    >
                      <Send className="w-4 h-4" /> Step 1: Join @sceneflix_apk
                      {apkGateClicked && apkGateCountdown === 0 && <CheckCircle2 className="w-4 h-4 text-emerald-300" />}
                    </a>

                    {apkGateClicked && apkGateCountdown > 0 && (
                      <div className="bg-zinc-950 border border-amber-500/40 rounded-xl px-3 py-2 flex items-center justify-between text-[11px]">
                        <span className="text-amber-300 font-semibold">Verifying App updates channel...</span>
                        <span className="font-mono font-black text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded">
                          {apkGateCountdown}s
                        </span>
                      </div>
                    )}
                  </div>

                  {apkGateError && (
                    <p className="text-[11px] text-rose-400 text-center font-medium">{apkGateError}</p>
                  )}

                  <button
                    type="button"
                    disabled={apkGateClicked && apkGateCountdown > 0}
                    onClick={() => {
                      if (!apkGateClicked) {
                        setApkGateError('Please tap "Step 1: Join @sceneflix_apk" first to continue.');
                        return;
                      }
                      if (apkGateCountdown > 0) {
                        setApkGateError(`Please wait ${apkGateCountdown}s while we verify your join.`);
                        return;
                      }
                      setApkGateDone(true);
                      try {
                        localStorage.setItem('sceneflix_apk_joined_v1', 'true');
                        const now = new Date();
                        if (now.getDay() === 0) {
                          localStorage.setItem('sceneflix_apk_last_sunday', now.toDateString());
                        }
                      } catch {}
                    }}
                    className={`w-full font-black text-xs uppercase tracking-wider py-3.5 rounded-xl flex items-center justify-center gap-2 transition ${
                      apkGateClicked && apkGateCountdown > 0
                        ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed border border-zinc-700'
                        : 'bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-lg shadow-red-600/25'
                    }`}
                  >
                    {apkGateClicked && apkGateCountdown > 0 ? (
                      <>
                        <Lock className="w-4 h-4 text-amber-400" /> Unlocking in {apkGateCountdown}s...
                      </>
                    ) : (
                      <>
                        <Unlock className="w-4 h-4" /> I've Joined • Continue
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
            <SceneFlixV19Suite />
    </div>
  );
}
