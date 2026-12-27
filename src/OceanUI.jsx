import React from 'react';
import { LayoutGrid, SlidersHorizontal, Users, Flame, Share2 } from 'lucide-react';

export const OCEAN_NAV = { vault: LayoutGrid, advanced: SlidersHorizontal, community: Users, requests: Flame, connect: Share2 };

const Logo = () => (
  <svg viewBox="0 0 64 64" className="oc-logo"><rect x="2" y="2" width="60" height="60" rx="16" fill="#12060c" stroke="#ff2d55" strokeWidth="2" /><path d="M44 16H21v18h14l-15 14h24V30H30z" fill="#f0142f" /></svg>
);

export function OceanHero({ sub }) {
  return (
    <div className="oc-hero">
      <img className="oc-art" src={`${import.meta.env.BASE_URL}ocean-hero.png`} alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
      <Logo />
      <div className="oc-copy">
        <span>OCEAN DEPTH</span>
        <h2>WELCOME TO<em>SCENE<b>FLIX</b></em></h2>
        <p>{sub || 'A Heaven For Editors'}</p>
      </div>
      <i />
    </div>
  );
}

const ICONS = {
  movie: ['#ff3b4e', <><path d="M6 20h36v20a3 3 0 01-3 3H9a3 3 0 01-3-3z" fill="currentColor" /><path d="M5 17l34-12 3 8-34 12z" fill="currentColor" /><path d="M20 25v13l11-6.500z" fill="#fff" /></>],
  anime: ['#2ea8ff', <path d="M24 24c4-1 5 5 0 6-7 1-10-9-3-13 9-5 19 3 16 12-4 12-23 13-28 1C5 19 17 7 31 9l11-5" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />],
  web: ['#2e8bff', <><rect x="4" y="8" width="40" height="27" rx="3" fill="none" stroke="currentColor" strokeWidth="4" /><path d="M20 15v13l11-6.500zM16 40h16v3H16z" fill="currentColor" /></>],
  game: ['#a855f7', <><path d="M13 14h22c8 0 13 26 6 26-5 0-6-8-10-8H17c-4 0-5 8-10 8-7 0-2-26 6-26z" fill="none" stroke="currentColor" strokeWidth="4" /><path d="M11 23h10M16 18v10M31 21h.1M36 26h.1" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></>],
  foot: ['#4ade80', <><circle cx="24" cy="24" r="19" fill="#f4f4f5" /><path d="M24 15l9 7-3 10H18l-3-10zM24 5v10M42 19l-9 3M36 40l-6-8M12 40l6-8M6 19l9 3" fill="#111" stroke="#111" strokeWidth="2" /></>],
  cricket: ['#fbbf24', <><path d="M32 4l6 4-4 8 3 2-17 26-10-6 17-27 3 2z" fill="currentColor" /><circle cx="37" cy="36" r="7" fill="#c2410c" /></>],
  soon: ['#e4e4e7', <><circle cx="24" cy="24" r="22" fill="#0a0a0f" /><text x="24" y="22" textAnchor="middle" fontSize="7.500" fontWeight="900" fill="#fff">COMING</text><text x="24" y="32" textAnchor="middle" fontSize="9" fontWeight="900" fill="#fff">SOON</text></>],
};

export const oceanKind = (n = '') => (/anime/i.test(n) ? 'anime' : /web|series/i.test(n) ? 'web' : /game/i.test(n) ? 'game' : /foot/i.test(n) ? 'foot' : /cricket/i.test(n) ? 'cricket' : /soon/i.test(n) ? 'soon' : 'movie');

export function OceanIcon({ name }) {
  const [color, shape] = ICONS[oceanKind(name)];
  return <svg viewBox="0 0 48 48" className="oc-icon" style={{ color, filter: `drop-shadow(0 0 7px ${color}) drop-shadow(0 0 16px ${color}88)` }}>{shape}</svg>;
}
