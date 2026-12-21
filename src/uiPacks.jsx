import React, { useState, useEffect } from 'react';

const M = 'Movies • Anime • Web Series • Games';

// 10 New SceneFlix UI Themes (replacing the 10 Marvel UIs)
// Matches the 5x2 showcase: Crimson Eclipse, Cosmic Void, Obsidian Frost, Azure Dragon, Solar Crown,
// Amethyst Shard, Sakura Shrine, Neon Butterfly, Emerald Matrix, Scarlet Blade
export const UIS = [
  { id: 0, name: 'Original', a: '#ef4444', b: '#09090b', solid: '#dc2626', title: 'Download • Edit • Enjoy', sub: M, cats: 'quad', art: 'crimson' },
  { id: 1, name: 'Crimson Eclipse', ch: 'crimson', a: '#ef4444', b: '#450a0a', solid: '#dc2626', title: 'Download • Edit • Enjoy', sub: 'Blood Moon Edition', cats: 'quad', art: 'moon' },
  { id: 2, name: 'Cosmic Void', ch: 'cosmic', a: '#c084fc', b: '#2e1065', solid: '#9333ea', title: 'Download • Edit • Enjoy', sub: 'Galaxy Vortex Edition', cats: 'quad', art: 'ring' },
  { id: 3, name: 'Obsidian Frost', ch: 'obsidian', a: '#e2e8f0', b: '#0f172a', solid: '#ef4444', title: 'Download • Edit • Enjoy', sub: 'Shattered Ice Edition', cats: 'quad', art: 'slash' },
  { id: 4, name: 'Azure Dragon', ch: 'dragon', a: '#38bdf8', b: '#0c2d5e', solid: '#0284c7', title: 'Download • Edit • Enjoy', sub: 'Frost Flame Edition', cats: 'quad', art: 'beam' },
  { id: 5, name: 'Solar Crown', ch: 'solar', a: '#f59e0b', b: '#451a03', solid: '#d97706', title: 'Download • Edit • Enjoy', sub: 'Molten Gold Edition', cats: 'quad', art: 'deck' },
  { id: 6, name: 'Amethyst Shard', ch: 'amethyst', a: '#d946ef', b: '#2e1065', solid: '#a21caf', title: 'Download • Edit • Enjoy', sub: 'Prism Crystal Edition', cats: 'quad', art: 'grid' },
  { id: 7, name: 'Sakura Shrine', ch: 'sakura', a: '#f43f5e', b: '#2b0b16', solid: '#e11d48', title: 'Download • Edit • Enjoy', sub: 'Autumn Temple Edition', cats: 'quad', art: 'moon' },
  { id: 8, name: 'Neon Butterfly', ch: 'butterfly', a: '#8b5cf6', b: '#1e1b4b', solid: '#7c3aed', title: 'Download • Edit • Enjoy', sub: 'Starlight Prism Edition', cats: 'quad', art: 'ring' },
  { id: 9, name: 'Emerald Matrix', ch: 'emerald', a: '#22c55e', b: '#052e16', solid: '#16a34a', title: 'Download • Edit • Enjoy', sub: 'Jade Shard Edition', cats: 'quad', art: 'grid' },
  { id: 10, name: 'Scarlet Blade', ch: 'scarlet', a: '#ef4444', b: '#1a0202', solid: '#b91c1c', title: 'Download • Edit • Enjoy', sub: 'Laser Noir Edition', cats: 'quad', art: 'slash' },
  { id: 11, name: 'Default v2', ch: 'v2', a: '#ff1f3d', b: '#2a0845', solid: '#e11d48', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Blood Moon Neon \u2022 Red \u00d7 Purple', cats: 'neon', art: 'moon' },
  { id: 12, name: 'Cyber HUD', ch: 'cyberhud', a: '#00e5ff', b: '#001a22', solid: '#00b8d4', title: 'SYSTEM ONLINE', sub: 'Tactical Interface Edition', cats: 'quad', art: 'grid' },
  { id: 13, name: 'Glass Aurora', ch: 'aurora', a: '#5eead4', b: '#1e1b4b', solid: '#14b8a6', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Frosted Aurora Edition', cats: 'tiles', art: 'ring' },
  { id: 14, name: 'Synthwave Sunset', ch: 'synth', a: '#ff2bd6', b: '#1a0536', solid: '#d11fb0', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Retro Outrun Edition', cats: 'circles', art: 'deck' },
  { id: 15, name: 'Mono Minimal Pro', ch: 'mono', a: '#f4f4f5', b: '#18181b', solid: '#71717a', title: 'Download. Edit. Enjoy.', sub: 'Clean Editorial Edition', cats: 'posters', art: 'slash' },
  { id: 16, name: 'Gold Noir Cinema', ch: 'noir', a: '#facc15', b: '#1c1405', solid: '#ca8a04', title: 'Now Showing', sub: 'Golden Age Film Reel Edition', cats: 'tiles', art: 'deck' },
  { id: 17, name: 'Ice Hologram', ch: 'holo', a: '#a5f3fc', b: '#0b1b3a', solid: '#38bdf8', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Holographic Prism Edition', cats: 'quad', art: 'beam' },
  { id: 18, name: 'Toxic Reactor', ch: 'toxic', a: '#a3e635', b: '#0a1a02', solid: '#65a30d', title: 'CONTAMINATED CLIPS', sub: 'Biohazard Lab Edition', cats: 'tiles', art: 'slash' },
  { id: 19, name: 'Manga Pop', ch: 'manga', a: '#fb923c', b: '#1c0f05', solid: '#ea580c', title: 'Download \u2022 Edit \u2022 Enjoy!', sub: 'Halftone Comic Edition', cats: 'posters', art: 'grid' },
  { id: 20, name: 'Royal Velvet', ch: 'royal', a: '#c4b5fd', b: '#1e0b3d', solid: '#7c3aed', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Velvet & Gold Luxe Edition', cats: 'circles', art: 'ring' }
];

const getSavedWallpaper = (uiId) => {
  try { return localStorage.getItem('sf_ui_wp_' + uiId) || ''; } catch { return ''; }
};

export function CharArt({ ch, className = 'w-full h-full' }) {
  const palette = {
    crimson: ['#ef4444', '#7f1d1d', '#09090b'],
    cosmic: ['#d946ef', '#4c1d95', '#090414'],
    obsidian: ['#cbd5e1', '#334155', '#050507'],
    dragon: ['#38bdf8', '#1d4ed8', '#04122b'],
    solar: ['#fbbf24', '#ea580c', '#1a0902'],
    amethyst: ['#c084fc', '#db2777', '#130524'],
    sakura: ['#fb7185', '#9f1239', '#120509'],
    butterfly: ['#a78bfa', '#ec4899', '#09051f'],
    emerald: ['#4ade80', '#15803d', '#02140a'],
    scarlet: ['#ef4444', '#991b1b', '#050000'],
    v2: ['#ff1f3d', '#7c3aed', '#070a14'],
    cyberhud: ['#00e5ff', '#0e7490', '#001018'],
    aurora: ['#5eead4', '#6366f1', '#0a0a24'],
    synth: ['#ff2bd6', '#6d28d9', '#12002b'],
    mono: ['#f4f4f5', '#52525b', '#09090b'],
    noir: ['#facc15', '#92400e', '#120c02'],
    holo: ['#a5f3fc', '#818cf8', '#050c1f'],
    toxic: ['#a3e635', '#166534', '#030a01'],
    manga: ['#fb923c', '#dc2626', '#120803'],
    royal: ['#c4b5fd', '#a16207', '#0e0522']
  };
  const [c1, c2, c3] = palette[ch] || palette.crimson;
  return (
    <svg viewBox="0 0 200 200" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={'g_' + (ch || 'default')} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor={c1} stopOpacity="0.85" />
          <stop offset="55%" stopColor={c2} stopOpacity="0.55" />
          <stop offset="100%" stopColor={c3} stopOpacity="1" />
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#g_${ch || 'default'})`} />
      <circle cx="100" cy="95" r="56" fill="none" stroke={c1} strokeWidth="2.5" strokeOpacity="0.5" />
      <path d="M72 62h56l-8 24H88l28 24-8 28H68l8-24h36L84 90z" fill={c1} fillOpacity="0.88" />
    </svg>
  );
}

export function FxBurst({ color = '#ef4444' }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
      <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full blur-3xl opacity-30" style={{ background: color }} />
      <div className="absolute -bottom-10 -left-10 w-36 h-36 rounded-full blur-3xl opacity-25" style={{ background: color }} />
    </div>
  );
}

export function UiHero({ ui, onSelectCategory, customTitle, customSub, glassMode = true }) {
  const [wp, setWp] = useState(() => getSavedWallpaper(ui?.id || 0));
  useEffect(() => {
    setWp(getSavedWallpaper(ui?.id || 0));
    const onWp = () => setWp(getSavedWallpaper(ui?.id || 0));
    window.addEventListener('sf-wallpaper-updated', onWp);
    return () => window.removeEventListener('sf-wallpaper-updated', onWp);
  }, [ui?.id]);

  if (!ui || ui.id === 0) return null;

  return (
    <div
      data-hero={ui.id}
      className={`sf-uihero relative overflow-hidden rounded-3xl p-5 mb-4 border transition-all ${glassMode ? 'sf-glass-card border-white/20' : 'border-zinc-800 bg-zinc-950'}`}
      style={{
        background: wp
          ? `linear-gradient(to top, rgba(0,0,0,0.88), rgba(0,0,0,0.28)), url(${wp}) center/cover no-repeat`
          : `radial-gradient(circle at 75% 25%, ${ui.a}44, ${ui.b} 72%, #050507 100%)`
      }}
    >
      <FxBurst color={ui.a} />
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-block text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-black/50 text-white border border-white/15">
            {ui.name}
          </span>
          <h2 className="text-xl font-black text-white leading-tight drop-shadow">
            {customTitle || ui.title || 'Download • Edit • Enjoy'}
          </h2>
          <p className="text-xs text-zinc-200/85 font-medium">
            {customSub || ui.sub || M}
          </p>
        </div>
        {!wp && (
          <div className="w-20 h-20 rounded-2xl overflow-hidden border border-white/20 shrink-0 shadow-xl">
            <CharArt ch={ui.ch} />
          </div>
        )}
      </div>
      {onSelectCategory && (
        <div className="relative z-10 grid grid-cols-4 gap-2 mt-4">
          {['Movies', 'Anime', 'Webseries', 'Game Characters'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className={`rounded-xl py-2 px-1 text-[10px] font-bold text-white transition active:scale-95 ${
                glassMode ? 'bg-white/10 backdrop-blur-md border border-white/20' : 'bg-zinc-900 border border-zinc-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function UiSettings({ uiId, setUiId, isOwner = false, saveGlobalUi }) {
  const [glassMode, setGlassMode] = useState(() => {
    try { return localStorage.getItem('sf_glass_mode') !== 'off'; } catch { return true; }
  });
  const [status, setStatus] = useState('');

  const toggleGlass = (val) => {
    setGlassMode(val);
    try {
      localStorage.setItem('sf_glass_mode', val ? 'on' : 'off');
      document.documentElement.classList.toggle('sf-classic-ui', !val);
      window.dispatchEvent(new Event('sf-glass-updated'));
    } catch {}
  };

  const handleSelectUi = async (id) => {
    setUiId(id);
    if (!isOwner) {
      setStatus(`UI set to ${UIS[id]?.name || 'Original'} on this device only (global UI is owner-controlled)`);
      return;
    }
    if (typeof saveGlobalUi !== 'function') {
      setStatus('Global sync unavailable. UI changed on this device only.');
      return;
    }
    setStatus('Saving global UI to cloud...');
    const res = await saveGlobalUi(id);
    if (res && res.ok) {
      try { localStorage.setItem('sf_global_ui_id', String(id)); } catch {}
      setStatus(`Global UI set to ${UIS[id]?.name || 'Original'} for all users (cloud confirmed)`);
    } else {
      setStatus(`Cloud save FAILED (${res?.code || 'unknown'}). UI changed on this device only.`);
    }
  };

  const handleWallpaperUpload = (e, targetId) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        localStorage.setItem('sf_ui_wp_' + targetId, String(reader.result));
        window.dispatchEvent(new Event('sf-wallpaper-updated'));
        setStatus(`Wallpaper updated for ${UIS[targetId]?.name || 'UI'}`);
      } catch {
        setStatus('Image too large for local storage. Use a smaller photo.');
      }
    };
    reader.readAsDataURL(file);
  };

  const resetWallpaper = (targetId) => {
    try {
      localStorage.removeItem('sf_ui_wp_' + targetId);
      window.dispatchEvent(new Event('sf-wallpaper-updated'));
      setStatus(`Wallpaper reset for ${UIS[targetId]?.name || 'UI'}`);
    } catch {}
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between bg-zinc-900/80 border border-white/10 rounded-2xl p-3">
        <div>
          <p className="text-xs font-black text-white">Glass UI Mode (iPhone Style)</p>
          <p className="text-[10px] text-zinc-400">Default ON. Turn off for classic non-glass tabs.</p>
        </div>
        <button
          type="button"
          onClick={() => toggleGlass(!glassMode)}
          className={`px-3 py-1.5 rounded-xl text-xs font-black transition ${glassMode ? 'bg-red-600 text-white' : 'bg-zinc-800 text-zinc-300'}`}
        >
          {glassMode ? 'Glass ON' : 'Classic'}
        </button>
      </div>

      {status && (
        <div className="text-[11px] font-bold text-emerald-400 bg-emerald-950/50 border border-emerald-500/30 rounded-xl px-3 py-2">
          {status}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {UIS.map((item) => {
          const active = uiId === item.id;
          return (
            <div
              key={item.id}
              className={`rounded-2xl p-2.5 border transition ${active ? 'border-red-500 bg-red-950/20' : 'border-white/10 bg-zinc-950'}`}
            >
              <button
                type="button"
                onClick={() => handleSelectUi(item.id)}
                className="w-full text-left space-y-2"
              >
                <div data-prev={item.id} className="sf-prev h-14 rounded-xl overflow-hidden border border-white/10 relative" style={{ '--a': item.a, '--b': item.b }}>
                  <div
                    className="w-full h-full sf-prev-bg"
                    style={{
                      background: `radial-gradient(circle at 75% 30%, ${item.a}66, ${item.b} 75%, #050507)`
                    }}
                  />
                  <span className="absolute bottom-1 left-1.5 text-[9px] font-black text-white bg-black/60 px-1.5 py-0.5 rounded">
                    {item.id === 0 ? 'Default' : `#${item.id}`}
                  </span>
                </div>
                <p className="text-[11px] font-black text-white truncate">{item.name}</p>
              </button>
              {isOwner && (
                <div className="flex items-center gap-1 mt-2">
                  <label className="flex-1 text-center cursor-pointer text-[9px] font-bold bg-white/10 hover:bg-white/20 text-white rounded-lg py-1">
                    Gallery Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleWallpaperUpload(e, item.id)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => resetWallpaper(item.id)}
                    className="text-[9px] font-bold bg-zinc-800 text-zinc-300 rounded-lg px-2 py-1"
                  >
                    Reset
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const MOODS = {
  Hype: '4K velocity beat drop with impact flash & shake',
  Sad: 'Slow Twixtor with subtle lens blur & soft fade',
  Badass: 'Hard cut sync with directional blur & red glow'
};

export function EditIdea() {
  const [who, setWho] = useState('Spider-Man');
  const [mood, setMood] = useState('Hype');
  const [copied, setCopied] = useState('');
  const text = `Character: ${who}\nStyle: ${mood} (${MOODS[mood]})\nCaption: ${who} 4K edit | Raw pack via SceneFlix @adyaan_aep\nTags: #sceneflix #adyaan_aep #twixtor #4kedit`;
  return (
    <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
      <h3 className="text-sm font-black text-white">Edit Idea & Caption Maker</h3>
      <input value={who} onChange={(e) => setWho(e.target.value)} placeholder="Character name" aria-label="Character name"
        className="w-full bg-black border border-zinc-800 rounded-xl px-3 py-2 text-xs text-white" />
      <div className="flex gap-2">
        {Object.keys(MOODS).map((m) => (
          <button key={m} type="button" onClick={() => setMood(m)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${mood === m ? 'bg-red-600 text-white' : 'bg-zinc-900 text-zinc-400'}`}>{m}</button>
        ))}
      </div>
      <pre className="whitespace-pre-wrap text-xs text-zinc-300 font-sans">{text}</pre>
      <button type="button" className="bg-white text-black text-xs font-black px-3 py-2 rounded-xl"
        onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(text), () => setCopied(''))}>
        {copied === text ? 'Copied' : 'Copy idea'}
      </button>
    </div>
  );
}
