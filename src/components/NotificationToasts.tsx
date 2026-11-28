import React from 'react';
import { GameNotification } from '../types/game';
import { X } from 'lucide-react';

interface NotificationToastsProps {
  notifications: GameNotification[];
  dismissedIds: Set<number>;
  onDismiss: (id: number) => void;
  shiftLeft?: boolean;
}

export const NotificationToasts: React.FC<NotificationToastsProps> = ({
  notifications,
  dismissedIds,
  onDismiss,
  shiftLeft = false,
}) => {
  const now = Date.now();
  const visible = notifications
    .filter((n) => !dismissedIds.has(n.id) && now - n.timestamp < 9000)
    .slice(0, 2);

  if (visible.length === 0) return null;

  return (
    <div
      className={`fixed top-16 z-20 flex flex-col gap-2 w-72 sm:w-80 pointer-events-none ${
        shiftLeft ? 'right-[21rem]' : 'right-3'
      }`}
    >
      {visible.map((n) => {
        const borderClass =
          n.severity === 'crisis'
            ? 'border-rose-400/50'
            : n.severity === 'warning'
            ? 'border-amber-300/45'
            : n.severity === 'success'
            ? 'border-emerald-300/45'
            : 'border-teal-200/25';

        return (
          <div
            key={n.id}
            className={`pointer-events-auto rounded-xl bg-[#071822]/92 backdrop-blur-md border ${borderClass} shadow-xl p-3 text-xs flex items-start justify-between gap-2`}
          >
            <div className="min-w-0">
              <div className="font-semibold text-slate-100">
                {n.title}
                {n.count > 1 && (
                  <span className="font-mono-num text-teal-300 ml-1">×{n.count}</span>
                )}
              </div>
              <p className="mt-0.5 text-slate-300 leading-snug">{n.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(n.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded text-slate-400 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
