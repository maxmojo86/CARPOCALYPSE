import React from 'react';
import { GameNotification } from '../types/game';
import { X, Info, AlertTriangle, CheckCircle2, Flame } from 'lucide-react';
import { UiNineSlicePanel } from './UiKit';

interface NotificationToastsProps {
  notifications: GameNotification[];
  dismissedIds: Set<number>;
  shiftLeft?: boolean;
  onDismiss: (id: number) => void;
}

export const NotificationToasts: React.FC<NotificationToastsProps> = ({
  notifications,
  dismissedIds,
  shiftLeft = false,
  onDismiss,
}) => {
  const visible = notifications.filter((n) => !dismissedIds.has(n.id)).slice(0, 3);
  if (visible.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className={`fixed bottom-[70px] z-25 w-80 max-w-[calc(100vw-1.5rem)] space-y-2 pointer-events-none transition-all ${
        shiftLeft ? 'right-3 sm:right-[340px]' : 'right-3'
      }`}
    >
      {visible.map((n) => {
        const toneAccent =
          n.severity === 'crisis'
            ? 'text-rose-200'
            : n.severity === 'warning'
            ? 'text-amber-200'
            : n.severity === 'success'
            ? 'text-emerald-200'
            : 'text-cyan-100';

        const fallbackTone =
          n.severity === 'crisis'
            ? 'border-rose-400/50 bg-[#2a0f18]/92 text-rose-100'
            : n.severity === 'warning'
            ? 'border-amber-400/45 bg-[#261c0c]/92 text-amber-100'
            : n.severity === 'success'
            ? 'border-emerald-400/45 bg-[#0b2722]/92 text-emerald-100'
            : 'border-teal-300/35 bg-[#091f2c]/92 text-slate-100';

        const Icon =
          n.severity === 'crisis'
            ? Flame
            : n.severity === 'warning'
            ? AlertTriangle
            : n.severity === 'success'
            ? CheckCircle2
            : Info;

        return (
          <UiNineSlicePanel
            key={n.id}
            chrome="warning_toast"
            borderScale={0.76}
            fallbackClassName={`rounded-xl border backdrop-blur-md shadow-xl ${fallbackTone}`}
            className={`pointer-events-auto px-2.5 py-2 flex items-start gap-2.5 text-xs ${toneAccent}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5 opacity-95" />
            <div className="flex-1 min-w-0">
              <div className="font-semibold flex items-center gap-1.5 text-slate-50">
                <span className="truncate">{n.title}</span>
                {n.count > 1 && (
                  <span className="font-mono-num text-[10px] opacity-85 text-amber-300">
                    ×{n.count}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-200/95">{n.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(n.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded text-slate-300/80 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </UiNineSlicePanel>
        );
      })}
    </div>
  );
};
