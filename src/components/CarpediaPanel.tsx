import React, { useState } from 'react';
import { ERA_INFO, EraId, SimulationSnapshot } from '../types/game';
import { SPECIES, SPECIES_MAP } from '../data/species';
import { CarpPortrait } from './CarpPortrait';
import { X, BookOpen } from 'lucide-react';
import { UiIcon, UiNineSlicePanel, UiTab } from './UiKit';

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
    <UiNineSlicePanel
      chrome="dialog"
      borderScale={0.9}
      fallbackClassName="rounded-2xl bg-[#071822]/96 backdrop-blur-lg border border-teal-200/20 shadow-2xl"
      className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 bottom-20 top-16 z-30 sm:w-[980px] max-w-[96vw] flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-cyan-200/15">
        <div className="flex items-center gap-2.5 min-w-0">
          <UiIcon
            id="carpedia"
            size={26}
            fallback={<BookOpen className="w-5 h-5 text-teal-300" />}
          />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-50">Carpedia</h2>
            <p className="text-xs text-slate-300/90">
              Illustrated Field Guide of Aquatic &amp; Cosmological Cyprinids ·{' '}
              <span className="font-mono-num text-amber-300 font-semibold">
                {knownSet.size} / 50
              </span>{' '}
              Catalogued
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Carpedia"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#112d3d]/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Era Filter Bar using tab_idle / tab_selected */}
      <div className="flex items-center gap-1.5 px-4 py-2 border-b border-cyan-200/12 overflow-x-auto">
        <UiTab type="button" selected={eraTab === 'all'} onClick={() => setEraTab('all')}>
          All 50
        </UiTab>
        {([1, 2, 3, 4, 5, 6] as EraId[]).map((e) => (
          <UiTab
            key={e}
            type="button"
            selected={eraTab === e}
            onClick={() => setEraTab(e)}
          >
            Era {ERA_INFO[e].roman}: {ERA_INFO[e].name}
          </UiTab>
        ))}
      </div>

      <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
        {/* Grid List */}
        <div className="md:w-3/5 overflow-y-auto p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 content-start border-b md:border-b-0 md:border-r border-cyan-200/15">
          {filtered.map((spec) => {
            const known = knownSet.has(spec.id) || snapshot.mode === 'sandbox';
            const active = selectedId === spec.id;
            return (
              <UiNineSlicePanel
                key={spec.id}
                chrome="store_card"
                borderScale={0.55}
                fallbackClassName={`rounded-xl border ${
                  active
                    ? 'bg-teal-950/70 border-teal-400/70'
                    : 'bg-[#0b212e]/80 border-teal-200/10 hover:border-teal-200/30'
                }`}
                className={active ? 'ring-2 ring-amber-300/80 rounded-xl' : ''}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(spec.id)}
                  className="w-full p-1.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 rounded-lg"
                >
                  <CarpPortrait
                    speciesId={spec.id}
                    width={136}
                    height={76}
                    silhouette={!known}
                    className="w-full h-auto"
                  />
                  <div className="mt-1.5 text-xs font-semibold text-slate-100 truncate">
                    {String(spec.id).padStart(2, '0')}. {known ? spec.name : 'Undiscovered'}
                  </div>
                  <div className="text-[11px] text-slate-300/85 truncate">
                    Era {ERA_INFO[spec.era].roman}
                    {known && ` · Pop ${snapshot.speciesPopulations[spec.id] ?? 0}`}
                  </div>
                </button>
              </UiNineSlicePanel>
            );
          })}
        </div>

        {/* Detail Specimen View */}
        <div className="md:w-2/5 overflow-y-auto p-4 space-y-4">
          <UiNineSlicePanel
            chrome="store_card"
            borderScale={0.65}
            fallbackClassName="rounded-xl bg-[#0b212e]/85 border border-teal-200/15"
            className="p-2"
          >
            <CarpPortrait
              speciesId={selectedSpec.id}
              width={320}
              height={176}
              silhouette={!isKnown}
              animate={isKnown}
              className="w-full h-auto"
            />
          </UiNineSlicePanel>

          <div>
            <div className="text-xs text-teal-300">
              Specimen #{String(selectedSpec.id).padStart(2, '0')} · Era{' '}
              {ERA_INFO[selectedSpec.era].roman} — {ERA_INFO[selectedSpec.era].name}
            </div>
            <h3 className="font-display text-xl font-bold text-slate-50 mt-0.5">
              {isKnown ? selectedSpec.name : 'Unclassified Specimen'}
            </h3>
            <p className="text-xs italic text-slate-300/80">
              {isKnown ? selectedSpec.scientificName : 'Cyprinus ???'}
            </p>
          </div>

          {isKnown ? (
            <>
              <p className="text-sm text-slate-100 leading-relaxed">
                {selectedSpec.commentary}
              </p>

              <div className="space-y-2 pt-3 border-t border-cyan-200/15 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-300/80">Diet</span>
                  <span className="text-right text-teal-200 font-medium">
                    {selectedSpec.dietSummary}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-300/80">Byproduct</span>
                  <span className="text-right text-amber-200 font-medium">
                    {selectedSpec.byproductSummary}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-300/80">Active Population</span>
                  <span className="font-mono-num text-slate-100">
                    {snapshot.speciesPopulations[selectedSpec.id] ?? 0}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-300/80">Discovered</span>
                  <span className="font-mono-num text-slate-100">
                    Day {snapshot.discoveryDays[selectedSpec.id] ?? 1}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-cyan-200/15 text-xs">
                <div>
                  <span className="text-emerald-300 font-semibold">Environmental Benefit: </span>
                  <span className="text-slate-200">{selectedSpec.benefits}</span>
                </div>
                <div>
                  <span className="text-rose-300 font-semibold">Environmental Hazard: </span>
                  <span className="text-slate-200">{selectedSpec.hazards}</span>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-300 leading-relaxed">
              This species has not yet been catalogued in your aquarium. Continue managing emerging
              ecological consequences and check the Evolution Laboratory when unfamiliar problems
              arise.
            </p>
          )}
        </div>
      </div>
    </UiNineSlicePanel>
  );
};
