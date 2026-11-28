import React from 'react';
import { HudIconId } from '../data/viewportUiManifest';
import {
  Waves,
  Fish,
  FlaskConical,
  BookOpen,
  Network,
  Bell,
  BarChart3,
  Settings,
  Store,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { UiIcon, UiIconSocket, UiNineSlicePanel } from './UiKit';

export type ActivePanel =
  | 'aquarium'
  | 'introduce'
  | 'store'
  | 'lab'
  | 'carpedia'
  | 'ecosystem'
  | 'events'
  | 'stats'
  | 'settings';

interface BottomToolbarProps {
  activePanel: ActivePanel;
  onSelectPanel: (panel: ActivePanel) => void;
  availableResearchCount: number;
  activeEventsCount: number;
  storeAttention?: boolean;
  canResetUniverse: boolean;
  onOpenPrestige: () => void;
  showSandboxButton: boolean;
  sandboxOpen: boolean;
  onToggleSandbox: () => void;
}

interface NavItem {
  id: ActivePanel;
  label: string;
  shortLabel: string;
  iconId: HudIconId;
  fallback: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'aquarium', label: 'Aquarium', shortLabel: 'Tank', iconId: 'aquarium', fallback: Waves },
  { id: 'introduce', label: 'Introduce', shortLabel: 'Carp', iconId: 'introduce', fallback: Fish },
  { id: 'store', label: 'Store', shortLabel: 'Store', iconId: 'store', fallback: Store },
  { id: 'lab', label: 'Evolution Lab', shortLabel: 'Lab', iconId: 'lab', fallback: FlaskConical },
  { id: 'carpedia', label: 'Carpedia', shortLabel: 'Guide', iconId: 'carpedia', fallback: BookOpen },
  { id: 'ecosystem', label: 'Ecosystem', shortLabel: 'Web', iconId: 'ecosystem', fallback: Network },
  { id: 'events', label: 'Events', shortLabel: 'Events', iconId: 'events', fallback: Bell },
  { id: 'stats', label: 'Statistics', shortLabel: 'Stats', iconId: 'stats', fallback: BarChart3 },
  { id: 'settings', label: 'Settings', shortLabel: 'Opts', iconId: 'settings', fallback: Settings },
];

export const BottomToolbar: React.FC<BottomToolbarProps> = ({
  activePanel,
  onSelectPanel,
  availableResearchCount,
  activeEventsCount,
  storeAttention = false,
  canResetUniverse,
  onOpenPrestige,
  showSandboxButton,
  sandboxOpen,
  onToggleSandbox,
}) => {
  const hasSecondaryActions = canResetUniverse || showSandboxButton;

  return (
    <nav
      aria-label="Primary aquarium navigation"
      className="fixed bottom-0 inset-x-0 z-20 pointer-events-none px-2 pb-1.5 flex justify-center"
    >
      <UiNineSlicePanel
        chrome="bottom_toolbar"
        borderScale={0.72}
        fallbackClassName="rounded-2xl bg-[#071822]/92 backdrop-blur-md border border-teal-200/20 shadow-2xl"
        className="pointer-events-auto max-w-[calc(100vw-16px)] px-1.5 sm:px-2 py-0.5 flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const FallbackIcon = item.fallback;
          const active = activePanel === item.id;
          const badgeCount =
            item.id === 'lab'
              ? availableResearchCount
              : item.id === 'events'
              ? activeEventsCount
              : 0;
          const showDot = item.id === 'store' && storeAttention;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPanel(active && item.id !== 'aquarium' ? 'aquarium' : item.id)}
              aria-pressed={active}
              aria-label={item.label}
              title={item.label}
              className={`relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[46px] sm:min-w-[54px] min-h-[42px] sm:min-h-[38px] px-1.5 sm:px-2 py-1 rounded-xl text-[10px] sm:text-xs font-semibold transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                active
                  ? 'bg-cyan-500/25 text-amber-100 ring-1 ring-cyan-300/60 shadow-[0_0_12px_rgba(34,211,238,0.28)]'
                  : 'text-slate-200 hover:text-white hover:bg-cyan-500/12'
              }`}
            >
              <UiIconSocket size={28} active={active}>
                <UiIcon
                  id={item.iconId}
                  size={18}
                  fallback={<FallbackIcon className="w-4 h-4 shrink-0" />}
                />
              </UiIconSocket>
              <span className="hidden xl:inline whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                {item.label}
              </span>
              <span className="xl:hidden whitespace-nowrap leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                {item.shortLabel}
              </span>
              {badgeCount > 0 && (
                <span
                  aria-label={`${badgeCount} notifications`}
                  className={`absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold font-mono-num flex items-center justify-center shadow ${
                    item.id === 'lab'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {badgeCount}
                </span>
              )}
              {showDot && (
                <span
                  aria-label="Store attention needed"
                  className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-slate-950"
                />
              )}
            </button>
          );
        })}

        {hasSecondaryActions && (
          <span
            aria-hidden="true"
            className="h-6 w-px bg-cyan-200/20 mx-0.5 sm:mx-1 shrink-0"
          />
        )}

        {canResetUniverse && (
          <button
            type="button"
            onClick={onOpenPrestige}
            title="Reset Universe (Prestige)"
            aria-label="Reset Universe"
            className="relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[46px] sm:min-w-[54px] min-h-[42px] sm:min-h-[38px] px-1.5 sm:px-2 py-1 rounded-xl text-[10px] sm:text-xs font-semibold text-amber-200 hover:text-amber-100 hover:bg-amber-500/15 transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <UiIconSocket size={28}>
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            </UiIconSocket>
            <span className="hidden 2xl:inline whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Reset Universe
            </span>
            <span className="2xl:hidden whitespace-nowrap leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Prestige
            </span>
          </button>
        )}

        {showSandboxButton && (
          <button
            type="button"
            onClick={onToggleSandbox}
            aria-pressed={sandboxOpen}
            aria-label="Toggle sandbox tools"
            title="Sandbox Tools"
            className={`relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 min-w-[46px] sm:min-w-[54px] min-h-[42px] sm:min-h-[38px] px-1.5 sm:px-2 py-1 rounded-xl text-[10px] sm:text-xs font-semibold transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
              sandboxOpen
                ? 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-300/60 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                : 'text-amber-200/90 hover:text-amber-100 hover:bg-amber-500/12'
            }`}
          >
            <UiIconSocket size={28} active={sandboxOpen}>
              <Wrench className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            </UiIconSocket>
            <span className="whitespace-nowrap leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
              Sandbox
            </span>
          </button>
        )}
      </UiNineSlicePanel>
    </nav>
  );
};
