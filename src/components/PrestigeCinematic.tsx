import React, { useEffect, useState } from 'react';
import { PRESTIGE_BONUSES } from '../data/achievements';
import { PrestigeState } from '../types/game';
import { CarpPortrait } from './CarpPortrait';

interface PrestigeCinematicProps {
  prestige: PrestigeState;
  onConfirmReset: (selectedBonusIds: string[]) => void;
  onCancel: () => void;
}

export const PrestigeCinematic: React.FC<PrestigeCinematicProps> = ({
  prestige,
  onConfirmReset,
  onCancel,
}) => {
  const [phase, setPhase] = useState<'confirm' | 'contracting' | 'dark' | 'grass' | 'bonuses'>('confirm');
  const [selectedBonuses, setSelectedBonuses] = useState<string[]>(
    prestige.activeBonuses.length > 0 ? prestige.activeBonuses : ['ep_multiplier', 'fast_research']
  );

  useEffect(() => {
    if (phase === 'contracting') {
      const t = window.setTimeout(() => setPhase('dark'), 2100);
      return () => clearTimeout(t);
    }
    if (phase === 'dark') {
      const t = window.setTimeout(() => setPhase('grass'), 2000);
      return () => clearTimeout(t);
    }
    if (phase === 'grass') {
      const t = window.setTimeout(() => setPhase('bonuses'), 2800);
      return () => clearTimeout(t);
    }
  }, [phase]);

  const toggleBonus = (id: string) => {
    setSelectedBonuses((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02070c]/95 backdrop-blur-md p-4">
      {phase === 'confirm' && (
        <div className="w-full max-w-lg rounded-2xl bg-[#081a25] border border-amber-300/35 p-6 space-y-4 shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-slate-50">
            Create a New Universe?
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Creator Carp and Original Carp have completed the grand cycle. Resetting the aquarium will
            collapse the current cosmos into a fresh 40-gallon tank while permanently retaining:
          </p>
          <ul className="text-xs text-teal-200/90 space-y-1.5 pl-4 list-disc">
            <li>All Carpedia discoveries ({prestige.permanentCarpediaIds.length}/50 recorded)</li>
            <li>All earned achievements &amp; lifetime consumption records</li>
            <li>Up to 2 permanent New Universe Plus evolutionary bonuses</li>
          </ul>
          <div className="flex justify-end gap-3 pt-3 border-t border-teal-200/15">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg bg-[#102b3a] hover:bg-[#173c51] text-slate-200 text-xs font-medium cursor-pointer"
            >
              Not Yet
            </button>
            <button
              type="button"
              onClick={() => setPhase('contracting')}
              className="px-5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold cursor-pointer"
            >
              Begin Universe Reset
            </button>
          </div>
        </div>
      )}

      {phase === 'contracting' && (
        <div className="text-center space-y-5 animate-pulse">
          <div className="w-28 h-28 mx-auto rounded-full bg-gradient-to-tr from-indigo-900 via-purple-600 to-amber-300 opacity-80 scale-75 transition-transform duration-1000" />
          <p className="font-display text-xl text-slate-200">
            Existing reality is politely contracting...
          </p>
          <p className="text-xs text-slate-400">
            Stars, corporations, kaiju, and pending litigation fade quietly into the filter.
          </p>
        </div>
      )}

      {phase === 'dark' && (
        <div className="text-center space-y-6">
          <div className="w-5 h-5 mx-auto rounded-full border-2 border-teal-200/80 animate-bounce" />
          <p className="font-display text-2xl text-slate-100">
            In the beginning, there was grass.
          </p>
        </div>
      )}

      {phase === 'grass' && (
        <div className="text-center space-y-5">
          <div className="inline-block">
            <CarpPortrait speciesId={1} width={180} height={110} animate />
          </div>
          <p className="font-display text-2xl text-emerald-300">
            In the beginning, there was grass.
          </p>
          <p className="font-display text-xl text-amber-300">Oh no.</p>
        </div>
      )}

      {phase === 'bonuses' && (
        <div className="w-full max-w-xl rounded-2xl bg-[#081a25] border border-teal-300/30 p-6 space-y-5 shadow-2xl">
          <div>
            <div className="text-xs text-amber-300 font-medium">
              New Universe Plus · Universe #{prestige.universeNumber + 1}
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-50 mt-1">
              Select up to 2 Evolutionary Bonuses
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PRESTIGE_BONUSES.map((b) => {
              const active = selectedBonuses.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => toggleBonus(b.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-950/75 border-teal-400/75 text-slate-50'
                      : 'bg-[#0d2432] border-teal-200/12 text-slate-300 hover:border-teal-200/35'
                  }`}
                >
                  <div className="font-semibold text-sm">{b.name}</div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">{b.description}</p>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-3 border-t border-teal-200/15">
            <button
              type="button"
              onClick={() => onConfirmReset(selectedBonuses)}
              className="px-6 py-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Enter Universe #{prestige.universeNumber + 1}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
