import React from 'react';
import { CarpAgent } from '../types/game';
import { SPECIES_MAP } from '../data/species';
import { RESOURCE_MAP } from '../data/resources';
import { getSpeciesBiomass } from '../data/store';
import { CarpPortrait } from './CarpPortrait';
import { X, Crosshair, Move, Trash2, Shield, Coins } from 'lucide-react';
import { UiButton, UiIcon, UiMeter, UiNineSlicePanel } from './UiKit';

interface CarpInspectorProps {
  carp: CarpAgent;
  sellPriceCC: number;
  following: boolean;
  relocating: boolean;
  onClose: () => void;
  onToggleFollow: () => void;
  onToggleRelocate: () => void;
  onToggleProtect: () => void;
  onSell: () => void;
  onRemove: () => void;
}

const STATE_LABELS: Record<CarpAgent['state'], string> = {
  idle: 'Drifting calmly',
  exploring: 'Exploring tank',
  searching: 'Searching for food',
  pursuing: 'Pursuing meal',
  feeding: 'Feeding vigorously',
  digesting: 'Digesting',
  excreting: 'Producing byproduct',
  resting: 'Resting',
  reproducing: 'Reproducing',
  fleeing: 'Evasive swimming',
  dying: 'Ascending to the surface',
};

export const CarpInspector: React.FC<CarpInspectorProps> = ({
  carp,
  sellPriceCC,
  following,
  relocating,
  onClose,
  onToggleFollow,
  onToggleRelocate,
  onToggleProtect,
  onSell,
  onRemove,
}) => {
  const spec = SPECIES_MAP[carp.speciesId];
  if (!spec) return null;

  const consumesDef = RESOURCE_MAP[spec.consumes];
  const producesDef = RESOURCE_MAP[spec.produces];
  const quip = spec.statusQuips[carp.quipIndex % spec.statusQuips.length];
  const biomass = getSpeciesBiomass(carp.speciesId);

  const healthText =
    carp.health >= 75 ? 'Excellent' : carp.health >= 45 ? 'Fair' : 'Concerning';

  return (
    <aside className="fixed right-3 top-[62px] z-20 w-72 sm:w-80">
      <UiNineSlicePanel
        chrome="dialog"
        borderScale={0.74}
        fallbackClassName="rounded-2xl bg-[#071822]/92 backdrop-blur-md border border-teal-200/20 shadow-2xl"
        className="overflow-hidden"
      >
        <div className="flex items-start justify-between gap-2 px-3 py-2.5 border-b border-cyan-200/15">
          <div className="min-w-0">
            <h3 className="font-semibold text-sm text-slate-50 truncate">
              {spec.name}{' '}
              <span className="font-mono-num text-teal-300">
                #{String(carp.id).padStart(3, '0')}
              </span>
            </h3>
            <p className="text-xs italic text-slate-300/80 truncate">{spec.scientificName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#112d3d]/80 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 space-y-3 text-xs">
          <div className="flex items-center gap-3">
            <CarpPortrait speciesId={spec.id} width={104} height={68} animate />
            <div className="space-y-1 min-w-0">
              <div className="text-slate-100 font-medium">{STATE_LABELS[carp.state]}</div>
              <div className="text-slate-300">
                Age <span className="font-mono-num text-slate-100">{carp.age.toFixed(1)}d</span>
                {' · '}
                {healthText}
              </div>
              <p className="text-[11px] text-teal-200/90 leading-snug">{quip}</p>
            </div>
          </div>

          {/* Vital Meters using meter_track */}
          <div className="space-y-2">
            <MeterRow label="Health" value={carp.health} color="#34d399" />
            <MeterRow label="Satiation" value={100 - carp.hunger} color="#38bdf8" />
            <MeterRow label="Energy" value={carp.energy} color="#fbbf24" />
            <MeterRow label="Breeding" value={carp.reproductionReadiness} color="#f472b6" />
          </div>

          {/* Ecology & Lifetime Stats */}
          <div className="pt-2 border-t border-cyan-200/15 space-y-1.5 text-slate-200">
            <div className="flex justify-between gap-2">
              <span className="text-slate-300/80">Consumes</span>
              <span className="text-right font-medium text-slate-100">
                {consumesDef?.name ?? spec.dietSummary}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-300/80">Produces</span>
              <span className="text-right font-medium text-amber-200">
                {producesDef?.name ?? spec.byproductSummary}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-300/80">Biomass Weight</span>
              <span className="font-mono-num text-cyan-200">{biomass} units</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-300/80">Lifetime Consumed</span>
              <span className="font-mono-num text-slate-100">
                {carp.lifetimeConsumed.toFixed(1)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-300/80">Offspring</span>
              <span className="font-mono-num text-slate-100">{carp.offspringCount}</span>
            </div>
          </div>

          {relocating && (
            <UiNineSlicePanel
              chrome="tooltip"
              borderScale={0.55}
              fallbackClassName="p-2 rounded-lg bg-teal-950/70 border border-teal-400/40"
              className="px-2 py-1.5 text-teal-100 text-[11px]"
            >
              Click anywhere inside the aquarium water to relocate this carp.
            </UiNineSlicePanel>
          )}

          {/* Controls */}
          <div className="space-y-1.5 pt-2 border-t border-cyan-200/15">
            <div className="flex items-center gap-1.5">
              <UiButton
                type="button"
                variant="compact"
                active={following}
                onClick={onToggleFollow}
                className="flex-1 text-xs"
              >
                <Crosshair className="w-3.5 h-3.5" />
                <span>{following ? 'Following' : 'Follow'}</span>
              </UiButton>

              <UiButton
                type="button"
                variant="compact"
                active={relocating}
                onClick={onToggleRelocate}
                className="flex-1 text-xs"
              >
                <Move className="w-3.5 h-3.5" />
                <span>Move</span>
              </UiButton>

              <UiButton
                type="button"
                variant="compact"
                onClick={onRemove}
                title="Release carp from tank"
                aria-label="Remove carp"
                className="min-w-[40px] text-rose-200 hover:text-rose-100"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </UiButton>
            </div>

            <div className="flex items-center gap-1.5">
              <UiButton
                type="button"
                variant="compact"
                active={Boolean(carp.protected)}
                onClick={onToggleProtect}
                className="flex-1 text-xs"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{carp.protected ? 'Protected' : 'Protect'}</span>
              </UiButton>

              <UiButton
                type="button"
                variant="accent"
                disabled={Boolean(carp.protected)}
                onClick={onSell}
                title={
                  carp.protected
                    ? 'Unprotect carp to sell it'
                    : 'Sell this carp on the Carp Marketplace'
                }
                className="flex-1 text-xs font-mono-num"
              >
                <UiIcon
                  id="carp_coin"
                  size={14}
                  fallback={<Coins className="w-3.5 h-3.5" />}
                />
                <span>Sell {sellPriceCC} CC</span>
              </UiButton>
            </div>
          </div>
        </div>
      </UiNineSlicePanel>
    </aside>
  );
};

const MeterRow: React.FC<{ label: string; value: number; color: string }> = ({
  label,
  value,
  color,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="flex justify-between text-[11px] mb-0.5">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono-num text-slate-100">{clamped}%</span>
      </div>
      <UiMeter value={clamped} color={color} height={11} ariaLabel={label} />
    </div>
  );
};
