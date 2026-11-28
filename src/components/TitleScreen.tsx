import React, { useState } from 'react';
import { GameMode } from '../types/game';
import { SaveSlotSummary } from '../save/SaveManager';
import { Play, RotateCcw } from 'lucide-react';

const GAME_LOGO_SRC = '/assets/aistudio/Carpocalypse__Aquarium_Apocalypse_a86ea692.png';
const SUPPORT_BUTTON_IMG_SRC = '/assets/ui/belanja-drmujahid.png';
const SUPPORT_STRIPE_URL = 'https://buy.stripe.com/7sY7sKdLx8SB3BDa6T2B201';

interface TitleScreenProps {
  autosave: SaveSlotSummary | null;
  onStartNew: (mode: GameMode) => void;
  onContinue: () => void;
}

const MODES: Array<{ id: GameMode; title: string; summary: string }> = [
  {
    id: 'classic',
    title: 'Classic Evolution',
    summary: 'Begin with an ordinary grassy aquarium and research all 50 species across six escalating eras.',
  },
  {
    id: 'endless',
    title: 'Endless Aquarium',
    summary: 'Start with all four freshwater carps unlocked and sustain a balanced living ecosystem.',
  },
  {
    id: 'sandbox',
    title: 'Sandbox Mode',
    summary: 'Unlimited Evolution Points, all 50 species unlocked, resource spawners, and optional immortality.',
  },
  {
    id: 'apocalypse',
    title: 'Apocalypse Mode',
    summary: 'Faster emergencies, harsher resource surges, and tighter ecological margins.',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  autosave,
  onStartNew,
  onContinue,
}) => {
  const [selectedMode, setSelectedMode] = useState<GameMode>('classic');
  const [supportImgFailed, setSupportImgFailed] = useState<boolean>(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#05121a]/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[94vh] overflow-y-auto rounded-2xl bg-[#091c27]/95 border border-teal-200/20 shadow-2xl p-5 sm:p-7">
        <div className="flex flex-col items-center text-center pb-5 border-b border-teal-200/15">
          <h1 className="sr-only">CARPOCALYPSE</h1>
          <div className="w-full max-w-md rounded-xl bg-white px-4 py-2.5 shadow-lg ring-1 ring-teal-200/30 flex items-center justify-center">
            <img
              src={GAME_LOGO_SRC}
              alt="CARPOCALYPSE logo"
              className="max-h-36 sm:max-h-44 w-auto object-contain select-none"
              draggable={false}
            />
          </div>
          <p className="mt-3 text-sm sm:text-base font-medium text-teal-200/90">
            Just a simple aquarium game
          </p>
        </div>

        <div className="mt-6">
          <p className="text-xs font-medium text-slate-400 mb-3">
            Select Aquarium Mode
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MODES.map((m) => {
              const active = selectedMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-teal-950/70 border-teal-400/70 text-slate-50'
                      : 'bg-[#0d2432]/70 border-teal-200/10 text-slate-300 hover:border-teal-200/30 hover:bg-[#102c3d]/80'
                  }`}
                >
                  <div className="font-semibold text-sm text-slate-100">{m.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{m.summary}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-teal-200/15">
          {autosave?.exists && !autosave.corrupted ? (
            <button
              type="button"
              onClick={onContinue}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#123042] hover:bg-[#183e54] border border-teal-300/30 text-sm font-medium text-teal-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>
                Continue Day {autosave.day ?? 1} · Era {autosave.era ?? 1}
              </span>
            </button>
          ) : (
            <div className="text-xs text-slate-400">
              Offline simulation · Local saves · Mouse, keyboard & touch ready
            </div>
          )}

          <button
            type="button"
            onClick={() => onStartNew(selectedMode)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap ml-auto"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Open Aquarium</span>
          </button>
        </div>

        {/* Optional Creator Support */}
        <div className="mt-5 pt-4 border-t border-teal-200/10 flex justify-center">
          <a
            href={SUPPORT_STRIPE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block w-[min(240px,100%)] rounded-full transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#091c27]"
          >
            {supportImgFailed ? (
              <span className="inline-flex items-center justify-center w-full py-2.5 px-5 rounded-full bg-[#0d3338] border-2 border-amber-400/70 text-amber-100 font-bold text-sm tracking-wide shadow-md">
                belanja drmujahid
              </span>
            ) : (
              <img
                src={SUPPORT_BUTTON_IMG_SRC}
                alt="belanja drmujahid"
                width={2172}
                height={724}
                draggable={false}
                onError={() => setSupportImgFailed(true)}
                className="block w-full h-auto select-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
              />
            )}
          </a>
        </div>
      </div>
    </div>
  );
};
