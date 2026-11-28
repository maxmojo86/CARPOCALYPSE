import React from 'react';
import { ERA_INFO, SimulationSnapshot } from '../types/game';
import {
  Pause,
  Play,
  Volume2,
  VolumeX,
  Maximize2,
} from 'lucide-react';

interface TopHudProps {
  snapshot: SimulationSnapshot;
  muted: boolean;
  onTogglePause: () => void;
  onSetSpeed: (speed: number) => void;
  onToggleMute: () => void;
  onResetCamera: () => void;
}

const SPEEDS = [1, 2, 5, 10];

export const TopHud: React.FC<TopHudProps> = ({
  snapshot,
  muted,
  onTogglePause,
  onSetSpeed,
  onToggleMute,
  onResetCamera,
}) => {
  const eraInfo = ERA_INFO[snapshot.era];

  const qualityLabel =
    snapshot.waterQuality >= 70
      ? 'text-emerald-300'
      : snapshot.waterQuality >= 40
      ? 'text-amber-300'
      : 'text-rose-300';

  const stabilityLabel =
    snapshot.stability >= 70
      ? 'text-teal-300'
      : snapshot.stability >= 40
      ? 'text-amber-300'
      : 'text-rose-300';

  return (
    <header className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between gap-3 px-3 sm:px-5 py-2.5 bg-[#071822]/90 backdrop-blur-md border-b border-teal-200/15">
      {/* Zone 1: Brand & Era */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <div className="h-9 rounded-md bg-white px-1.5 py-0.5 shadow-sm ring-1 ring-teal-200/30 flex items-center justify-center shrink-0">
          <img
            src="/assets/aistudio/Carpocalypse__Aquarium_Apocalypse_a86ea692.png"
            alt="CARPOCALYPSE"
            className="h-full w-auto object-contain select-none"
            draggable={false}
          />
        </div>
        <span className="hidden sm:inline font-display font-bold text-base lg:text-lg tracking-tight text-slate-50 whitespace-nowrap">
          CARPOCALYPSE
        </span>
        <span className="hidden md:inline text-xs text-slate-400 whitespace-nowrap">
          Day <strong className="font-mono-num text-slate-100">{snapshot.day}</strong>
          {' · '}
          Era {eraInfo.roman}: <span className="text-teal-200">{eraInfo.name}</span>
          {snapshot.prestige.universeNumber > 1 && ` · Universe ${snapshot.prestige.universeNumber}`}
        </span>
      </div>

      {/* Zone 2: Core Metrics */}
      <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm overflow-x-auto no-scrollbar">
        <div className="whitespace-nowrap shrink-0">
          <span className="text-slate-400 mr-1.5">EP</span>
          <span className="font-mono-num font-semibold text-amber-300">
            {snapshot.mode === 'sandbox' ? '∞' : snapshot.evolutionPoints.toLocaleString()}
          </span>
        </div>
        <div className="whitespace-nowrap shrink-0">
          <span className="text-slate-400 mr-1.5">CC</span>
          <span className="font-mono-num font-semibold text-emerald-300">
            {snapshot.mode === 'sandbox'
              ? '∞'
              : snapshot.carpCoins >= 1e6
              ? `${(snapshot.carpCoins / 1e6).toFixed(2)}M`
              : snapshot.carpCoins >= 1e4
              ? `${(snapshot.carpCoins / 1e3).toFixed(1)}k`
              : snapshot.carpCoins.toLocaleString()}
          </span>
        </div>
        <div className="whitespace-nowrap shrink-0" title={`Biomass: ${snapshot.currentBiomass} / ${snapshot.maxBiomass}`}>
          <span className="text-slate-400 mr-1.5">Pop</span>
          <span
            className={`font-mono-num font-semibold ${
              snapshot.overcrowded ? 'text-rose-400' : 'text-slate-100'
            }`}
          >
            {snapshot.totalPopulation.toLocaleString()}/{snapshot.maxPopulation.toLocaleString()}
          </span>
          {snapshot.overcrowded && (
            <span className="ml-1.5 text-[11px] font-semibold text-amber-300">
              Overcrowded
            </span>
          )}
        </div>
        <div className="hidden xl:block whitespace-nowrap shrink-0">
          <span className="text-slate-400 mr-1.5">Biomass</span>
          <span
            className={`font-mono-num font-semibold ${
              snapshot.currentBiomass > snapshot.maxBiomass ? 'text-rose-400' : 'text-cyan-200'
            }`}
          >
            {Math.round(snapshot.currentBiomass)}/{snapshot.maxBiomass}
          </span>
        </div>
        {snapshot.energyConsumed > 0 && (
          <div className="hidden xl:block whitespace-nowrap shrink-0">
            <span className="text-slate-400 mr-1.5">Power</span>
            <span
              className={`font-mono-num font-semibold ${
                snapshot.energyConsumed > snapshot.energyProduced ? 'text-rose-400' : 'text-cyan-300'
              }`}
            >
              {snapshot.energyConsumed}/{snapshot.energyProduced}W
            </span>
          </div>
        )}
        <div className="hidden sm:block whitespace-nowrap shrink-0">
          <span className="text-slate-400 mr-1.5">Stability</span>
          <span className={`font-mono-num font-semibold ${stabilityLabel}`}>
            {snapshot.stability}%
          </span>
        </div>
        <div className="hidden lg:block whitespace-nowrap shrink-0">
          <span className="text-slate-400 mr-1.5">Water</span>
          <span className={`font-mono-num font-semibold ${qualityLabel}`}>
            {snapshot.waterQuality}%
          </span>
        </div>
      </div>

      {/* Zone 3: Speed & Viewport Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onTogglePause}
          aria-label={snapshot.paused ? 'Resume simulation' : 'Pause simulation'}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0f2938] hover:bg-[#16384b] border border-teal-200/15 text-slate-100 transition-colors cursor-pointer"
        >
          {snapshot.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>

        <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0d2330] border border-teal-200/15">
          {SPEEDS.map((spd) => {
            const active = !snapshot.paused && snapshot.speed === spd;
            return (
              <button
                key={spd}
                type="button"
                onClick={() => onSetSpeed(spd)}
                className={`px-2.5 h-8 rounded-md text-xs font-mono-num font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-teal-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-[#143345]'
                }`}
              >
                {spd}×
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onResetCamera}
          title="Fit aquarium view"
          aria-label="Reset camera view"
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0f2938] hover:bg-[#16384b] border border-teal-200/15 text-slate-200 transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Unmute audio' : 'Mute audio'}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0f2938] hover:bg-[#16384b] border border-teal-200/15 text-slate-200 transition-colors cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-teal-300" />}
        </button>
      </div>
    </header>
  );
};
