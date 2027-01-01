import React, { useState, useEffect } from 'react';
import v2HeroArt from './assets/v2-hero.jpg';
import ui1HeroArt from './assets/ui1/hero.jpg';

const M = 'Movies • Anime • Web Series • Games';

// UI packs 1-10 redesigned (v3)
// Matches the 5x2 showcase: Crimson Eclipse, Cosmic Void, Obsidian Frost, Azure Dragon, Solar Crown,
// Amethyst Shard, Sakura Shrine, Neon Butterfly, Emerald Matrix, Scarlet Blade
// Removed from the app at the owner's request. Ids stay reserved so other themes keep their numbers.
export const HIDDEN_UIS = [2, 4, 5, 7, 8, 13, 14, 15, 20];

export const UIS = [
  { id: 0, name: 'Original', a: '#ef4444', b: '#09090b', solid: '#dc2626', title: 'Download • Edit • Enjoy', sub: M, cats: 'quad', art: 'crimson' },
  { id: 1, name: 'Midnight Bento', ch: 'bento', a: '#a855f7', b: '#1e0b3d', solid: '#7c3aed', title: 'Welcome to SceneFlix', sub: 'Neon Glass Edition', cats: 'tiles', art: 'ring' },
  { id: 2, name: 'Sunrise Blaze', ch: 'sunrise', a: '#fb7185', b: '#4a1a0a', solid: '#f43f5e', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Warm Sunrise Edition', cats: 'tiles', art: 'moon' },
  { id: 3, name: 'Ocean Depth', ch: 'ocean', a: '#22d3ee', b: '#083344', solid: '#0891b2', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Deep Sea Wave Edition', cats: 'quad', art: 'beam' },
  { id: 4, name: 'Forest Mist', ch: 'forest', a: '#4ade80', b: '#052e16', solid: '#16a34a', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Misty Woods Edition', cats: 'tiles', art: 'slash' },
  { id: 5, name: 'Blossom Night', ch: 'blossom', a: '#f9a8d4', b: '#3b0a24', solid: '#ec4899', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Cherry Blossom Edition', cats: 'circles', art: 'moon' },
  { id: 6, name: 'Carbon Racer', ch: 'carbon', a: '#f43f5e', b: '#18181b', solid: '#e11d48', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Carbon Fiber Speed Edition', cats: 'posters', art: 'deck' },
  { id: 7, name: 'Desert Gold', ch: 'desert', a: '#fbbf24', b: '#3a2205', solid: '#d97706', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Golden Dunes Edition', cats: 'tiles', art: 'ring' },
  { id: 8, name: 'Violet Nebula', ch: 'nebula', a: '#a78bfa', b: '#1a0b3d', solid: '#7c3aed', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Starfield Space Edition', cats: 'quad', art: 'grid' },
  { id: 9, name: 'Blueprint Tech', ch: 'blueprint', a: '#60a5fa', b: '#0a1f44', solid: '#2563eb', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Engineering Grid Edition', cats: 'posters', art: 'grid' },
  { id: 10, name: 'Ember Forge', ch: 'ember', a: '#fb923c', b: '#2a0a02', solid: '#ea580c', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Molten Forge Edition', cats: 'quad', art: 'slash' },
  { id: 11, name: 'Default v2', ch: 'v2', a: '#ff1f3d', b: '#2a0845', solid: '#e11d48', title: 'Download \u2022 Edit \u2022 Enjoy', sub: 'Blood Moon Neon \u2022 Red \u00d7 Purple', cats: 'tiles', art: 'moon' },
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
  try { return localStorage.getItem('sf_ui_wp_' + uiId) || localStorage.getItem('sf_gwp_' + uiId) || ''; } catch { return ''; }
};
const getSavedArt = (uiId) => {
  try { return localStorage.getItem('sf_gart_' + uiId) || ''; } catch { return ''; }
};
const compressImage = (file, max = 900, quality = 0.72) => new Promise((resolve) => {
  const keepAlpha = /png|webp|gif/i.test(file?.type || '');
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      try {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k));
        c.height = Math.max(1, Math.round(img.height * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(keepAlpha ? c.toDataURL('image/webp', 0.86) : c.toDataURL('image/jpeg', quality));
      } catch { resolve(String(reader.result)); }
    };
    img.onerror = () => resolve('');
    img.src = String(reader.result);
  };
  reader.onerror = () => resolve('');
  reader.readAsDataURL(file);
});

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
    bento: ['#818cf8', '#3730a3', '#0b0b24'],
    sunrise: ['#fb7185', '#c2410c', '#1a0805'],
    ocean: ['#22d3ee', '#0e7490', '#021a22'],
    forest: ['#4ade80', '#166534', '#02120a'],
    blossom: ['#f9a8d4', '#be185d', '#14040c'],
    carbon: ['#f43f5e', '#3f3f46', '#09090b'],
    desert: ['#fbbf24', '#b45309', '#140c02'],
    nebula: ['#a78bfa', '#6d28d9', '#08041a'],
    blueprint: ['#60a5fa', '#1d4ed8', '#030c1f'],
    ember: ['#fb923c', '#b91c1c', '#120401'],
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

export function UiHero({ ui, onSelectCategory, customTitle, customSub, glassMode = true, onPlay, isOwner = false, saveGlobalAsset }) {
  const [wp, setWp] = useState(() => getSavedWallpaper(ui?.id || 0));
  const [art, setArt] = useState(() => getSavedArt(ui?.id || 0));
  useEffect(() => {
    setWp(getSavedWallpaper(ui?.id || 0));
    setArt(getSavedArt(ui?.id || 0));
    const onWp = () => { setWp(getSavedWallpaper(ui?.id || 0)); setArt(getSavedArt(ui?.id || 0)); };
    window.addEventListener('sf-wallpaper-updated', onWp);
    return () => window.removeEventListener('sf-wallpaper-updated', onWp);
  }, [ui?.id]);

  const ownerCtl = (hid) => (
        isOwner && typeof saveGlobalAsset === 'function' && (
          <div className="absolute z-30 top-2 right-2 flex gap-1.5">
            <label className="cursor-pointer text-[10px] font-bold text-white bg-black/60 border border-white/25 backdrop-blur-md rounded-full px-2.5 py-1">
              🖼 Change Banner
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0]; e.target.value = '';
                  if (!f) return;
                  const data = await compressImage(f, 800, 0.8);
                  if (!data) return;
                  const res = await saveGlobalAsset('wp', hid, data);
                  if (res && res.ok) {
                    try { localStorage.setItem('sf_gwp_' + hid, data); localStorage.removeItem('sf_ui_wp_' + hid); window.dispatchEvent(new Event('sf-wallpaper-updated')); } catch {}
                  } else {
                    window.alert('Cloud save failed (' + (res?.code || 'unknown') + '). Hero not changed for others.');
                  }
                }}
              />
            </label>
            {wp && (
              <button
                type="button"
                className="text-[10px] font-bold text-white bg-black/60 border border-white/25 backdrop-blur-md rounded-full px-2.5 py-1"
                onClick={async () => {
                  const res = await saveGlobalAsset('wp', hid, null);
                  if (res && res.ok) {
                    try { localStorage.removeItem('sf_gwp_' + hid); localStorage.removeItem('sf_ui_wp_' + hid); window.dispatchEvent(new Event('sf-wallpaper-updated')); } catch {}
                  }
                }}
              >
                Reset
              </button>
            )}
          </div>
        )
  );

  if (!ui || ui.id === 0) return null;

  if (ui.id === 1) {
    const words = String(customTitle || 'Welcome to SceneFlix').trim().toUpperCase().split(/\s+/);
    const big = words.pop() || '';
    const small = words.join(' ');
    const flixAt = big.endsWith('FLIX') && big.length > 4 ? big.length - 4 : -1;
    const bg = wp || ui1HeroArt;
    return (
      <div data-hero="1" className="sf-uihero sf-ui1hero relative overflow-hidden mb-4">
        <div className="absolute inset-0" style={{ background: `url(${bg}) center/cover no-repeat, linear-gradient(120deg,#12062e,#2a0a2e)` }} />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg,rgba(10,3,28,.9) 0%,rgba(10,3,28,.55) 38%,rgba(10,3,28,0) 66%)' }} />
        <div className="absolute z-20 top-3 right-4 flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_#ef4444]" />
          <span className="w-2.5 h-2.5 rounded-full bg-white/50" />
          <span className="w-2.5 h-2.5 rounded-full bg-white/50" />
          <span className="w-2.5 h-2.5 rounded-full bg-white/35" />
        </div>
        <div className="relative z-10 p-4 min-h-[150px] flex flex-col justify-center gap-1">
          <span className="self-start text-[10px] font-black uppercase tracking-wide px-3 py-1 rounded-full text-white border border-violet-400/80 bg-violet-600/20 mb-1">
            {ui.name}
          </span>
          {small && <div className="text-[24px] leading-none font-black text-white tracking-tight">{small}</div>}
          <div className="text-[34px] leading-none font-black italic tracking-tight text-white">
            {flixAt > 0 ? (<>{big.slice(0, flixAt)}<span className="text-red-500">{big.slice(flixAt)}</span></>) : <span className="text-red-500">{big}</span>}
          </div>
          <p className="text-[13px] text-zinc-100 mt-0.5 relative inline-block self-start pb-1">
            {customSub || 'A Heaven For Editors'}
            <span className="absolute left-0 bottom-0 h-[2px] w-12 rounded bg-violet-400" />
          </p>
          <button
            type="button"
            onClick={() => onPlay && onPlay()}
            className="self-start mt-2 inline-flex items-center gap-3 pl-4 pr-1.5 py-1 rounded-full text-white font-black text-[13px] border border-violet-400/80 bg-gradient-to-b from-violet-500/30 to-violet-900/40 shadow-[0_0_14px_rgba(139,92,246,.6)] active:scale-95 transition"
          >
            Explore Now
            <span className="w-6 h-6 rounded-full bg-violet-500/60 border border-violet-300/70 flex items-center justify-center text-[12px]">&#8250;</span>
          </button>
        </div>
        <div className="absolute z-30 inset-x-0 top-7 h-10">{ownerCtl(1)}</div>
      </div>
    );
  }

  if (ui.id === 11) {
    const words = String(customTitle || 'Welcome to SceneFlix').trim().toUpperCase().split(/\s+/);
    const big = words.pop() || '';
    const small = words.join(' ');
    const flixAt = big.endsWith('FLIX') && big.length > 4 ? big.length - 4 : -1;
    const bg = wp || v2HeroArt;
    return (
      <div data-hero="11" className="sf-uihero sf-v2hero relative overflow-hidden rounded-3xl mb-4">
        <div
          className="absolute inset-0"
          style={{ background: `url(${bg}) right center/${wp ? 'cover' : 'auto 100%'} no-repeat, linear-gradient(120deg,#12041f,#1b0610)` }}
        />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg,rgba(8,2,16,.96) 0%,rgba(8,2,16,.78) 42%,rgba(8,2,16,0) 78%)' }} />
        <div className="relative z-10 p-4 pr-24 min-h-[165px] flex flex-col justify-center gap-1">
          <span className="self-start text-[11px] font-black uppercase tracking-wide px-3 py-1 rounded-full text-white border border-violet-400/70 bg-violet-600/25 mb-1">
            {ui.name}
          </span>
          {small && <div className="text-[26px] leading-none font-black text-white tracking-tight">{small}</div>}
          <div className="text-[40px] leading-none font-black tracking-tight text-white">
            {flixAt > 0 ? (<>{big.slice(0, flixAt)}<span className="text-red-500">{big.slice(flixAt)}</span></>) : <span className="text-red-500">{big}</span>}
          </div>
          <p className="text-sm text-zinc-200 mt-1 flex items-center gap-2">
            {customSub || 'A Heaven For Editors'}
            <span className="inline-block w-12 h-px bg-violet-400/80" />
          </p>
          <div className="flex items-center gap-2 mt-3">
            <span className="w-3 h-3 rounded-full bg-red-500" />
            <span className="w-3 h-3 rounded-full bg-white/25" />
            <span className="w-3 h-3 rounded-full bg-white/25" />
          </div>
        </div>
        {ownerCtl(11)}
        <button
          type="button"
          onClick={() => onPlay && onPlay()}
          title="Explore Vault"
          className="absolute z-20 right-[8%] top-1/2 -translate-y-1/2 w-[58px] h-[58px] rounded-full flex items-center justify-center border-[3px] border-violet-500 bg-black/70 backdrop-blur-md active:scale-95 transition"
        >
          <svg viewBox="0 0 24 24" className="w-6 h-6 ml-1" fill="#fff"><path d="M8 5v14l11-7z" /></svg>
        </button>
      </div>
    );
  }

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
        {(art || !wp) && (
          <div className="w-20 h-20 rounded-2xl overflow-hidden border border-white/20 shrink-0 shadow-xl">
            {art ? <img src={art} alt="" className="w-full h-full object-cover" /> : <CharArt ch={ui.ch} />}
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

export function UiSettings({ uiId, setUiId, isOwner = false, saveGlobalUi, saveGlobalAsset, onUseOwnerUi }) {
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
      setStatus(`Your own UI: ${UIS[id]?.name || 'Original'} (only on this device). Tap "Use Owner's UI" to go back to the owner's default.`);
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

  const uploadAsset = async (e, targetId, kind) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const label = kind === 'wp' ? 'Background' : 'Logo';
    const data = await compressImage(file, kind === 'wp' ? 900 : 300, kind === 'wp' ? 0.72 : 0.8);
    if (!data) { setStatus('Could not read that image.'); return; }
    if (typeof saveGlobalAsset !== 'function') { setStatus('Cloud unavailable.'); return; }
    setStatus(`Saving ${label.toLowerCase()} for all users...`);
    const res = await saveGlobalAsset(kind, targetId, data);
    if (res && res.ok) {
      try {
        localStorage.setItem((kind === 'wp' ? 'sf_gwp_' : 'sf_gart_') + targetId, data);
        if (kind === 'wp') localStorage.removeItem('sf_ui_wp_' + targetId);
        window.dispatchEvent(new Event('sf-wallpaper-updated'));
      } catch {}
      setStatus(`${label} updated for ${UIS[targetId]?.name || 'UI'} (all users, cloud confirmed)`);
    } else {
      setStatus(`${label} cloud save FAILED (${res?.code || 'unknown'}). Nothing changed for other users.`);
    }
  };

  const resetAsset = async (targetId, kind) => {
    const label = kind === 'wp' ? 'Background' : 'Logo';
    const res = typeof saveGlobalAsset === 'function' ? await saveGlobalAsset(kind, targetId, null) : null;
    if (res && res.ok) {
      try {
        localStorage.removeItem((kind === 'wp' ? 'sf_gwp_' : 'sf_gart_') + targetId);
        localStorage.removeItem('sf_ui_wp_' + targetId);
        window.dispatchEvent(new Event('sf-wallpaper-updated'));
      } catch {}
      setStatus(`${label} reset for ${UIS[targetId]?.name || 'UI'} (all users)`);
    } else {
      setStatus(`${label} reset FAILED (${res?.code || 'unknown'}).`);
    }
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

      {!isOwner && typeof onUseOwnerUi === 'function' && (
        <button
          type="button"
          onClick={() => { onUseOwnerUi(); setStatus("Now using the owner's UI (default)"); }}
          className="w-full text-xs font-black bg-zinc-900 border border-white/15 text-white rounded-2xl py-2.5"
        >
          Use Owner's UI (Default)
        </button>
      )}

      {status && (
        <div className="text-[11px] font-bold text-emerald-400 bg-emerald-950/50 border border-emerald-500/30 rounded-xl px-3 py-2">
          {status}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {UIS.filter((item) => !HIDDEN_UIS.includes(item.id)).map((item, idx) => {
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
                    {item.id === 0 ? 'Default' : `#${idx}`}
                  </span>
                </div>
                <p className="text-[11px] font-black text-white truncate">{item.name}</p>
              </button>
              {isOwner && (
                <div className="grid grid-cols-2 gap-1 mt-2">
                  <label className="text-center cursor-pointer text-[9px] font-bold bg-white/10 hover:bg-white/20 text-white rounded-lg py-1">
                    Background
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadAsset(e, item.id, 'wp')} />
                  </label>
                  <label className="text-center cursor-pointer text-[9px] font-bold bg-white/10 hover:bg-white/20 text-white rounded-lg py-1">
                    Logo
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadAsset(e, item.id, 'art')} />
                  </label>
                  <button type="button" onClick={() => resetAsset(item.id, 'wp')} className="text-[9px] font-bold bg-zinc-800 text-zinc-300 rounded-lg py-1">Reset BG</button>
                  <button type="button" onClick={() => resetAsset(item.id, 'art')} className="text-[9px] font-bold bg-zinc-800 text-zinc-300 rounded-lg py-1">Reset Logo</button>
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
