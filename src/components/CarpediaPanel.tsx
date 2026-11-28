import React, { useState } from 'react';
import { ERA_INFO, EraId, SimulationSnapshot } from '../types/game';
import { SPECIES, SPECIES_MAP } from '../data/species';
import { CarpPortrait } from './CarpPortrait';
import { X } from 'lucide-react';

interface CarpediaPanelProps {
  snapshot: SimulationSnapshot;
  onClose: () => void;
}

export const CarpediaPanel: React.FC<CarpediaPanelProps> = ({ snapshot, onClose }) => {
  const [eraTab, setEraTab] = useState<EraId | 'all'>('all');
  const [selectedId, setSelectedId] = useState<number>(1);

  const knownSet = new Set([
    ...snapshot.speciesUnlocked,
    ...snapshot.prestige.permanentCarpediaIds,
  ]);

  const filtered = SPECIES.filter((s) => eraTab === 'all' || s.era === eraTab);
  const selectedSpec = SPECIES_MAP[selectedId] ?? SPECIES[0];
  const isKnown = knownSet.has(selectedSpec.id) || snapshot.mode === 'sandbox';

  return (
    <div className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 bottom-20 top-16 z-30 sm:w-[980px] max-w-[96vw] flex flex-col rounded-2xl bg-[#071822]/96 backdrop-blur-lg border border-teal-200/20 shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-teal-200/12">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-50">Carpedia</h2>
          <p className="text-xs text-slate-400">
            Illustrated Field Guide of Aquatic &amp; Cosmological Cyprinids ·{' '}
            <span className="font-mono-num text-teal-300 font-semibold">
              {knownSet.size} / 50
            </span>{' '}
            Catalogued
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Carpedia"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#112d3d] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Era Filter Bar */}
      <div className="flex items-center gap-1.5 px-5 py-2.5 border-b border-teal-200/10 overflow-x-auto">
        <button
          type="button"
          onClick={() => setEraTab('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
            eraTab === 'all'
              ? 'bg-teal-500 text-slate-950 font-semibold'
              : 'bg-[#0e2634] text-slate-300 hover:text-white'
          }`}
        >
          All 50
        </button>
        {([1, 2, 3, 4, 5, 6] as EraId[]).map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => setEraTab(e)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
              eraTab === e
                ? 'bg-teal-500 text-slate-950 font-semibold'
                : 'bg-[#0e2634] text-slate-300 hover:text-white'
            }`}
          >
            Era {ERA_INFO[e].roman}: {ERA_INFO[e].name}
          </button>
        ))}
      </div>

      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Grid List */}
        <div className="md:w-3/5 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5 content-start border-b md:border-b-0 md:border-r border-teal-200/12">
          {filtered.map((spec) => {
            const known = knownSet.has(spec.id) || snapshot.mode === 'sandbox';
            const active = selectedId === spec.id;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => setSelectedId(spec.id)}
                className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-950/70 border-teal-400/70'
                    : 'bg-[#0b212e]/80 border-teal-200/10 hover:border-teal-200/30'
                }`}
              >
                <CarpPortrait
                  speciesId={spec.id}
                  width={136}
                  height={76}
                  silhouette={!known}
                  className="w-full h-auto"
                />
                <div className="mt-2 text-xs font-medium text-slate-100 truncate">
                  {String(spec.id).padStart(2, '0')}. {known ? spec.name : 'Undiscovered'}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  Era {ERA_INFO[spec.era].roman}
                  {known && ` · Pop ${snapshot.speciesPopulations[spec.id] ?? 0}`}
                </div>
              </button>
            );
          })}
        </div>

        {/* Detail Specimen View */}
        <div className="md:w-2/5 overflow-y-auto p-5 space-y-4">
          <CarpPortrait
            speciesId={selectedSpec.id}
            width={320}
            height={176}
            silhouette={!isKnown}
            animate={isKnown}
            className="w-full h-auto"
          />

          <div>
            <div className="text-xs text-teal-300">
              Specimen #{String(selectedSpec.id).padStart(2, '0')} · Era {ERA_INFO[selectedSpec.era].roman} — {ERA_INFO[selectedSpec.era].name}
            </div>
            <h3 className="font-display text-xl font-bold text-slate-50 mt-0.5">
              {isKnown ? selectedSpec.name : 'Unclassified Specimen'}
            </h3>
            <p className="text-xs italic text-slate-400">
              {isKnown ? selectedSpec.scientificName : 'Cyprinus ???'}
            </p>
          </div>

          {isKnown ? (
            <>
              <p className="text-sm text-slate-200 leading-relaxed">
                {selectedSpec.commentary}
              </p>

              <div className="space-y-2 pt-3 border-t border-teal-200/12 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Diet</span>
                  <span className="text-right text-teal-200 font-medium">{selectedSpec.dietSummary}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Byproduct</span>
                  <span className="text-right text-amber-200 font-medium">{selectedSpec.byproductSummary}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Active Population</span>
                  <span className="font-mono-num text-slate-100">
                    {snapshot.speciesPopulations[selectedSpec.id] ?? 0}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Discovered</span>
                  <span className="font-mono-num text-slate-100">
                    Day {snapshot.discoveryDays[selectedSpec.id] ?? 1}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-teal-200/12 text-xs">
                <div>
                  <span className="text-emerald-300 font-semibold">Environmental Benefit: </span>
                  <span className="text-slate-300">{selectedSpec.benefits}</span>
                </div>
                <div>
                  <span className="text-rose-300 font-semibold">Environmental Hazard: </span>
                  <span className="text-slate-300">{selectedSpec.hazards}</span>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400 leading-relaxed">
              This species has not yet been catalogued in your aquarium. Continue managing emerging
              ecological consequences and check the Evolution Laboratory when unfamiliar problems arise.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
