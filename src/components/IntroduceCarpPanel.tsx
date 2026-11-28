import React, { useState } from 'react';
import { ERA_INFO, EraId, SimulationSnapshot } from '../types/game';
import { SPECIES } from '../data/species';
import { RESOURCE_MAP } from '../data/resources';
import { CarpPortrait } from './CarpPortrait';
import { Plus, X } from 'lucide-react';

interface IntroduceCarpPanelProps {
  snapshot: SimulationSnapshot;
  onSpawnCarp: (speciesId: number) => void;
  onClose: () => void;
}

export const IntroduceCarpPanel: React.FC<IntroduceCarpPanelProps> = ({
  snapshot,
  onSpawnCarp,
  onClose,
}) => {
  const [eraFilter, setEraFilter] = useState<EraId | 'all'>('all');
  const unlockedSet = new Set(snapshot.speciesUnlocked);

  const unlockedSpecies = SPECIES.filter(
    (s) => unlockedSet.has(s.id) && (eraFilter === 'all' || s.era === eraFilter)
  );

  const visibleEras = ([1, 2, 3, 4, 5, 6] as EraId[]).filter((e) => e <= snapshot.era || snapshot.mode === 'sandbox');

  return (
    <div className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 bottom-20 top-16 z-30 sm:w-[860px] max-w-[96vw] flex flex-col rounded-2xl bg-[#071822]/96 backdrop-blur-lg border border-teal-200/20 shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-teal-200/12">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-50">Introduce Carp</h2>
          <p className="text-xs text-slate-400">
            Select an unlocked species to release into your aquarium · Available EP:{' '}
            <span className="font-mono-num text-amber-300 font-semibold">
              {snapshot.mode === 'sandbox' ? '∞' : snapshot.evolutionPoints.toLocaleString()}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#112d3d] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Era Filter Tabs */}
      <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-teal-200/10 overflow-x-auto">
        <button
          type="button"
          onClick={() => setEraFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
            eraFilter === 'all'
              ? 'bg-teal-500 text-slate-950 font-semibold'
              : 'bg-[#0e2634] text-slate-300 hover:text-white'
          }`}
        >
          All Unlocked ({snapshot.speciesUnlocked.length})
        </button>
        {visibleEras.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => setEraFilter(e)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
              eraFilter === e
                ? 'bg-teal-500 text-slate-950 font-semibold'
                : 'bg-[#0e2634] text-slate-300 hover:text-white'
            }`}
          >
            Era {ERA_INFO[e].roman}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5 content-start">
        {unlockedSpecies.map((spec) => {
          const pop = snapshot.speciesPopulations[spec.id] ?? 0;
          const cost = snapshot.mode === 'sandbox' ? 0 : spec.costEP;
          const canAfford = snapshot.mode === 'sandbox' || snapshot.evolutionPoints >= cost;
          const foodAmt = snapshot.resources[spec.consumes]?.amount ?? 0;
          const foodDef = RESOURCE_MAP[spec.consumes];
          const prodDef = RESOURCE_MAP[spec.produces];

          return (
            <div
              key={spec.id}
              className="flex items-center gap-3.5 p-3.5 rounded-xl bg-[#0c2330]/90 border border-teal-200/12"
            >
              <CarpPortrait speciesId={spec.id} width={96} height={64} className="shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-sm text-slate-100 truncate">
                    {String(spec.id).padStart(2, '0')}. {spec.name}
                  </h3>
                  <span className="text-xs font-mono-num text-slate-400 shrink-0">
                    Pop {pop}
                  </span>
                </div>
                <div className="mt-1 text-xs text-slate-300 truncate">
                  Eats <span className="text-teal-200">{foodDef?.name ?? spec.dietSummary}</span>{' '}
                  <span className="font-mono-num text-slate-400">({foodAmt.toFixed(0)})</span>
                </div>
                <div className="text-xs text-slate-400 truncate">
                  Creates <span className="text-amber-200/90">{prodDef?.name ?? spec.byproductSummary}</span>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-mono-num text-amber-300">
                    {cost === 0 ? 'Free' : `${cost.toLocaleString()} EP`}
                  </span>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onSpawnCarp(spec.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                      canAfford
                        ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Introduce</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
