import React, { useMemo, useState } from 'react';
import {
  LayoutGrid, SlidersHorizontal, Users, Flame, Share2,
  Search, ChevronLeft, ChevronRight, ArrowRight, Sparkles, Play
} from 'lucide-react';

export const OCEAN_NAV = {
  vault: LayoutGrid,
  advanced: SlidersHorizontal,
  community: Users,
  requests: Flame,
  connect: Share2
};

const asset = (n) => `${import.meta.env.BASE_URL}ocean/${n}.webp`;

export const oceanKind = (n = '') =>
  (/anime/i.test(n) ? 'anime'
    : /web|series/i.test(n) ? 'web'
    : /game/i.test(n) ? 'game'
    : /foot/i.test(n) ? 'foot'
    : /cricket/i.test(n) ? 'cricket'
    : /soon/i.test(n) ? 'soon'
    : 'movie');

export function OceanIcon({ name }) {
  return <img className="oc-icon" src={asset(oceanKind(name))} alt="" />;
}

export function OceanHero() {
  return (
    <div className="oc-hero">
      <img className="oc-art" src={asset('banner')} alt="" />
      <img className="oc-logo" src={asset('logo')} alt="SceneFlix" />
      <div className="oc-copy">
        <span>OCEAN DEPTH</span>
        <h2>WELCOME TO<em>SCENE<b>FLIX</b></em></h2>
        <p>A Heaven For Editors</p>
      </div>
      <i />
    </div>
  );
}

function collectVaultData(vault = []) {
  const allClips = [];
  const allTitles = [];
  (Array.isArray(vault) ? vault : []).forEach((cat) => {
    const catName = cat?.name || 'Vault';
    const catId = cat?.id;
    const scan = (f, parentPath = [catId]) => {
      if (!f) return;
      const curPath = [...parentPath, f.id];
      const clips = Array.isArray(f.clips) ? f.clips : [];
      const firstThumb = f.thumbUrl || f.poster || clips.find((c) => c?.thumbUrl)?.thumbUrl || '';
      if (f.name) {
        allTitles.push({
          id: f.id,
          name: f.name,
          catId,
          catName,
          path: curPath,
          thumbUrl: firstThumb,
          clipCount: clips.length + (Array.isArray(f.subfolders) ? f.subfolders.length : 0),
          downloads: clips.reduce((sum, c) => sum + (Number(c?.downloads) || 0), 0)
        });
      }
      clips.forEach((c) => {
        if (!c) return;
        allClips.push({
          ...c,
          folderName: f.name || '',
          catId,
          catName,
          path: curPath,
          thumbUrl: c.thumbUrl || firstThumb || ''
        });
      });
      if (Array.isArray(f.subfolders)) {
        f.subfolders.forEach((sf) => scan(sf, curPath));
      }
    };
    if (Array.isArray(cat?.folders)) {
      cat.folders.forEach((f) => scan(f, [catId]));
    }
  });
  return { allClips, allTitles };
}

