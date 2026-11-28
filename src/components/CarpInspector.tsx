import React from 'react';
import { CarpAgent } from '../types/game';
import { SPECIES_MAP } from '../data/species';
import { RESOURCE_MAP } from '../data/resources';
import { getSpeciesBiomass } from '../data/store';
import { CarpPortrait } from './CarpPortrait';
import { X, Crosshair, Move, Trash2, Shield, Coins } from 'lucide-react';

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
    <aside className="fixed right-3 top-16 z-20 w-72 sm:w-80 rounded-2xl bg-[#071822]/92 backdrop-blur-md border border-teal-200/20 shadow-2xl overflow-hidden">
      <div className="flex items-start justify-between gap-2 px-4 py-3 border-b border-teal-200/12">
        <div className="min-w-0">
          <h3 className="font-semibold text-sm text-slate-50 truncate">
            {spec.name} <span className="font-mono-num text-teal-300">#{String(carp.id).padStart(3, '0')}</span>
          </h3>
          <p className="text-xs italic text-slate-400 truncate">{spec.scientificName}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#112d3d] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-3.5 text-xs">
        <div className="flex items-center gap-3">
          <CarpPortrait speciesId={spec.id} width={104} height={68} animate />
          <div className="space-y-1 min-w-0">
            <div className="text-slate-300 font-medium">{STATE_LABELS[carp.state]}</div>
            <div className="text-slate-400">
              Age <span className="font-mono-num text-slate-200">{carp.age.toFixed(1)}d</span>
              {' · '}
              {healthText}
            </div>
            <p className="text-[11px] text-teal-200/85 leading-snug">{quip}</p>
          </div>
        </div>

        {/* Vital Meters */}
        <div className="space-y-2">
          <MeterRow label="Health" value={carp.health} color="#34d399" />
          <MeterRow label="Satiation" value={100 - carp.hunger} color="#38bdf8" />
          <MeterRow label="Energy" value={carp.energy} color="#fbbf24" />
          <MeterRow label="Breeding" value={carp.reproductionReadiness} color="#f472b6" />
        </div>

        {/* Ecology & Lifetime Stats */}
        <div className="pt-2.5 border-t border-teal-200/12 space-y-1.5 text-slate-300">
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Consumes</span>
            <span className="text-right font-medium text-slate-100">
              {consumesDef?.name ?? spec.dietSummary}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Produces</span>
            <span className="text-right font-medium text-amber-200">
              {producesDef?.name ?? spec.byproductSummary}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Biomass Weight</span>
            <span className="font-mono-num text-cyan-200">{biomass} units</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Lifetime Consumed</span>
            <span className="font-mono-num text-slate-100">{carp.lifetimeConsumed.toFixed(1)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Offspring</span>
            <span className="font-mono-num text-slate-100">{carp.offspringCount}</span>
          </div>
        </div>

        {relocating && (
          <div className="p-2 rounded-lg bg-teal-950/70 border border-teal-400/40 text-teal-200 text-[11px]">
            Click anywhere inside the aquarium water to relocate this carp.
          </div>
        )}

        {/* Controls */}
        <div className="space-y-2 pt-2 border-t border-teal-200/12">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleFollow}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                following
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-[#102b3a] hover:bg-[#173b4f] text-slate-200'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{following ? 'Following' : 'Follow'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleRelocate}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                relocating
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-[#102b3a] hover:bg-[#173b4f] text-slate-200'
              }`}
            >
              <Move className="w-3.5 h-3.5" />
              <span>Move</span>
            </button>

            <button
              type="button"
              onClick={onRemove}
              title="Release carp from tank"
              aria-label="Remove carp"
              className="inline-flex items-center justify-center p-2 rounded-lg bg-[#1c2330] hover:bg-rose-900/70 text-rose-300 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleProtect}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                carp.protected
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                  : 'bg-[#102b3a] hover:bg-[#173b4f] text-slate-300'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{carp.protected ? 'Protected' : 'Protect'}</span>
            </button>

            <button
              type="button"
              disabled={Boolean(carp.protected)}
              onClick={onSell}
              title={carp.protected ? 'Unprotect carp to sell it' : 'Sell this carp on the Carp Marketplace'}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg font-semibold font-mono-num transition-colors ${
                carp.protected
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
              }`}
            >
              <Coins className="w-3.5 h-3.5" />
              <span>Sell {sellPriceCC} CC</span>
            </button>
          </div>
        </div>
      </div>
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
        <span className="text-slate-400">{label}</span>
        <span className="font-mono-num text-slate-200">{clamped}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-200"
          style={{ width: `${clamped}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
};
