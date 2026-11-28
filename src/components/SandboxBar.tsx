import React, { useState } from 'react';
import { ERA_INFO, EraId, SimulationSettings, SimulationSnapshot } from '../types/game';
import { RESOURCES } from '../data/resources';
import { SPECIES } from '../data/species';
import { WORLD_EVENTS } from '../data/events';
import { AQUARIUM_TIERS } from '../data/store';
import { Wrench, X } from 'lucide-react';
import { UiButton, UiNineSlicePanel, UiTab } from './UiKit';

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

type SandboxTab = 'spawn' | 'world' | 'tools';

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
  const [tab, setTab] = useState<SandboxTab>('spawn');
  const [selectedResource, setSelectedResource] = useState<string>('algae');
  const [selectedSpecies, setSelectedSpecies] = useState<number>(1);
  const [selectedEvent, setSelectedEvent] = useState<string>(WORLD_EVENTS[0].id);

  return (
    <aside
      aria-label="Sandbox tools"
      className="fixed right-3 bottom-16 z-25 w-80 max-w-[92vw]"
    >
      <UiNineSlicePanel
        chrome="dialog"
        borderScale={0.76}
        fallbackClassName="rounded-2xl bg-[#0a1b26]/95 backdrop-blur-md border border-amber-300/35 shadow-2xl"
        className="text-xs overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-cyan-200/15 bg-slate-950/35">
          <div className="flex items-center gap-1.5 font-semibold text-amber-200">
            <Wrench className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>{snapshot.mode === 'sandbox' ? 'Sandbox Tools' : 'Developer Tools'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sandbox tools"
            className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-slate-800/70 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Compact 3-Tab Switcher */}
        <div className="flex items-center gap-1 px-2.5 pt-2 pb-1.5 border-b border-cyan-200/12">
          <UiTab
            type="button"
            selected={tab === 'spawn'}
            onClick={() => setTab('spawn')}
            className="flex-1 text-[11px]"
          >
            Spawn
          </UiTab>
          <UiTab
            type="button"
            selected={tab === 'world'}
            onClick={() => setTab('world')}
            className="flex-1 text-[11px]"
          >
            World
          </UiTab>
          <UiTab
            type="button"
            selected={tab === 'tools'}
            onClick={() => setTab('tools')}
            className="flex-1 text-[11px]"
          >
            Tools
          </UiTab>
        </div>

        {/* Active Tab Body */}
        <div className="p-3 space-y-3 max-h-[52vh] overflow-y-auto">
          {tab === 'spawn' && (
            <>
              <div className="space-y-1.5">
                <label className="text-slate-300 block font-medium">Spawn Carp Specimen</label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedSpecies}
                    onChange={(e) => setSelectedSpecies(Number(e.target.value))}
                    className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#06141d] border border-teal-200/25 text-slate-100"
                  >
                    {SPECIES.map((s) => (
                      <option key={s.id} value={s.id}>
                        #{String(s.id).padStart(2, '0')} {s.name}
                      </option>
                    ))}
                  </select>
                  <UiButton
                    type="button"
                    variant="compact"
                    onClick={() => onSpawnCarpFree(selectedSpecies)}
                    className="text-xs"
                  >
                    Spawn
                  </UiButton>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 block font-medium">
                  Spawn Resource (+30)
                </label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedResource}
                    onChange={(e) => setSelectedResource(e.target.value)}
                    className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#06141d] border border-teal-200/25 text-slate-100"
                  >
                    {RESOURCES.map((r) => (
                      <option key={r.id} value={r.id}>
                        [E{r.era}] {r.name}
                      </option>
                    ))}
                  </select>
                  <UiButton
                    type="button"
                    variant="compact"
                    onClick={() => onSpawnResource(selectedResource, 30)}
                    className="text-xs"
                  >
                    Add
                  </UiButton>
                </div>
              </div>
            </>
          )}

          {tab === 'world' && (
            <>
              <div className="space-y-1.5">
                <label className="text-slate-300 block font-medium">Aquarium Tier</label>
                <select
                  value={snapshot.aquariumTier}
                  onChange={(e) => onJumpTier(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-[#06141d] border border-teal-200/25 text-slate-100"
                >
                  {AQUARIUM_TIERS.map((t) => (
                    <option key={t.tier} value={t.tier}>
                      T{t.tier}: {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="text-slate-300 block font-medium">Unlock Era</span>
                <div className="grid grid-cols-6 gap-1">
                  {([1, 2, 3, 4, 5, 6] as EraId[]).map((e) => (
                    <UiButton
                      key={e}
                      type="button"
                      variant="compact"
                      active={snapshot.era >= e}
                      onClick={() => onUnlockEra(e)}
                      title={`Unlock Era ${ERA_INFO[e].roman}: ${ERA_INFO[e].name}`}
                      className="min-w-0 px-0.5 text-[11px] font-mono-num"
                    >
                      {ERA_INFO[e].roman}
                    </UiButton>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-slate-300 block font-medium">Trigger World Event</label>
                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedEvent}
                    onChange={(e) => setSelectedEvent(e.target.value)}
                    className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#06141d] border border-teal-200/25 text-slate-100"
                  >
                    {WORLD_EVENTS.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        [E{ev.era}] {ev.title}
                      </option>
                    ))}
                  </select>
                  <UiButton
                    type="button"
                    variant="compact"
                    onClick={() => onTriggerEvent(selectedEvent)}
                    className="text-xs text-amber-200"
                  >
                    Run
                  </UiButton>
                </div>
              </div>

              <UiButton
                type="button"
                variant="accent"
                onClick={() => onAddCarpCoins(1000000)}
                className="w-full text-xs font-mono-num"
              >
                +1,000,000 CarpCoins (CC)
              </UiButton>
            </>
          )}

          {tab === 'tools' && (
            <>
              <label className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#06141d]/70 border border-cyan-200/15 text-slate-200 cursor-pointer">
                <span>Disable Carp Death</span>
                <input
                  type="checkbox"
                  checked={settings.sandboxImmortal}
                  onChange={onToggleImmortal}
                  className="accent-teal-400 w-4 h-4 cursor-pointer"
                />
              </label>

              <UiButton
                type="button"
                variant="default"
                onClick={onOpenSpritePreview}
                className="w-full text-xs"
              >
                Open Sprite Atlas Preview
              </UiButton>
            </>
          )}
        </div>
      </UiNineSlicePanel>
    </aside>
  );
};
