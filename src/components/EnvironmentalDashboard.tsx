import React, { useState } from 'react';
import { SimulationSnapshot } from '../types/game';
import { CATEGORY_LABELS, RESOURCES } from '../data/resources';
import { ChevronDown, ChevronRight, LifeBuoy, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

interface EnvironmentalDashboardProps {
  snapshot: SimulationSnapshot;
  onSelectResourceInWeb: (resourceId: string) => void;
  onEmergencyRecovery: () => void;
}

const CATEGORIES: Array<keyof typeof CATEGORY_LABELS> = [
  'natural',
  'civilization',
  'economy',
  'monsters',
  'planetary',
  'reality',
];

export const EnvironmentalDashboard: React.FC<EnvironmentalDashboardProps> = ({
  snapshot,
  onSelectResourceInWeb,
  onEmergencyRecovery,
}) => {
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggleCat = (cat: string) => {
    setCollapsed((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  if (!drawerOpen) {
    return (
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-label="Open environmental dashboard"
        className="fixed left-3 top-16 z-20 flex items-center gap-2 px-3 py-2 rounded-xl bg-[#071822]/90 backdrop-blur-md border border-teal-200/20 text-xs font-medium text-slate-200 hover:bg-[#0f2938] cursor-pointer"
      >
        <PanelLeftOpen className="w-4 h-4 text-teal-300" />
        <span className="hidden sm:inline">Environment</span>
      </button>
    );
  }

  const needsEmergency =
    snapshot.totalPopulation === 0 &&
    snapshot.evolutionPoints < 15 &&
    !snapshot.tutorial.active &&
    snapshot.mode !== 'sandbox';

  return (
    <aside className="fixed left-3 top-16 bottom-20 z-20 w-64 sm:w-72 flex flex-col rounded-2xl bg-[#071822]/88 backdrop-blur-md border border-teal-200/18 shadow-xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-teal-200/12">
        <div>
          <h2 className="text-xs font-semibold text-slate-100">Environmental Monitor</h2>
          <p className="text-[11px] text-slate-400">
            O₂ <span className="font-mono-num text-teal-200">{snapshot.oxygen}%</span>
            {' · '}
            Temp <span className="font-mono-num text-slate-200">{snapshot.planetaryTempC}°C</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Collapse environmental dashboard"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#112d3d] cursor-pointer"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-3">
        {/* Economy summary when unlocked */}
        {snapshot.economy.unlocked && (
          <div className="p-2.5 rounded-xl bg-[#0c2230]/80 border border-teal-200/10 text-xs space-y-1">
            <div className="font-medium text-amber-200">Aquarium Macroeconomy</div>
            <div className="flex justify-between text-slate-300">
              <span>GDP</span>
              <span className="font-mono-num">${Math.round(snapshot.economy.gdp).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Inflation</span>
              <span className="font-mono-num text-amber-300">
                {snapshot.economy.inflationRate.toFixed(1)}%
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Unemployment</span>
              <span className="font-mono-num">{snapshot.economy.unemploymentRate.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Fish Morale</span>
              <span className="font-mono-num">{Math.round(snapshot.economy.happiness)}%</span>
            </div>
          </div>
        )}

        {/* Reality Integrity readout in Era VI */}
        {snapshot.era >= 6 && (
          <div className="p-2.5 rounded-xl bg-[#18122b]/80 border border-purple-300/20 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-purple-200 font-medium">Reality Stability</span>
              <span className="font-mono-num text-purple-100 font-semibold">
                {snapshot.realityStability}%
              </span>
            </div>
          </div>
        )}

        {/* Progressive Resource Categories */}
        {CATEGORIES.map((cat) => {
          const visibleItems = RESOURCES.filter((r) => {
            if (r.category !== cat) return false;
            const st = snapshot.resources[r.id];
            return st && (st.discovered || st.amount >= 0.5 || (cat === 'natural' && r.id === 'aquatic_grass'));
          });

          if (visibleItems.length === 0) return null;
          const isCollapsed = collapsed[cat] ?? false;

          return (
            <div key={cat} className="border-b border-teal-200/10 pb-2.5 last:border-b-0">
              <button
                type="button"
                onClick={() => toggleCat(cat)}
                className="w-full flex items-center justify-between py-1 text-left text-xs font-semibold text-teal-200/90 hover:text-white cursor-pointer"
              >
                <span>{CATEGORY_LABELS[cat]}</span>
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>

              {!isCollapsed && (
                <div className="mt-1.5 space-y-2">
                  {visibleItems.map((res) => {
                    const st = snapshot.resources[res.id];
                    const pct = Math.min(100, (st.amount / res.maxCapacity) * 100);
                    const isDanger = st.amount >= res.dangerThreshold;
                    const rateSign = st.ratePerSec > 0.05 ? '+' : '';
                    return (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => onSelectResourceInWeb(res.id)}
                        className="w-full text-left group cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="text-slate-200 group-hover:text-teal-200 truncate">
                            {res.name}
                          </span>
                          <span
                            className={`font-mono-num shrink-0 ${
                              isDanger ? 'text-rose-300 font-semibold' : 'text-slate-300'
                            }`}
                          >
                            {st.amount.toFixed(1)}
                            <span className="text-[10px] text-slate-500 ml-1">
                              {rateSign}
                              {st.ratePerSec.toFixed(1)}/s
                            </span>
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-200"
                            style={{
                              width: `${Math.max(2, pct)}%`,
                              backgroundColor: isDanger ? '#fb7185' : res.color,
                            }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {needsEmergency && (
          <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-400/35 text-xs space-y-2">
            <div className="font-semibold text-amber-200">Ecosystem Collapse Protection</div>
            <p className="text-amber-100/80 leading-relaxed">
              Your aquarium has run out of carps and Evolution Points. Request an emergency starter grant.
            </p>
            <button
              type="button"
              onClick={onEmergencyRecovery}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold cursor-pointer"
            >
              <LifeBuoy className="w-3.5 h-3.5" />
              <span>Restore Starter Carp</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
