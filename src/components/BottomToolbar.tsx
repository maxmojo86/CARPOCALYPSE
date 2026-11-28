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
import { UiButton, UiIcon, UiIconSocket, UiNineSlicePanel } from './UiKit';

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
  return (
    <nav
      aria-label="Primary aquarium navigation"
      className="fixed bottom-0 inset-x-0 z-20 pointer-events-none px-1.5 sm:px-3 pb-1"
    >
      <UiNineSlicePanel
        chrome="bottom_toolbar"
        borderScale={0.78}
        fallbackClassName="rounded-2xl bg-[#071822]/92 backdrop-blur-md border border-teal-200/20 shadow-2xl"
        className="pointer-events-auto max-w-[1260px] mx-auto px-1.5 sm:px-2.5 py-0.5 flex items-center justify-start sm:justify-center gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar"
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
              className={`relative flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 min-w-[56px] sm:min-w-[82px] min-h-[44px] sm:min-h-[42px] px-2 sm:px-2.5 py-1 rounded-xl text-[10px] sm:text-xs font-semibold transition-all cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${
                active
                  ? 'bg-cyan-500/25 text-amber-100 ring-1 ring-cyan-300/60 shadow-[0_0_12px_rgba(34,211,238,0.28)]'
                  : 'text-slate-200 hover:text-white hover:bg-cyan-500/12'
              }`}
            >
              <UiIconSocket size={30} active={active}>
                <UiIcon
                  id={item.iconId}
                  size={20}
                  fallback={<FallbackIcon className="w-4 h-4 shrink-0" />}
                />
              </UiIconSocket>
              <span className="hidden md:inline whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                {item.label}
              </span>
              <span className="md:hidden whitespace-nowrap leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                {item.shortLabel}
              </span>
              {badgeCount > 0 && (
                <span
                  aria-label={`${badgeCount} notifications`}
                  className={`absolute top-0.5 right-1 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold font-mono-num flex items-center justify-center shadow ${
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
                  className="absolute top-1 right-1.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-slate-950"
                />
              )}
            </button>
          );
        })}

        {canResetUniverse && (
          <UiButton
            type="button"
            variant="accent"
            onClick={onOpenPrestige}
            className="min-h-[40px] text-xs whitespace-nowrap shrink-0 ml-1"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Reset Universe</span>
          </UiButton>
        )}

        {showSandboxButton && (
          <UiButton
            type="button"
            variant="compact"
            active={sandboxOpen}
            onClick={onToggleSandbox}
            aria-label="Toggle sandbox debug tools"
            className="min-h-[40px] text-xs whitespace-nowrap shrink-0 ml-1"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sandbox</span>
          </UiButton>
        )}
      </UiNineSlicePanel>
    </nav>
  );
};
