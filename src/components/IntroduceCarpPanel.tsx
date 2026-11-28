import React, { useState } from 'react';
import { ERA_INFO, EraId, SimulationSnapshot } from '../types/game';
import { SPECIES } from '../data/species';
import { RESOURCE_MAP } from '../data/resources';
import { CarpPortrait } from './CarpPortrait';
import { Plus, X, Fish } from 'lucide-react';
import {
  UiButton,
  UiIcon,
  UiNineSlicePanel,
  UiPriceCapsule,
  UiTab,
} from './UiKit';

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

  const visibleEras = ([1, 2, 3, 4, 5, 6] as EraId[]).filter(
    (e) => e <= snapshot.era || snapshot.mode === 'sandbox'
  );

  return (
    <UiNineSlicePanel
      chrome="dialog"
      borderScale={0.9}
      fallbackClassName="rounded-2xl bg-[#071822]/96 backdrop-blur-lg border border-teal-200/20 shadow-2xl"
      className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 bottom-20 top-16 z-30 sm:w-[860px] max-w-[96vw] flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-cyan-200/15">
        <div className="flex items-center gap-2.5 min-w-0">
          <UiIcon
            id="introduce"
            size={26}
            fallback={<Fish className="w-5 h-5 text-teal-300" />}
          />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-50">Introduce Carp</h2>
            <p className="text-xs text-slate-300">
              Select an unlocked species to release into your aquarium · Available EP:{' '}
              <span className="font-mono-num text-amber-300 font-semibold">
                {snapshot.mode === 'sandbox' ? '∞' : snapshot.evolutionPoints.toLocaleString()}
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#112d3d]/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Era Filter Tabs */}
      <div className="flex items-center gap-1.5 px-4 py-2 border-b border-cyan-200/12 overflow-x-auto">
        <UiTab type="button" selected={eraFilter === 'all'} onClick={() => setEraFilter('all')}>
          All Unlocked ({snapshot.speciesUnlocked.length})
        </UiTab>
        {visibleEras.map((e) => (
          <UiTab
            key={e}
            type="button"
            selected={eraFilter === e}
            onClick={() => setEraFilter(e)}
          >
            Era {ERA_INFO[e].roman}
          </UiTab>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-3 content-start">
        {unlockedSpecies.map((spec) => {
          const pop = snapshot.speciesPopulations[spec.id] ?? 0;
          const cost = snapshot.mode === 'sandbox' ? 0 : spec.costEP;
          const canAfford = snapshot.mode === 'sandbox' || snapshot.evolutionPoints >= cost;
          const foodAmt = snapshot.resources[spec.consumes]?.amount ?? 0;
          const foodDef = RESOURCE_MAP[spec.consumes];
          const prodDef = RESOURCE_MAP[spec.produces];

          return (
            <UiNineSlicePanel
              key={spec.id}
              chrome="store_card"
              borderScale={0.62}
              fallbackClassName="rounded-xl bg-[#0c2330]/90 border border-teal-200/12"
              className="flex items-center gap-3 p-2.5"
            >
              <CarpPortrait speciesId={spec.id} width={96} height={64} className="shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-semibold text-sm text-slate-50 truncate">
                    {String(spec.id).padStart(2, '0')}. {spec.name}
                  </h3>
                  <span className="text-xs font-mono-num text-slate-300 shrink-0">Pop {pop}</span>
                </div>
                <div className="mt-1 text-xs text-slate-200 truncate">
                  Eats <span className="text-teal-200">{foodDef?.name ?? spec.dietSummary}</span>{' '}
                  <span className="font-mono-num text-slate-300/80">({foodAmt.toFixed(0)})</span>
                </div>
                <div className="text-xs text-slate-300 truncate">
                  Creates{' '}
                  <span className="text-amber-200/95">
                    {prodDef?.name ?? spec.byproductSummary}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <UiPriceCapsule>
                    <UiIcon id="evolution" size={13} />
                    <span>{cost === 0 ? 'Free' : `${cost.toLocaleString()} EP`}</span>
                  </UiPriceCapsule>
                  <UiButton
                    type="button"
                    variant="accent"
                    disabled={!canAfford}
                    onClick={() => onSpawnCarp(spec.id)}
                    className="text-xs whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Introduce</span>
                  </UiButton>
                </div>
              </div>
            </UiNineSlicePanel>
          );
        })}
      </div>
    </UiNineSlicePanel>
  );
};
