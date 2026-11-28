import React from 'react';
import {
  Waves,
  PlusCircle,
  FlaskConical,
  BookOpen,
  Network,
  Bell,
  BarChart3,
  Settings,
  Sparkles,
  Wrench,
  Store,
} from 'lucide-react';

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

const ITEMS: Array<{
  id: ActivePanel;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'aquarium', label: 'Aquarium', icon: Waves },
  { id: 'introduce', label: 'Introduce', icon: PlusCircle },
  { id: 'store', label: 'Store', icon: Store },
  { id: 'lab', label: 'Lab', icon: FlaskConical },
  { id: 'carpedia', label: 'Carpedia', icon: BookOpen },
  { id: 'ecosystem', label: 'Ecosystem', icon: Network },
  { id: 'events', label: 'Events', icon: Bell },
  { id: 'stats', label: 'Statistics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const BottomToolbar: React.FC<BottomToolbarProps> = ({
  activePanel,
  onSelectPanel,
  availableResearchCount,
  activeEventsCount,
  storeAttention,
  canResetUniverse,
  onOpenPrestige,
  showSandboxButton,
  sandboxOpen,
  onToggleSandbox,
}) => {
  return (
    <nav
      aria-label="Aquarium management navigation"
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[96vw] flex items-center gap-1 p-1.5 rounded-2xl bg-[#071822]/92 backdrop-blur-md border border-teal-200/20 shadow-xl overflow-x-auto"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activePanel === item.id;
        const badgeCount =
          item.id === 'lab'
            ? availableResearchCount
            : item.id === 'events'
            ? activeEventsCount
            : 0;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectPanel(active && item.id !== 'aquarium' ? 'aquarium' : item.id)}
            className={`relative flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] ${
              active
                ? 'bg-teal-500 text-slate-950 font-semibold'
                : item.id === 'store'
                ? 'text-emerald-200 hover:bg-[#112d3d] hover:text-white'
                : 'text-slate-200 hover:bg-[#112d3d] hover:text-white'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="hidden md:inline">{item.label}</span>
            {badgeCount > 0 && (
              <span
                className={`font-mono-num text-[11px] font-bold ${
                  active ? 'text-slate-900' : 'text-amber-300'
                }`}
              >
                ({badgeCount})
              </span>
            )}
            {item.id === 'store' && storeAttention && !active && (
              <span className="font-mono-num text-[11px] font-bold text-amber-300">(!)</span>
            )}
          </button>
        );
      })}

      {showSandboxButton && (
        <button
          type="button"
          onClick={onToggleSandbox}
          className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px] ${
            sandboxOpen
              ? 'bg-amber-400 text-slate-950 font-semibold'
              : 'text-amber-300 hover:bg-[#112d3d]'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span className="hidden sm:inline">Tools</span>
        </button>
      )}

      {canResetUniverse && (
        <button
          type="button"
          onClick={onOpenPrestige}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Sparkles className="w-4 h-4" />
          <span>New Universe</span>
        </button>
      )}
    </nav>
  );
};