export function OceanStoreHome({ vault = [], onOpenPath, onOpenTab, onQuickSearch }) {
  const [spotIdx, setSpotIdx] = useState(0);
  const [recentTab, setRecentTab] = useState('All');
  const [searchText, setSearchText] = useState('');

  const { allClips, allTitles } = useMemo(() => collectVaultData(vault), [vault]);

  const categories = useMemo(() => {
    const names = (Array.isArray(vault) ? vault : []).map((c) => c?.name).filter(Boolean);
    return ['All', ...names.slice(0, 8)];
  }, [vault]);

  const spotlightItems = useMemo(() => {
    if (allTitles.length > 0) return allTitles.slice(0, 5);
    return (Array.isArray(vault) ? vault : []).slice(0, 5).map((c) => ({
      id: c.id,
      name: c.name || 'SceneFlix Pack',
      catId: c.id,
      catName: c.name || 'Vault',
      path: [c.id],
      thumbUrl: c.thumbUrl || asset(oceanKind(c.name)),
      clipCount: Array.isArray(c.folders) ? c.folders.length : 0,
      downloads: 0
    }));
  }, [allTitles, vault]);

  const currentSpot = spotlightItems[spotIdx % Math.max(1, spotlightItems.length)] || null;

  const recentClips = useMemo(() => {
    const filtered = recentTab === 'All'
      ? allClips
      : allClips.filter((c) => String(c.catName || '').toLowerCase() === recentTab.toLowerCase());
    return filtered.slice(0, 8);
  }, [allClips, recentTab]);

  const topClips = useMemo(() => {
    return [...allClips]
      .sort((a, b) => (Number(b.downloads) || 0) - (Number(a.downloads) || 0))
      .slice(0, 6);
  }, [allClips]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onQuickSearch) onQuickSearch(searchText.trim());
  };

  return (
    <div className="space-y-4 text-left text-white">
      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar border-b border-white/10">
        {['Explore', 'All packs', 'Recently added', 'Trending'].map((tab, i) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              if (tab === 'Recently added' && allTitles[0]) onOpenPath?.(allTitles[0].path);
              else if (tab === 'Trending' && onOpenTab) onOpenTab('requests');
            }}
            className={`px-3 py-1.5 text-[11px] font-bold whitespace-nowrap rounded-t-lg border-b-2 transition ${
              i === 0 ? 'border-orange-500 text-orange-400 bg-orange-500/10' : 'border-transparent text-zinc-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <form onSubmit={handleSearchSubmit} className="space-y-2">
        <div className="flex items-center gap-2 bg-[#141417] border border-white/10 rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-zinc-500 shrink-0" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search movies, characters, clips..."
            className="flex-1 bg-transparent text-xs text-white outline-none placeholder:text-zinc-500"
          />
          <button
            type="submit"
            className="w-7 h-7 rounded-lg bg-orange-500 hover:bg-orange-400 text-black flex items-center justify-center shrink-0 transition"
            aria-label="Search"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {spotlightItems.slice(0, 5).map((item) => (
            <button
              key={`chip-${item.id}`}
              type="button"
              onClick={() => onOpenPath?.(item.path)}
              className="px-2.5 py-1 rounded-full bg-[#18181c] border border-white/10 text-[10px] font-semibold text-zinc-300 hover:border-orange-500/60 hover:text-white whitespace-nowrap transition"
            >
              {item.name}
            </button>
          ))}
        </div>
      </form>

      {spotlightItems[0] && (
        <button
          type="button"
          onClick={() => onOpenPath?.(spotlightItems[0].path)}
          className="w-full flex items-center justify-between gap-2 bg-[#181214] border border-orange-500/30 rounded-xl px-3 py-2 text-left hover:border-orange-500/60 transition"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-400 shrink-0">
              NEW DROP
            </span>
            <span className="text-xs font-bold text-white truncate">{spotlightItems[0].name}</span>
          </div>
          <span className="text-[10px] font-mono text-orange-300 shrink-0">4K</span>
        </button>
      )}

      {currentSpot && (
        <div
          className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#121216] min-h-[185px] flex items-end"
          style={{
            background: currentSpot.thumbUrl
              ? `linear-gradient(90deg, rgba(10,10,14,0.95) 38%, rgba(10,10,14,0.35) 100%), url(${currentSpot.thumbUrl}) center/cover no-repeat`
              : `radial-gradient(circle at 80% 30%, rgba(249,115,22,0.35), rgba(88,28,135,0.35) 55%, #09090b 100%)`
          }}
        >
          <div className="relative z-10 p-4 space-y-2.5 w-full">
            <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-amber-300">
              <Sparkles className="w-2.5 h-2.5" /> SPOTLIGHT
            </span>
            <div>
              <h2 className="text-xl font-black tracking-tight text-white leading-tight line-clamp-2">
                {currentSpot.name}
              </h2>
              <p className="text-[11px] text-zinc-300 mt-0.5">
                {currentSpot.catName} • 4K • {currentSpot.clipCount} items
              </p>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => onOpenPath?.(currentSpot.path)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-black text-xs font-black transition"
              >
                Open pack <Play className="w-3 h-3 fill-black" />
              </button>
              <div className="flex items-center gap-1.5 bg-black/60 border border-white/10 rounded-full px-2 py-1">
                <button
                  type="button"
                  onClick={() => setSpotIdx((i) => (i - 1 + spotlightItems.length) % spotlightItems.length)}
                  className="text-zinc-300 hover:text-white"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-mono text-zinc-300">
                  {String(spotIdx + 1).padStart(2, '0')} / {String(spotlightItems.length).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => setSpotIdx((i) => (i + 1) % spotlightItems.length)}
                  className="text-zinc-300 hover:text-white"
                  aria-label="Next"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {spotlightItems.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {spotlightItems.map((it, idx) => (
            <button
              key={`up-${it.id}`}
              type="button"
              onClick={() => setSpotIdx(idx)}
              className={`shrink-0 w-16 h-16 rounded-xl overflow-hidden border transition relative ${
                idx === spotIdx ? 'border-orange-500 ring-1 ring-orange-500/50' : 'border-white/10 opacity-75 hover:opacity-100'
              }`}
            >
              <img
                src={it.thumbUrl || asset(oceanKind(it.catName))}
                alt={it.name}
                className="w-full h-full object-cover"
              />
              <span className="absolute bottom-0.5 right-0.5 text-[8px] font-mono bg-black/80 text-white px-1 rounded">
                0{idx + 1}
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black text-white flex items-center gap-1.5">
            <span className="w-1 h-4 rounded-full bg-orange-500" /> Recently added
          </h3>
          <button
            type="button"
            onClick={() => vault[0] && onOpenPath?.([vault[0].id])}
            className="text-[11px] font-bold text-orange-400 hover:text-orange-300 flex items-center gap-0.5"
          >
            All packs <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => (
            <button
              key={`rtab-${cat}`}
              type="button"
              onClick={() => setRecentTab(cat)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border transition ${
                recentTab === cat
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                  : 'bg-[#151519] border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {recentClips.length === 0 ? (
          <div className="bg-[#121216] border border-white/10 rounded-xl p-4 text-center text-xs text-zinc-400">
            No clips in this category yet. Open a folder to explore packs.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {recentClips.map((clip, i) => (
              <button
                key={`rc-${clip.id || i}`}
                type="button"
                onClick={() => onOpenPath?.(clip.path)}
                className="bg-[#121216] border border-white/10 hover:border-orange-500/50 rounded-xl overflow-hidden text-left transition"
              >
                <div className="aspect-[16/10] bg-zinc-900 overflow-hidden relative">
                  <img
                    src={clip.thumbUrl || asset(oceanKind(clip.catName))}
                    alt={clip.title || clip.folderName}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute bottom-1 right-1 text-[9px] font-black bg-black/80 text-orange-300 px-1.5 py-0.5 rounded">
                    {clip.resolution || '4K'}
                  </span>
                </div>
                <div className="p-2.5 space-y-0.5">
                  <p className="text-[11px] font-black text-white truncate">{clip.title || clip.folderName}</p>
                  <p className="text-[10px] text-zinc-400 truncate">
                    {clip.folderName || clip.catName} {clip.fps ? `• ${clip.fps}` : ''}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {topClips.length > 0 && (
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-orange-400" /> Most downloaded
            </h3>
            <span className="text-[10px] font-mono text-zinc-400">TOP {topClips.length}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {topClips.map((clip, idx) => (
              <button
                key={`top-${clip.id || idx}`}
                type="button"
                onClick={() => onOpenPath?.(clip.path)}
                className="bg-[#121216] border border-white/10 hover:border-orange-500/50 rounded-xl overflow-hidden text-left transition"
              >
                <div className="aspect-[16/10] bg-zinc-900 overflow-hidden relative">
                  <img
                    src={clip.thumbUrl || asset(oceanKind(clip.catName))}
                    alt={clip.title || clip.folderName}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 text-[10px] font-black bg-black/85 border border-orange-500/50 text-orange-400 px-1.5 py-0.5 rounded">
                    #{idx + 1}
                  </span>
                </div>
                <div className="p-2.5 space-y-0.5">
                  <p className="text-[11px] font-black text-white truncate">{clip.title || clip.folderName}</p>
                  <p className="text-[10px] text-zinc-400 truncate">
                    {clip.catName} • {clip.resolution || '4K'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {allTitles.length > 0 && (
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white">Browse by title</h3>
            <span className="text-[10px] font-mono text-zinc-400">{allTitles.length} titles</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {allTitles.slice(0, 8).map((t) => (
              <button
                key={`bt-${t.id}`}
                type="button"
                onClick={() => onOpenPath?.(t.path)}
                className="bg-[#121216] border border-white/10 hover:border-orange-500/50 rounded-xl overflow-hidden text-left transition"
              >
                <div className="aspect-[16/10] bg-zinc-900 overflow-hidden relative">
                  <img
                    src={t.thumbUrl || asset(oceanKind(t.catName))}
                    alt={t.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 text-[9px] font-bold bg-black/80 text-white px-1.5 py-0.5 rounded">
                    {t.catName}
                  </span>
                </div>
                <div className="p-2.5 space-y-0.5">
                  <p className="text-[11px] font-black text-white truncate">{t.name}</p>
                  <p className="text-[10px] text-zinc-400">
                    {t.clipCount} items {t.downloads > 0 ? `• ↓ ${t.downloads}` : ''}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
