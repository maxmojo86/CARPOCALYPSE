import React from 'react';
import { ERA_INFO, SimulationSnapshot } from '../types/game';
import { AQUARIUM_TIER_MAP } from '../data/store';
import {
  Pause,
  Play,
  FastForward,
  Volume2,
  VolumeX,
  RotateCcw,
  Coins,
  Zap,
  ZoomIn,
  ZoomOut,
  Droplets,
  Wind,
  Fish,
  Dna,
} from 'lucide-react';
import {
  UiButton,
  UiIcon,
  UiIconSocket,
  UiMeter,
  UiNineSlicePanel,
  UiPriceCapsule,
} from './UiKit';

interface TopHudProps {
  snapshot: SimulationSnapshot;
  muted: boolean;
  onTogglePause: () => void;
  onSetSpeed: (speed: 1 | 2 | 5) => void;
  onToggleMute: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetCamera: () => void;
}

function formatCompact(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e4) return `${(n / 1e3).toFixed(1)}k`;
  return Math.round(n).toLocaleString();
}

export const TopHud: React.FC<TopHudProps> = ({
  snapshot,
  muted,
  onTogglePause,
  onSetSpeed,
  onToggleMute,
  onZoomIn,
  onZoomOut,
  onResetCamera,
}) => {
  const eraMeta = ERA_INFO[snapshot.era];
  const tierDef = AQUARIUM_TIER_MAP[snapshot.aquariumTier];
  const waterColor =
    snapshot.waterQuality >= 70
      ? '#34d399'
      : snapshot.waterQuality >= 40
      ? '#fbbf24'
      : '#fb7185';
  const oxygenColor =
    snapshot.oxygen >= 65
      ? '#38bdf8'
      : snapshot.oxygen >= 35
      ? '#fbbf24'
      : '#fb7185';
  const energyDeficit = snapshot.energyConsumed > snapshot.energyProduced;
  const biomassPct =
    snapshot.maxBiomass > 0
      ? Math.round((snapshot.currentBiomass / snapshot.maxBiomass) * 100)
      : 0;

  return (
    <header className="fixed top-0 inset-x-0 z-20 pointer-events-none px-1.5 sm:px-3 pt-1">
      <UiNineSlicePanel
        chrome="top_hud"
        borderScale={0.78}
        fallbackClassName="rounded-2xl bg-[#071822]/90 backdrop-blur-md border border-teal-200/20 shadow-xl"
        className="pointer-events-auto max-w-[1440px] mx-auto px-2 sm:px-3 py-1 flex items-center justify-between gap-2"
      >
        {/* Left: Brand Logo & Era / Tier Context */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/assets/aistudio/Carpocalypse__Aquarium_Apocalypse_a86ea692.png"
              alt="CARPOCALYPSE"
              className="h-8 sm:h-9 w-auto object-contain shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
            />
            <span className="hidden lg:inline text-xs font-medium text-teal-200/90 truncate">
              Era {eraMeta.roman}: {eraMeta.name}
              {tierDef ? ` · T${tierDef.tier}` : ''}
            </span>
          </div>

          <span className="hidden md:inline-block h-4 w-px bg-teal-200/20" />

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300 font-mono-num shrink-0">
            <span className="text-slate-400">Day</span>
            <span className="text-slate-100 font-semibold">{snapshot.day}</span>
          </div>

          {snapshot.mode === 'sandbox' && (
            <span className="text-[11px] font-semibold text-amber-300 shrink-0">SANDBOX</span>
          )}
        </div>

        {/* Center: Compact Live Metrics with Illustrated Icons & Meter Track */}
        <div className="flex items-center gap-2 sm:gap-3.5 text-xs overflow-x-auto no-scrollbar">
          {/* CarpCoins */}
          <UiPriceCapsule className="shrink-0">
            <UiIcon
              id="carp_coin"
              size={16}
              fallback={<Coins className="w-3.5 h-3.5 text-amber-400" />}
            />
            <span className="text-amber-200 font-semibold">
              {snapshot.mode === 'sandbox' ? '∞' : formatCompact(snapshot.carpCoins)}
            </span>
            <span className="text-[10px] text-amber-300/80 hidden sm:inline">CC</span>
            <span
              className={`hidden xl:inline text-[11px] ${
                snapshot.ccIncomePerSec >= 0 ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              ({snapshot.ccIncomePerSec >= 0 ? '+' : ''}
              {snapshot.ccIncomePerSec.toFixed(1)}/s)
            </span>
          </UiPriceCapsule>

          {/* Evolution Points */}
          <div className="flex items-center gap-1.5 font-mono-num shrink-0" title="Evolution Points">
            <UiIcon
              id="evolution"
              size={18}
              fallback={<Dna className="w-3.5 h-3.5 text-cyan-300" />}
            />
            <span className="text-cyan-200 font-semibold">
              {snapshot.mode === 'sandbox' ? '∞' : formatCompact(snapshot.evolutionPoints)}
            </span>
            <span className="text-[10px] text-slate-400 hidden sm:inline">EP</span>
          </div>

          {/* Population */}
          <div
            className="flex items-center gap-1.5 font-mono-num shrink-0"
            title={`Population & Biomass (${biomassPct}% of capacity)`}
          >
            <UiIcon
              id="population"
              size={18}
              fallback={<Fish className="w-3.5 h-3.5 text-slate-200" />}
            />
            <span className="text-slate-100 font-semibold">{snapshot.totalPopulation}</span>
            <span
              className={`hidden md:inline text-[10px] ${
                biomassPct > 90
                  ? 'text-rose-300'
                  : biomassPct > 70
                  ? 'text-amber-300'
                  : 'text-slate-400'
              }`}
            >
              ({biomassPct}%)
            </span>
          </div>

          {/* Water Quality with Live Meter Track */}
          <div
            className="hidden sm:flex items-center gap-1.5 font-mono-num shrink-0"
            title={`Water Quality: ${snapshot.waterQuality}%`}
          >
            <UiIcon
              id="water_quality"
              size={18}
              fallback={<Droplets className="w-3.5 h-3.5 text-teal-300" />}
            />
            <div className="hidden lg:block w-14">
              <UiMeter
                value={snapshot.waterQuality}
                color={waterColor}
                height={12}
                ariaLabel="Water quality"
              />
            </div>
            <span className="font-semibold text-slate-100">{snapshot.waterQuality}%</span>
          </div>

          {/* Oxygen with Live Meter Track */}
          <div
            className="hidden md:flex items-center gap-1.5 font-mono-num shrink-0"
            title={`Oxygen Saturation: ${Math.round(snapshot.oxygen)}%`}
          >
            <UiIcon
              id="oxygen"
              size={18}
              fallback={<Wind className="w-3.5 h-3.5 text-sky-300" />}
            />
            <div className="hidden xl:block w-14">
              <UiMeter
                value={snapshot.oxygen}
                color={oxygenColor}
                height={12}
                ariaLabel="Oxygen level"
              />
            </div>
            <span className="font-semibold text-sky-200">{Math.round(snapshot.oxygen)}%</span>
          </div>

          {/* Power Grid (visible when equipment draws power) */}
          {(snapshot.energyConsumed > 0 || snapshot.energyProduced > 20) && (
            <div
              className="hidden xl:flex items-center gap-1 font-mono-num shrink-0"
              title="Aquarium Electrical Power Grid"
            >
              <Zap
                className={`w-3.5 h-3.5 ${energyDeficit ? 'text-rose-400' : 'text-cyan-400'}`}
              />
              <span className={`font-semibold ${energyDeficit ? 'text-rose-400' : 'text-cyan-200'}`}>
                {snapshot.energyConsumed}/{snapshot.energyProduced}W
              </span>
            </div>
          )}

          {/* Passed Inspections Counter */}
          {snapshot.passedInspections.length > 0 && (
            <div
              className="hidden 2xl:flex items-center gap-1 text-amber-200 font-semibold font-mono-num shrink-0"
              title="Passed Aquarium Inspections"
            >
              <UiIcon id="inspection" size={16} />
              <span className="text-[11px]">{snapshot.passedInspections.length}</span>
            </div>
          )}
        </div>

        {/* Right: Speed, Zoom & Audio Controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            aria-label={snapshot.paused ? 'Resume simulation' : 'Pause simulation'}
            title={snapshot.paused ? 'Resume' : 'Pause'}
            className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer"
          >
            <UiIconSocket size={32} active={snapshot.paused}>
              {snapshot.paused ? (
                <UiIcon
                  id="play"
                  size={16}
                  fallback={<Play className="w-3.5 h-3.5 text-amber-300" />}
                />
              ) : (
                <UiIcon
                  id="pause"
                  size={16}
                  fallback={<Pause className="w-3.5 h-3.5 text-slate-100" />}
                />
              )}
            </UiIconSocket>
          </button>

          {([1, 2, 5] as const).map((spd) => {
            const active = !snapshot.paused && snapshot.speed === spd;
            return (
              <UiButton
                key={spd}
                type="button"
                variant="compact"
                active={active}
                onClick={() => onSetSpeed(spd)}
                aria-label={`Set simulation speed to ${spd}x`}
                className="min-h-[30px] px-1.5 text-[11px] font-mono-num"
              >
                {spd === 5 && (
                  <UiIcon
                    id="fast_forward"
                    size={13}
                    fallback={<FastForward className="w-3 h-3" />}
                  />
                )}
                <span>{spd}x</span>
              </UiButton>
            );
          })}

          {onZoomOut && (
            <button
              type="button"
              onClick={onZoomOut}
              aria-label="Zoom out"
              title="Zoom out"
              className="hidden sm:inline-flex min-w-[32px] min-h-[32px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer"
            >
              <UiIconSocket size={30}>
                <UiIcon
                  id="zoom_out"
                  size={16}
                  fallback={<ZoomOut className="w-3.5 h-3.5 text-slate-200" />}
                />
              </UiIconSocket>
            </button>
          )}

          {onZoomIn && (
            <button
              type="button"
              onClick={onZoomIn}
              aria-label="Zoom in"
              title="Zoom in"
              className="hidden sm:inline-flex min-w-[32px] min-h-[32px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer"
            >
              <UiIconSocket size={30}>
                <UiIcon
                  id="zoom_in"
                  size={16}
                  fallback={<ZoomIn className="w-3.5 h-3.5 text-slate-200" />}
                />
              </UiIconSocket>
            </button>
          )}

          <button
            type="button"
            onClick={onResetCamera}
            aria-label="Reset camera view"
            title="Reset camera"
            className="hidden md:inline-flex min-w-[32px] min-h-[32px] items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer"
          >
            <UiIconSocket size={30}>
              <RotateCcw className="w-3.5 h-3.5 text-cyan-200" />
            </UiIconSocket>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute' : 'Mute'}
            className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 cursor-pointer"
          >
            <UiIconSocket size={30} active={!muted}>
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-cyan-200" />
              )}
            </UiIconSocket>
          </button>
        </div>
      </UiNineSlicePanel>
    </header>
  );
};
