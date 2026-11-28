import React, { useRef, useState } from 'react';
import {
  GameMode,
  GraphicsQuality,
  SimulationSettings,
  SimulationSnapshot,
} from '../types/game';
import { SAVE_SLOTS, SaveSlotId, SaveSlotSummary } from '../save/SaveManager';
import { Download, Upload, Save, FolderOpen, Trash2, X, AlertTriangle, Settings } from 'lucide-react';
import { UiIcon, UiNineSlicePanel } from './UiKit';

interface SettingsPanelProps {
  snapshot: SimulationSnapshot;
  settings: SimulationSettings;
  saveSlots: SaveSlotSummary[];
  onUpdateSettings: (partial: Partial<SimulationSettings>) => void;
  onSaveSlot: (slotId: SaveSlotId) => void;
  onLoadSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onExportSave: () => void;
  onImportSave: (jsonStr: string) => { ok: boolean; error?: string };
  onStartNewMode: (mode: GameMode) => void;
  onOpenSpritePreview?: () => void;
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  snapshot,
  settings,
  saveSlots,
  onUpdateSettings,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onExportSave,
  onImportSave,
  onStartNewMode,
  onOpenSpritePreview,
  onClose,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [confirmResetMode, setConfirmResetMode] = useState<GameMode | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportSave(text);
      setImportFeedback(
        res.ok ? 'Save imported successfully.' : res.error ?? 'Failed to import save.'
      );
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <UiNineSlicePanel
      chrome="dialog"
      borderScale={0.9}
      fallbackClassName="rounded-2xl bg-[#071822]/96 backdrop-blur-lg border border-teal-200/20 shadow-2xl"
      className="fixed inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 bottom-20 top-16 z-30 sm:w-[820px] max-w-[96vw] flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-cyan-200/15">
        <div className="flex items-center gap-2.5 min-w-0">
          <UiIcon
            id="settings"
            size={26}
            fallback={<Settings className="w-5 h-5 text-teal-300" />}
          />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-50">Settings &amp; Save Slots</h2>
            <p className="text-xs text-slate-300">
              Audio mixer, graphics performance, local saves, and JSON backup.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#112d3d]/80 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
        {/* Audio Controls */}
        <section className="space-y-3">
          <h3 className="font-semibold text-teal-200/90">Audio</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-[#0b212e]/85 border border-teal-200/12">
            <SliderControl
              label="Music"
              value={settings.musicVolume}
              onChange={(v) => onUpdateSettings({ musicVolume: v })}
            />
            <SliderControl
              label="Water Ambience"
              value={settings.ambienceVolume}
              onChange={(v) => onUpdateSettings({ ambienceVolume: v })}
            />
            <SliderControl
              label="Sound Effects"
              value={settings.sfxVolume}
              onChange={(v) => onUpdateSettings({ sfxVolume: v })}
            />
          </div>
        </section>

        {/* Graphics & Performance */}
        <section className="space-y-3">
          <h3 className="font-semibold text-teal-200/90">Graphics &amp; Performance</h3>
          <div className="p-4 rounded-xl bg-[#0b212e]/85 border border-teal-200/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-200 mb-1.5">Visual Detail</div>
              <div className="inline-flex gap-1 p-1 rounded-lg bg-[#06141d]">
                {(['high', 'balanced', 'performance'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onUpdateSettings({ graphicsQuality: q })}
                    className={`px-3 py-1.5 rounded-md capitalize cursor-pointer ${
                      settings.graphicsQuality === q
                        ? 'bg-teal-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full sm:w-56">
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Particle Limit</span>
                <span className="font-mono-num">{settings.particleLimit}</span>
              </div>
              <input
                type="range"
                min={80}
                max={450}
                step={20}
                value={settings.particleLimit}
                onChange={(e) => onUpdateSettings({ particleLimit: Number(e.target.value) })}
                className="w-full accent-teal-400 cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* Local Save Slots */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-semibold text-teal-200/90">Aquarium Save Slots</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onExportSave}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#102b3a] hover:bg-[#173c51] text-slate-100 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#102b3a] hover:bg-[#173c51] text-slate-100 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {importFeedback && (
            <div className="p-2.5 rounded-lg bg-teal-950/60 border border-teal-400/35 text-teal-200">
              {importFeedback}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {SAVE_SLOTS.map((slotId) => {
              const info = saveSlots.find((s) => s.slotId === slotId);
              const label = slotId === 'autosave' ? 'Auto-Save' : `Slot ${slotId.replace('slot', '')}`;
              return (
                <div
                  key={slotId}
                  className="p-3.5 rounded-xl bg-[#0b212e]/85 border border-teal-200/12 flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="font-semibold text-slate-100">{label}</div>
                    {info?.exists ? (
                      info.corrupted ? (
                        <div className="text-rose-300 mt-0.5">Corrupted save data — delete to recover slot.</div>
                      ) : (
                        <div className="text-slate-400 mt-0.5">
                          Day {info.day} · Era {info.era} · {info.discoveredCount}/50 species ·{' '}
                          <span className="capitalize">{info.mode}</span>
                        </div>
                      )
                    ) : (
                      <div className="text-slate-500 mt-0.5">Empty slot</div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSaveSlot(slotId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-500/90 hover:bg-teal-400 text-slate-950 font-semibold cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                    {info?.exists && !info.corrupted && (
                      <button
                        type="button"
                        onClick={() => onLoadSlot(slotId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#123042] hover:bg-[#194057] text-slate-100 cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>Load</span>
                      </button>
                    )}
                    {info?.exists && (
                      <button
                        type="button"
                        onClick={() => onDeleteSlot(slotId)}
                        aria-label={`Delete ${label}`}
                        className="ml-auto p-1.5 rounded-lg text-rose-300 hover:bg-rose-950/60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* New Game / Mode Switching with Confirmation */}
        <section className="space-y-3 pt-2 border-t border-teal-200/12">
          <h3 className="font-semibold text-teal-200/90">Start New Aquarium</h3>
          <div className="flex flex-wrap gap-2">
            {(['classic', 'endless', 'sandbox', 'apocalypse'] as GameMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setConfirmResetMode(m)}
                className="px-3.5 py-2 rounded-lg bg-[#102b3a] hover:bg-[#183e54] border border-teal-200/15 text-slate-100 capitalize cursor-pointer"
              >
                New {m}
              </button>
            ))}
          </div>

          {confirmResetMode && (
            <div className="p-3.5 rounded-xl bg-rose-950/45 border border-rose-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2 text-rose-100">
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <span>
                  Reset active Day {snapshot.day} aquarium and start a fresh{' '}
                  <strong className="capitalize">{confirmResetMode}</strong> game? Save to a slot first if you want to keep it.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmResetMode(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onStartNewMode(confirmResetMode);
                    setConfirmResetMode(null);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-semibold cursor-pointer"
                >
                  Confirm Reset
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Discreet Developer / Debug Panel Toggle */}
        <section className="pt-2 border-t border-teal-200/12 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-medium text-slate-300">Developer &amp; Diagnostics Panel</div>
            <div className="text-[11px] text-slate-500">
              Shortcuts: Ctrl+Shift+D (Diagnostics) · Ctrl+Shift+P (50-Species Sprite Preview)
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onOpenSpritePreview && (
              <button
                type="button"
                onClick={onOpenSpritePreview}
                className="px-3 py-1.5 rounded-lg bg-[#102b3a] hover:bg-[#173c51] border border-cyan-400/30 text-cyan-200 font-medium cursor-pointer"
              >
                Sprite Preview
              </button>
            )}
            <button
              type="button"
              onClick={() => onUpdateSettings({ showDebugPanel: !settings.showDebugPanel })}
              className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                settings.showDebugPanel
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'bg-[#102b3a] text-slate-300 hover:text-white'
              }`}
            >
              {settings.showDebugPanel ? 'Enabled' : 'Disabled'}
            </button>
          </div>
        </section>
      </div>
    </UiNineSlicePanel>
  );
};

const SliderControl: React.FC<{
  label: string;
  value: number;
  onChange: (val: number) => void;
}> = ({ label, value, onChange }) => (
  <div>
    <div className="flex justify-between text-slate-300 mb-1">
      <span>{label}</span>
      <span className="font-mono-num">{Math.round(value * 100)}%</span>
    </div>
    <input
      type="range"
      min={0}
      max={1}
      step={0.05}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-teal-400 cursor-pointer"
    />
  </div>
);
