import React, { useState } from 'react';
import { ERA_INFO, EraId, SimulationSettings, SimulationSnapshot } from '../types/game';
import { RESOURCES } from '../data/resources';
import { SPECIES } from '../data/species';
import { WORLD_EVENTS } from '../data/events';
import { AQUARIUM_TIERS } from '../data/store';
import { X } from 'lucide-react';

interface SandboxBarProps {
  snapshot: SimulationSnapshot;
  settings: SimulationSettings;
  onSpawnResource: (resourceId: string, amount: number) => void;
  onSpawnCarpFree: (speciesId: number) => void;
  onUnlockEra: (era: EraId) => void;
  onTriggerEvent: (eventId: string) => void;
  onAddCarpCoins: (amount: number) => void;
  onJumpTier: (tier: number) => void;
  onToggleImmortal: () => void;
  onOpenSpritePreview: () => void;
  onClose: () => void;
}

export const SandboxBar: React.FC<SandboxBarProps> = ({
  snapshot,
  settings,
  onSpawnResource,
  onSpawnCarpFree,
  onUnlockEra,
  onTriggerEvent,
  onAddCarpCoins,
  onJumpTier,
  onToggleImmortal,
  onOpenSpritePreview,
  onClose,
}) => {
  const [selectedResource, setSelectedResource] = useState<string>('algae');
  const [selectedSpecies, setSelectedSpecies] = useState<number>(1);
  const [selectedEvent, setSelectedEvent] = useState<string>(WORLD_EVENTS[0].id);

  return (
    <div className="fixed right-3 bottom-20 z-25 w-80 max-w-[92vw] rounded-2xl bg-[#0a1b26]/95 backdrop-blur-md border border-amber-300/35 shadow-2xl p-4 text-xs space-y-3 max-h-[75vh] overflow-y-auto">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-teal-200/12">
        <div className="font-semibold text-amber-200">
          {snapshot.mode === 'sandbox' ? 'Sandbox Tools' : 'Developer Diagnostics'}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close tools"
          className="p-1 rounded-md text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Spawn Resource */}
      <div className="space-y-1.5">
        <label className="text-slate-400 block">Spawn Environmental Problem (+30)</label>
        <div className="flex gap-1.5">
          <select
            value={selectedResource}
            onChange={(e) => setSelectedResource(e.target.value)}
            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#06141d] border border-teal-200/20 text-slate-100"
          >
            {RESOURCES.map((r) => (
              <option key={r.id} value={r.id}>
                [E{r.era}] {r.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onSpawnResource(selectedResource, 30)}
            className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold cursor-pointer shrink-0"
          >
            Add
          </button>
        </div>
      </div>

      {/* Spawn Any Carp */}
      <div className="space-y-1.5">
        <label className="text-slate-400 block">Spawn Any Carp Specimen</label>
        <div className="flex gap-1.5">
          <select
            value={selectedSpecies}
            onChange={(e) => setSelectedSpecies(Number(e.target.value))}
            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#06141d] border border-teal-200/20 text-slate-100"
          >
            {SPECIES.map((s) => (
              <option key={s.id} value={s.id}>
                #{String(s.id).padStart(2, '0')} {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onSpawnCarpFree(selectedSpecies)}
            className="px-3 py-1.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold cursor-pointer shrink-0"
          >
            Spawn
          </button>
        </div>
      </div>

      {/* Trigger World Event */}
      <div className="space-y-1.5">
        <label className="text-slate-400 block">Trigger World Event</label>
        <div className="flex gap-1.5">
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#06141d] border border-teal-200/20 text-slate-100"
          >
            {WORLD_EVENTS.map((ev) => (
              <option key={ev.id} value={ev.id}>
                [E{ev.era}] {ev.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onTriggerEvent(selectedEvent)}
            className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold cursor-pointer shrink-0"
          >
            Run
          </button>
        </div>
      </div>

      {/* Store & Expansion Debug */}
      <div className="space-y-1.5 pt-2 border-t border-teal-200/12">
        <div className="flex items-center justify-between gap-2">
          <span className="text-slate-400">Aquarium Tier</span>
          <select
            value={snapshot.aquariumTier}
            onChange={(e) => onJumpTier(Number(e.target.value))}
            className="px-2 py-1 rounded-lg bg-[#06141d] border border-teal-200/20 text-slate-100 max-w-[165px]"
          >
            {AQUARIUM_TIERS.map((t) => (
              <option key={t.tier} value={t.tier}>
                T{t.tier}: {t.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => onAddCarpCoins(1000000)}
          className="w-full py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/35 text-emerald-200 font-mono-num font-semibold cursor-pointer"
        >
          +1,000,000 CarpCoins (CC)
        </button>
      </div>

      {/* Era Unlocks & Immortality */}
      <div className="space-y-2 pt-2 border-t border-teal-200/12">
        <div className="flex items-center justify-between">
          <span className="text-slate-400">Unlock Era</span>
          <div className="flex gap-1">
            {([1, 2, 3, 4, 5, 6] as EraId[]).map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => onUnlockEra(e)}
                title={`Unlock Era ${ERA_INFO[e].roman}: ${ERA_INFO[e].name}`}
                className="w-7 h-7 rounded-md bg-[#112d3d] hover:bg-teal-500 hover:text-slate-950 text-slate-200 font-mono-num font-semibold cursor-pointer"
              >
                {ERA_INFO[e].roman}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between text-slate-300 cursor-pointer">
          <span>Disable Carp Death</span>
          <input
            type="checkbox"
            checked={settings.sandboxImmortal}
            onChange={onToggleImmortal}
            className="accent-teal-400 w-4 h-4 cursor-pointer"
          />
        </label>

        <button
          type="button"
          onClick={onOpenSpritePreview}
          className="w-full py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/35 text-cyan-200 font-semibold cursor-pointer"
        >
          Sprite Atlas Dev Preview (50)
        </button>
      </div>

      {/* Live Diagnostics */}
      <div className="pt-2 border-t border-teal-200/12 grid grid-cols-2 gap-1.5 text-[11px] font-mono-num text-slate-400">
        <div>FPS: {snapshot.diagnostics.fps}</div>
        <div>Tick: {snapshot.diagnostics.tickMs}ms</div>
        <div>Nodes: {snapshot.diagnostics.nodeCount}</div>
        <div>Particles: {snapshot.diagnostics.particleCount}</div>
        <div className="col-span-2">
          Invariants:{' '}
          <span className={snapshot.diagnostics.hasInvalidValues ? 'text-rose-400' : 'text-emerald-300'}>
            {snapshot.diagnostics.hasInvalidValues ? 'INVALID DETECTED' : 'Valid (No NaN/Neg/Inf)'}
          </span>
        </div>
      </div>
    </div>
  );
};
