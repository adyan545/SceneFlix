import React from 'react';
import { Dna, ScanSearch, Sparkles, Wand2, Film, Music2, Palette, Gauge, Layers, Rocket, Scissors, Clapperboard } from 'lucide-react';

const ICONS = [Dna, ScanSearch, Wand2, Film, Music2, Palette, Gauge, Layers, Scissors, Clapperboard, Sparkles, Rocket];

export default function AdvGrid({ items, active, onPick }) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
      {items.map((sub, i) => {
        const Icon = ICONS[i % ICONS.length];
        const on = active === sub.id;
        return (
          <button key={sub.id} type="button" onClick={() => onPick(sub.id)} className={`aspect-square rounded-2xl border flex flex-col items-center justify-center gap-2 p-2 text-center ${on ? 'bg-gradient-to-br from-red-600 to-rose-900 border-red-400 text-white shadow-[0_0_18px_rgba(239,68,68,0.5)]' : 'bg-gradient-to-br from-zinc-900 to-black border-zinc-800 text-zinc-300'}`}>
            <Icon className={`w-9 h-9 ${on ? 'text-white' : 'text-red-400'}`} strokeWidth={1.6} />
            <span className="text-[10px] font-black leading-tight">{sub.label.replace(/^\d+\.\s*/, '')}</span>
          </button>
        );
      })}
    </div>
  );
}
