import React, { useState } from 'react';
import { SimulationSnapshot } from '../types/game';
import { RESOURCES, RESOURCE_MAP } from '../data/resources';
import { ChevronLeft, ChevronRight, Activity, Droplets, Wind, LifeBuoy } from 'lucide-react';
import { UiButton, UiIcon, UiMeter, UiNineSlicePanel } from './UiKit';

interface EnvironmentalDashboardProps {
  snapshot: SimulationSnapshot;
  onSelectResourceInWeb: (resourceId: string) => void;
  onEmergencyRecovery: () => void;
}

export const EnvironmentalDashboard: React.FC<EnvironmentalDashboardProps> = ({
  snapshot,
  onSelectResourceInWeb,
  onEmergencyRecovery,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const visibleResources = RESOURCES.filter((def) => {
    const st = snapshot.resources[def.id];
    if (!st) return false;
    if (def.id === 'aquatic_grass') return true;
    return st.discovered || st.amount > 0.5;
  })
    .sort((a, b) => {
      const sa = snapshot.resources[a.id]?.amount ?? 0;
      const sb = snapshot.resources[b.id]?.amount ?? 0;
      const aHigh = sa >= a.dangerThreshold ? 1 : 0;
      const bHigh = sb >= b.dangerThreshold ? 1 : 0;
      if (aHigh !== bHigh) return bHigh - aHigh;
      return b.era - a.era || sb - sa;
    })
    .slice(0, 12);

  if (collapsed) {
    return (
      <UiNineSlicePanel
        chrome="tooltip"
        borderScale={0.55}
        fallbackClassName="rounded-xl bg-[#071822]/90 backdrop-blur-md border border-teal-200/20 shadow-lg"
        className="fixed left-3 top-[62px] z-20"
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expand environmental monitors"
          className="px-2 py-1 flex items-center gap-1.5 text-xs text-slate-100 hover:text-teal-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <Activity className="w-3.5 h-3.5 text-teal-300" />
          <span className="font-semibold">Monitors</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </UiNineSlicePanel>
    );
  }

  return (
    <aside className="fixed left-3 top-[62px] z-20 w-64 sm:w-72 max-h-[calc(100vh-144px)] flex flex-col">
      <UiNineSlicePanel
        chrome="dialog"
        borderScale={0.72}
        fallbackClassName="rounded-2xl bg-[#071822]/88 backdrop-blur-md border border-teal-200/18 shadow-2xl"
        className="flex flex-col max-h-[calc(100vh-144px)] overflow-hidden"
      >
        <div className="flex items-center justify-between px-3 py-2 border-b border-cyan-200/15">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-100">
            <UiIcon
              id="water_quality"
              size={16}
              fallback={<Droplets className="w-3.5 h-3.5 text-teal-300" />}
            />
            <span>Aquarium Monitors</span>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label="Collapse environmental monitors"
            className="p-1 rounded text-slate-300 hover:text-white hover:bg-[#112d3d]/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Core Tank Vitals with Live meter_track Bars */}
        <div className="px-3 py-2 border-b border-cyan-200/12 space-y-2 text-[11px]">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-slate-300">
                <UiIcon
                  id="oxygen"
                  size={14}
                  fallback={<Wind className="w-3 h-3 text-sky-300" />}
                />
                <span>Oxygen</span>
              </span>
              <span className="font-mono-num font-semibold text-sky-200">
                {Math.round(snapshot.oxygen)}%
              </span>
            </div>
            <UiMeter
              value={snapshot.oxygen}
              color={
                snapshot.oxygen >= 65
                  ? '#38bdf8'
                  : snapshot.oxygen >= 35
                  ? '#fbbf24'
                  : '#fb7185'
              }
              height={12}
              ariaLabel="Tank oxygen saturation"
            />
          </div>

          <div className="flex items-center justify-between gap-2 text-slate-300">
            <span>Water Temp</span>
            <span className="font-mono-num text-cyan-200 font-semibold">
              {snapshot.planetaryTempC.toFixed(1)}°C
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-300">
                {snapshot.era >= 6 ? 'Reality Stability' : 'Ecological Stability'}
              </span>
              <span
                className={`font-mono-num font-semibold ${
                  snapshot.stability >= 70
                    ? 'text-teal-300'
                    : snapshot.stability >= 40
                    ? 'text-amber-300'
                    : 'text-rose-400'
                }`}
              >
                {Math.round(snapshot.era >= 6 ? snapshot.realityStability : snapshot.stability)}%
              </span>
            </div>
            <UiMeter
              value={snapshot.era >= 6 ? snapshot.realityStability : snapshot.stability}
              color={
                snapshot.stability >= 70
                  ? '#2dd4bf'
                  : snapshot.stability >= 40
                  ? '#fbbf24'
                  : '#fb7185'
              }
              height={12}
              ariaLabel="Aquarium stability"
            />
          </div>
        </div>

        {/* Live Resource Levels */}
        <div className="overflow-y-auto px-3 py-2 space-y-2">
          {visibleResources.map((def) => {
            const st = snapshot.resources[def.id];
            const amt = st?.amount ?? 0;
            const rate = st?.ratePerSec ?? 0;
            const pct = Math.min(100, (amt / Math.max(1, def.maxCapacity)) * 100);
            const isHazardous = def.waterQualityImpact < 0;
            const trendSymbol = rate > 0.08 ? '↑' : rate < -0.08 ? '↓' : '→';
            const trendColor =
              rate > 0.08
                ? isHazardous
                  ? 'text-rose-300'
                  : 'text-emerald-300'
                : rate < -0.08
                ? isHazardous
                  ? 'text-emerald-300'
                  : 'text-amber-300'
                : 'text-slate-400';

            return (
              <button
                key={def.id}
                type="button"
                onClick={() => onSelectResourceInWeb(def.id)}
                className="w-full text-left group cursor-pointer rounded-lg p-1 -m-1 hover:bg-[#102d3d]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              >
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-slate-100 group-hover:text-teal-200 truncate pr-2">
                    {def.name}
                  </span>
                  <span className="font-mono-num text-slate-200 shrink-0">
                    {amt.toFixed(0)} <span className={trendColor}>{trendSymbol}</span>
                  </span>
                </div>
                <UiMeter
                  value={pct}
                  color={def.color}
                  height={11}
                  ariaLabel={`${def.name} level`}
                />
              </button>
            );
          })}
        </div>

        {/* Emergency Recovery Prompt when tank population hits 0 */}
        {snapshot.totalPopulation === 0 && (
          <div className="px-3 py-2 border-t border-rose-400/25 bg-rose-950/35 space-y-1.5 text-[11px]">
            <p className="text-rose-200">Tank is empty! Deploy emergency starter carps.</p>
            <UiButton
              type="button"
              variant="accent"
              onClick={onEmergencyRecovery}
              className="w-full text-xs"
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span>Emergency Recovery</span>
            </UiButton>
          </div>
        )}

        {/* Subtle Research Prompt if a new problem is ready */}
        {snapshot.speciesAvailableToResearch.length > 0 && (
          <div className="px-3 py-2 border-t border-amber-300/25 bg-amber-950/35 text-[11px] text-amber-200">
            New adaptation available in Lab ({snapshot.speciesAvailableToResearch.length})
          </div>
        )}

        {/* Active Research Mini Bar */}
        {snapshot.activeResearch && (
          <div className="px-3 py-2 border-t border-teal-300/20 bg-teal-950/35 text-[11px] space-y-1">
            <div className="flex items-center justify-between text-teal-200">
              <span>Researching…</span>
              <span className="font-mono-num">
                {Math.min(
                  100,
                  Math.round(
                    (snapshot.activeResearch.progressSec /
                      snapshot.activeResearch.durationSec) *
                      100
                  )
                )}
                %
              </span>
            </div>
            <UiMeter
              value={Math.min(
                100,
                (snapshot.activeResearch.progressSec /
                  snapshot.activeResearch.durationSec) *
                  100
              )}
              color="#2dd4bf"
              height={11}
              ariaLabel="Active research progress"
            />
          </div>
        )}
      </UiNineSlicePanel>
    </aside>
  );
};

export { RESOURCE_MAP };
