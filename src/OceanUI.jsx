import React from 'react';
import { LayoutGrid, SlidersHorizontal, Users, Flame, Share2 } from 'lucide-react';

export const OCEAN_NAV = { vault: LayoutGrid, advanced: SlidersHorizontal, community: Users, requests: Flame, connect: Share2 };

const asset = (n) => `${import.meta.env.BASE_URL}ocean/${n}.webp`;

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

export const oceanKind = (n = '') => (/anime/i.test(n) ? 'anime' : /web|series/i.test(n) ? 'web' : /game/i.test(n) ? 'game' : /foot/i.test(n) ? 'foot' : /cricket/i.test(n) ? 'cricket' : /soon/i.test(n) ? 'soon' : 'movie');

export function OceanIcon({ name }) {
  return <img className="oc-icon" src={asset(oceanKind(name))} alt="" />;
}
