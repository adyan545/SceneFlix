import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Dna, ScanSearch, Sparkles, Wand2, Film, Music2, Palette, Gauge, Layers, Rocket, Scissors, Clapperboard } from 'lucide-react';

const ICONS = [Dna, ScanSearch, Wand2, Film, Music2, Palette, Gauge, Layers, Scissors, Clapperboard, Sparkles, Rocket];

export default function AdvGrid({ items, active, onPick, children }) {
  const [slot, setSlot] = useState(null);
  const [open, setOpen] = useState(false);
  const cols = window.innerWidth >= 640 ? 5 : 3;
  const at = items.findIndex((x) => x.id === active);
  const rowEnd = Math.min(items.length - 1, Math.floor(Math.max(at, 0) / cols) * cols + cols - 1);
  return (
    <>
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
        {items.map((sub, i) => {
          const Icon = ICONS[i % ICONS.length];
          const on = open && active === sub.id;
          return (
            <React.Fragment key={sub.id}>
              <button type="button" onClick={() => { setOpen(!on); onPick(sub.id); }} className={`aspect-square rounded-2xl border flex flex-col items-center justify-center gap-2 p-2 text-center ${on ? 'bg-gradient-to-br from-red-600 to-rose-900 border-red-400 text-white shadow-[0_0_18px_rgba(239,68,68,0.5)]' : 'bg-gradient-to-br from-zinc-900 to-black border-zinc-800 text-zinc-300'}`}>
                <Icon className={`w-9 h-9 ${on ? 'text-white' : 'text-red-400'}`} strokeWidth={1.6} />
                <span className="text-[10px] font-black leading-tight">{sub.label.replace(/^\d+\.\s*/, '')}</span>
              </button>
              {open && i === rowEnd && <div ref={setSlot} className="col-span-full min-w-0 space-y-3" />}
            </React.Fragment>
          );
        })}
      </div>
      {open && slot && createPortal(children, slot)}
    </>
  );
}
