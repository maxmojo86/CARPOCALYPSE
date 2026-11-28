import React from 'react';
import { SimulationSnapshot } from '../types/game';
import { ACHIEVEMENTS } from '../data/achievements';
import { BarChart3, CheckCircle2, Lock, X } from 'lucide-react';
import { UiIcon, UiNineSlicePanel } from './UiKit';

interface StatisticsPanelProps {
  snapshot: SimulationSnapshot;
  onClose: () => void;
}

export const StatisticsPanel: React.FC<StatisticsPanelProps> = ({ snapshot, onClose }) => {
  const unlockedAch = new Set([
    ...snapshot.achievements,
    ...snapshot.prestige.unlockedAchievements,
  ]);

  const hist = snapshot.history;
  const maxPop = Math.max(10, ...hist.map((h) => h.population));

  const buildPath = (extractor: (h: (typeof hist)[0]) => number, maxVal: number) =>
    hist
      .map((pt, idx) => {
        const x = hist.length > 1 ? (idx / (hist.length - 1)) * 320 : 160;
        const y = 74 - (Math.min(maxVal, extractor(pt)) / Math.max(1, maxVal)) * 64;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <UiNineSlicePanel
      chrome="dialog"
      borderScale={0.9}
      fallbackClassName="rounded-2xl bg-[#071822]/96 backdrop-blur-lg border border-teal-200/20 shadow-2xl"
      className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 bottom-20 top-16 z-30 sm:w-[920px] max-w-[96vw] flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-cyan-200/15">
        <div className="flex items-center gap-2.5 min-w-0">
          <UiIcon
            id="stats"
            size={26}
            fallback={<BarChart3 className="w-5 h-5 text-teal-300" />}
          />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-50">Statistics &amp; Achievements</h2>
            <p className="text-xs text-slate-300">
              Universe #{snapshot.prestige.universeNumber} · {unlockedAch.size} / {ACHIEVEMENTS.length} Achievements Earned
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close statistics"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#112d3d]/80 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <StatCard label="Aquarium Day" value={String(snapshot.day)} />
          <StatCard label="Species Unlocked" value={`${snapshot.speciesUnlocked.length} / 50`} />
          <StatCard
            label="Lifetime Consumed"
            value={Math.round(snapshot.prestige.lifetimeConsumedAllUniverses).toLocaleString()}
          />
          <StatCard label="Universe Resets" value={String(snapshot.prestige.totalResets)} />
        </div>

        {/* Live Telemetry Charts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#0b212e]/85 border border-teal-200/12">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-200">Carp Population</span>
              <span className="font-mono-num text-teal-300">{snapshot.totalPopulation} active</span>
            </div>
            <svg viewBox="0 0 320 80" className="w-full h-24 rounded-lg bg-[#06141d]">
              <polyline
                fill="none"
                stroke="#2dd4bf"
                strokeWidth="2.2"
                points={buildPath((h) => h.population, maxPop)}
              />
            </svg>
          </div>

          <div className="p-4 rounded-xl bg-[#0b212e]/85 border border-teal-200/12">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-200">Water Quality &amp; Stability</span>
              <span className="font-mono-num text-slate-300">
                W {snapshot.waterQuality}% · S {snapshot.stability}%
              </span>
            </div>
            <svg viewBox="0 0 320 80" className="w-full h-24 rounded-lg bg-[#06141d]">
              <polyline
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2"
                points={buildPath((h) => h.waterQuality, 100)}
              />
              <polyline
                fill="none"
                stroke="#fbbf24"
                strokeWidth="2"
                strokeDasharray="4 3"
                points={buildPath((h) => h.stability, 100)}
              />
            </svg>
          </div>
        </div>

        {/* Achievements Gallery */}
        <section>
          <h3 className="text-xs font-semibold text-teal-200/90 mb-3">
            Achievements ({unlockedAch.size} / {ACHIEVEMENTS.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ACHIEVEMENTS.map((ach) => {
              const earned = unlockedAch.has(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`p-3.5 rounded-xl border flex items-start gap-3 text-xs ${
                    earned
                      ? 'bg-teal-950/55 border-teal-400/40'
                      : 'bg-[#091c27]/75 border-teal-200/8 opacity-70'
                  }`}
                >
                  {earned ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                  ) : (
                    <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-100">{ach.name}</div>
                    <p className="mt-0.5 text-slate-400 leading-relaxed">{ach.description}</p>
                    <div className="mt-1 font-mono-num text-[11px] text-amber-300">
                      +{ach.epReward} EP
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </UiNineSlicePanel>
  );
};

const StatCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="p-3.5 rounded-xl bg-[#0b212e]/85 border border-teal-200/12">
    <div className="text-slate-400">{label}</div>
    <div className="font-mono-num text-lg font-semibold text-slate-50 mt-1">{value}</div>
  </div>
);
