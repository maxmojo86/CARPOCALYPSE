import React, { useEffect, useState } from 'react';
import { ERA_INFO, EraId, SimulationSnapshot } from '../types/game';
import { RESOURCES, RESOURCE_MAP } from '../data/resources';
import { getSpeciesByConsumes, getSpeciesByProduces } from '../data/species';
import { CarpPortrait } from './CarpPortrait';
import { ArrowRight, Plus, X } from 'lucide-react';

interface EcosystemWebPanelProps {
  snapshot: SimulationSnapshot;
  initialResourceId?: string | null;
  onSpawnCarp: (speciesId: number) => void;
  onClose: () => void;
}

export const EcosystemWebPanel: React.FC<EcosystemWebPanelProps> = ({
  snapshot,
  initialResourceId,
  onSpawnCarp,
  onClose,
}) => {
  const [selectedResourceId, setSelectedResourceId] = useState<string>(
    initialResourceId ?? 'aquatic_grass'
  );
  const [eraFilter, setEraFilter] = useState<EraId | 'all'>('all');

  useEffect(() => {
    if (initialResourceId && RESOURCE_MAP[initialResourceId]) {
      setSelectedResourceId(initialResourceId);
    }
  }, [initialResourceId]);

  const unlockedSet = new Set(snapshot.speciesUnlocked);

  const visibleResources = RESOURCES.filter((r) => {
    const st = snapshot.resources[r.id];
    const discovered = st?.discovered || r.id === 'aquatic_grass' || snapshot.mode === 'sandbox';
    if (!discovered) return false;
    return eraFilter === 'all' || r.era === eraFilter;
  });

  const selDef = RESOURCE_MAP[selectedResourceId] ?? RESOURCES[0];
  const selState = snapshot.resources[selDef.id];
  const producers = getSpeciesByProduces(selDef.id);
  const consumers = getSpeciesByConsumes(selDef.id);

  // Build SVG sparkline path from resource history
  const hist = selState?.history ?? [0];
  const maxH = Math.max(10, ...hist);
  const sparkPoints = hist
    .map((v, i) => {
      const px = hist.length > 1 ? (i / (hist.length - 1)) * 260 : 130;
      const py = 54 - (v / maxH) * 46;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 bottom-20 top-16 z-30 sm:w-[980px] max-w-[96vw] flex flex-col rounded-2xl bg-[#071822]/96 backdrop-blur-lg border border-teal-200/20 shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-teal-200/12">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-50">Interactive Ecosystem Web</h2>
          <p className="text-xs text-slate-400">
            Trace causal chains from resource to carp to inevitable secondary crisis. Highlighted nodes indicate bottlenecks.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close ecosystem web"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#112d3d] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Era Tabs */}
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
          All Discovered ({visibleResources.length})
        </button>
        {([1, 2, 3, 4, 5, 6] as EraId[])
          .filter((e) => e <= snapshot.era || snapshot.mode === 'sandbox')
          .map((e) => (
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

      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Causal Chain Flow List */}
        <div className="md:w-3/5 overflow-y-auto p-4 space-y-2.5 border-b md:border-b-0 md:border-r border-teal-200/12">
          {visibleResources.map((res) => {
            const st = snapshot.resources[res.id];
            const isBottleneck = st.amount >= res.dangerThreshold;
            const active = selectedResourceId === res.id;
            const cons = getSpeciesByConsumes(res.id)[0];
            const consPop = cons ? snapshot.speciesPopulations[cons.id] ?? 0 : 0;
            const consUnlocked = cons ? unlockedSet.has(cons.id) : false;

            return (
              <button
                key={res.id}
                type="button"
                onClick={() => setSelectedResourceId(res.id)}
                className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-950/75 border-teal-400/70'
                    : isBottleneck
                    ? 'bg-rose-950/35 border-rose-400/45 hover:border-rose-300/70'
                    : 'bg-[#0b212e]/80 border-teal-200/12 hover:border-teal-200/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: res.color }}
                    />
                    <span className="font-semibold text-slate-100 truncate">{res.name}</span>
                    {isBottleneck && (
                      <span className="text-[11px] font-medium text-rose-300">Bottleneck</span>
                    )}
                  </div>
                  <span className="font-mono-num text-slate-200 shrink-0">
                    {st.amount.toFixed(1)} {res.unit}
                  </span>
                </div>

                {cons && (
                  <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
                    <ArrowRight className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    <span className="truncate">
                      Consumed by{' '}
                      <strong className="text-slate-200">
                        {consUnlocked || snapshot.mode === 'sandbox' ? cons.name : 'Undiscovered Carp'}
                      </strong>
                      {consUnlocked && ` (Pop ${consPop})`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate text-amber-200/85">
                      {RESOURCE_MAP[cons.produces]?.name ?? cons.byproductSummary}
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Resource Inspector */}
        <div className="md:w-2/5 overflow-y-auto p-5 space-y-4 text-xs">
          <div>
            <div className="text-slate-400">
              Era {ERA_INFO[selDef.era].roman} · {selDef.unit}
            </div>
            <h3 className="font-display text-xl font-bold text-slate-50 mt-0.5">{selDef.name}</h3>
            <p className="mt-1.5 text-slate-300 leading-relaxed">{selDef.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[#0b212e] border border-teal-200/10">
            <div>
              <div className="text-slate-400">Current Level</div>
              <div className="font-mono-num text-base font-semibold text-slate-100 mt-0.5">
                {(selState?.amount ?? 0).toFixed(1)}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Net Growth Rate</div>
              <div
                className={`font-mono-num text-base font-semibold mt-0.5 ${
                  (selState?.ratePerSec ?? 0) > 0.1 ? 'text-amber-300' : 'text-teal-300'
                }`}
              >
                {(selState?.ratePerSec ?? 0) >= 0 ? '+' : ''}
                {(selState?.ratePerSec ?? 0).toFixed(2)}/s
              </div>
            </div>
          </div>

          {/* Historical Quantity Sparkline */}
          <div>
            <div className="text-slate-400 mb-1.5">Historical Quantity</div>
            <svg
              viewBox="0 0 260 60"
              className="w-full h-16 rounded-lg bg-[#06141d] border border-teal-200/12"
            >
              <polyline
                fill="none"
                stroke={selDef.color}
                strokeWidth="2"
                points={sparkPoints}
              />
            </svg>
          </div>

          {/* Producers */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-200">Produced By</div>
            {producers.length === 0 ? (
              <div className="text-slate-400">Natural aquarium growth or environmental conversion.</div>
            ) : (
              producers.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-[#0c2330] border border-teal-200/10"
                >
                  <span className="text-slate-200 font-medium">{p.name}</span>
                  <span className="font-mono-num text-slate-400">
                    Pop {snapshot.speciesPopulations[p.id] ?? 0}
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Recommended Consumer */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-200">Recommended Solution Carp</div>
            {consumers.map((c) => {
              const unlocked = unlockedSet.has(c.id) || snapshot.mode === 'sandbox';
              const cost = snapshot.mode === 'sandbox' ? 0 : c.costEP;
              const canAfford = snapshot.mode === 'sandbox' || snapshot.evolutionPoints >= cost;

              return (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-[#0c2330] border border-teal-200/15 space-y-2.5"
                >
                  <div className="flex items-center gap-3">
                    <CarpPortrait speciesId={c.id} width={76} height={50} silhouette={!unlocked} />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-100">
                        {unlocked ? c.name : 'Undiscovered Solution'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {unlocked
                          ? `Active Pop: ${snapshot.speciesPopulations[c.id] ?? 0} · Cost: ${
                              cost === 0 ? 'Free' : `${cost} EP`
                            }`
                          : `Unlock in Evolution Lab once ${selDef.name} reaches ${c.unlockProblemThreshold}.`}
                      </div>
                    </div>
                  </div>
                  {unlocked && (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onSpawnCarp(c.id)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg font-semibold ${
                        canAfford
                          ? 'bg-teal-500 hover:bg-teal-400 text-slate-950 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Introduce {c.name}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
