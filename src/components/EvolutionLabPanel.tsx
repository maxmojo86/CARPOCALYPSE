import React from 'react';
import { ERA_INFO, SimulationSnapshot } from '../types/game';
import { SPECIES, SPECIES_MAP } from '../data/species';
import { RESOURCE_MAP } from '../data/resources';
import { CarpPortrait } from './CarpPortrait';
import { FlaskConical, CheckCircle2, X } from 'lucide-react';
import { UiButton, UiIcon, UiMeter, UiNineSlicePanel, UiPriceCapsule } from './UiKit';

interface EvolutionLabPanelProps {
  snapshot: SimulationSnapshot;
  onStartResearch: (speciesId: number) => void;
  onClose: () => void;
}

export const EvolutionLabPanel: React.FC<EvolutionLabPanelProps> = ({
  snapshot,
  onStartResearch,
  onClose,
}) => {
  const unlockedSet = new Set(snapshot.speciesUnlocked);
  const availableIds = snapshot.speciesAvailableToResearch;

  // Next locked species in line to give the player clear ecological direction
  const nextLocked = SPECIES.find(
    (s) => !unlockedSet.has(s.id) && !availableIds.includes(s.id)
  );

  const activeSpec = snapshot.activeResearch
    ? SPECIES_MAP[snapshot.activeResearch.speciesId]
    : null;
  const activePct = snapshot.activeResearch
    ? Math.min(100, (snapshot.activeResearch.progressSec / snapshot.activeResearch.durationSec) * 100)
    : 0;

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
            id="lab"
            size={26}
            fallback={<FlaskConical className="w-5 h-5 text-teal-300" />}
          />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-50">Evolution Laboratory</h2>
            <p className="text-xs text-slate-300">
              Research biological (and cosmological) adaptations whenever a new aquarium problem emerges ·{' '}
              <span className="font-mono-num text-amber-300 font-semibold">
                {snapshot.mode === 'sandbox' ? '∞' : `${snapshot.evolutionPoints.toLocaleString()} EP`}
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close lab"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#112d3d]/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Active Research Banner */}
        {snapshot.activeResearch && activeSpec && (
          <UiNineSlicePanel
            chrome="store_card"
            borderScale={0.65}
            fallbackClassName="rounded-xl bg-teal-950/60 border border-teal-400/40"
            className="p-3 flex flex-col sm:flex-row sm:items-center gap-4"
          >
            <CarpPortrait speciesId={activeSpec.id} width={104} height={68} animate />
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-sm text-teal-100">
                  Researching: {activeSpec.name}
                </div>
                <span className="font-mono-num text-xs text-teal-300">
                  {Math.round(activePct)}%
                </span>
              </div>
              <UiMeter value={activePct} color="#2dd4bf" height={14} ariaLabel="Research progress" />
              <p className="text-xs text-slate-200">
                Adapting gills to consume {RESOURCE_MAP[activeSpec.consumes]?.name ?? activeSpec.dietSummary}.
              </p>
            </div>
          </UiNineSlicePanel>
        )}

        {/* Available Research Cards */}
        <div>
          <h3 className="text-xs font-semibold text-teal-200/90 mb-3">
            Detected Problems Ready for Adaptation ({availableIds.length})
          </h3>
          {availableIds.length === 0 ? (
            <div className="p-5 rounded-xl bg-[#0b212e]/80 border border-teal-200/10 text-xs text-slate-300 space-y-2">
              {nextLocked ? (
                <>
                  <div className="font-medium text-slate-100">
                    No new ecological emergencies require research right now.
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Next potential adaptation will unlock when{' '}
                    <strong className="text-teal-200">
                      {RESOURCE_MAP[nextLocked.consumes]?.name ?? nextLocked.consumes}
                    </strong>{' '}
                    reaches{' '}
                    <span className="font-mono-num text-slate-200">
                      {nextLocked.unlockProblemThreshold}
                    </span>{' '}
                    (currently{' '}
                    <span className="font-mono-num text-amber-300">
                      {(snapshot.resources[nextLocked.consumes]?.amount ?? 0).toFixed(1)}
                    </span>
                    ).
                  </p>
                </>
              ) : (
                <div className="flex items-center gap-2 text-emerald-300 font-medium">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>All 50 carp species have been researched in this universe!</span>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {availableIds.map((spId) => {
                const spec = SPECIES_MAP[spId];
                const consumesDef = RESOURCE_MAP[spec.consumes];
                const producesDef = RESOURCE_MAP[spec.produces];
                const cost = snapshot.mode === 'sandbox' ? 0 : spec.researchCostEP;
                const canAfford = snapshot.mode === 'sandbox' || snapshot.evolutionPoints >= cost;
                const busy = snapshot.activeResearch !== null;

                return (
                  <UiNineSlicePanel
                    key={spec.id}
                    chrome="store_card"
                    borderScale={0.62}
                    fallbackClassName="rounded-xl bg-[#0c2330]/90 border border-teal-200/15"
                    className="p-3 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <CarpPortrait speciesId={spec.id} width={96} height={64} silhouette />
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-300">
                          Era {ERA_INFO[spec.era].roman} · Specimen #{String(spec.id).padStart(2, '0')}
                        </div>
                        <h4 className="font-semibold text-sm text-slate-50">{spec.name}</h4>
                        <p className="mt-1 text-xs text-slate-200">
                          Problem detected:{' '}
                          <span className="text-rose-300 font-medium">
                            {consumesDef?.name ?? spec.dietSummary}
                          </span>
                        </p>
                        <p className="text-xs text-slate-300">
                          Expected byproduct: {producesDef?.name ?? spec.byproductSummary}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-cyan-200/15 text-xs gap-2">
                      <UiPriceCapsule>
                        <UiIcon id="evolution" size={13} />
                        <span>
                          {cost === 0 ? 'Free' : `${cost.toLocaleString()} EP`} · {spec.researchDurationSec}s
                        </span>
                      </UiPriceCapsule>
                      <UiButton
                        type="button"
                        variant="accent"
                        disabled={!canAfford || busy}
                        onClick={() => onStartResearch(spec.id)}
                        className="text-xs whitespace-nowrap"
                      >
                        <FlaskConical className="w-3.5 h-3.5" />
                        <span>{busy ? 'Lab Busy' : 'Research'}</span>
                      </UiButton>
                    </div>
                  </UiNineSlicePanel>
                );
              })}
            </div>
          )}
        </div>

        {/* Completed Progress Summary */}
        <div className="pt-3 border-t border-cyan-200/15">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
            <span>Current Universe Progress</span>
            <span className="font-mono-num text-slate-100">
              {snapshot.speciesUnlocked.length} / 50 Species Unlocked
            </span>
          </div>
          <UiMeter
            value={(snapshot.speciesUnlocked.length / 50) * 100}
            color="#2dd4bf"
            height={14}
            ariaLabel="Species unlocked progress"
          />
        </div>
      </div>
    </UiNineSlicePanel>
  );
};
