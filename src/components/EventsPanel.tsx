import React from 'react';
import { SimulationSnapshot } from '../types/game';
import { Bell, X } from 'lucide-react';
import { UiIcon, UiMeter, UiNineSlicePanel } from './UiKit';

interface EventsPanelProps {
  snapshot: SimulationSnapshot;
  onClose: () => void;
}

export const EventsPanel: React.FC<EventsPanelProps> = ({ snapshot, onClose }) => {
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
            id="events"
            size={26}
            fallback={<Bell className="w-5 h-5 text-amber-300" />}
          />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-slate-50">World Events &amp; Advisories</h2>
            <p className="text-xs text-slate-300">
              Active aquarium incidents, ecological causes, and official administrative notices.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close events panel"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#112d3d]/80 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Active World Events */}
        <section>
          <h3 className="text-xs font-semibold text-teal-200/90 mb-3">
            Active Incidents ({snapshot.activeEvents.length})
          </h3>
          {snapshot.activeEvents.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#0b212e]/80 border border-teal-200/10 text-xs text-slate-300">
              No active ecological emergencies at the moment. The aquarium filter hums contentedly.
            </div>
          ) : (
            <div className="space-y-3">
              {snapshot.activeEvents.map((ev) => {
                const pct = Math.max(0, Math.min(100, (ev.remainingSec / ev.totalSec) * 100));
                return (
                  <UiNineSlicePanel
                    key={ev.uid}
                    chrome="warning_toast"
                    borderScale={0.75}
                    fallbackClassName="rounded-xl bg-[#102636] border border-amber-300/30"
                    className="p-3 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-amber-200">{ev.title}</span>
                      <span className="font-mono-num text-slate-200">
                        {Math.ceil(ev.remainingSec)}s remaining
                      </span>
                    </div>
                    <p className="text-slate-100 leading-relaxed">{ev.description}</p>
                    <div className="text-slate-300">
                      <strong className="text-slate-100">Cause:</strong> {ev.causeDescription}
                    </div>
                    <div className="text-slate-300">
                      <strong className="text-slate-100">Effect:</strong> {ev.consequenceDescription}
                    </div>
                    <UiMeter value={pct} color="#fbbf24" height={12} ariaLabel={`${ev.title} remaining`} />
                  </UiNineSlicePanel>
                );
              })}
            </div>
          )}
        </section>

        {/* Official Advisories Log */}
        <section>
          <h3 className="text-xs font-semibold text-teal-200/90 mb-3">
            Recent Advisories ({snapshot.notifications.length})
          </h3>
          <div className="space-y-2">
            {snapshot.notifications.map((n) => (
              <div
                key={n.id}
                className="p-3 rounded-xl bg-[#0b212e]/80 border border-teal-200/10 text-xs"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-slate-100">
                    {n.title}
                    {n.count > 1 && (
                      <span className="font-mono-num text-teal-300 ml-1.5">×{n.count}</span>
                    )}
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                    Day {n.day}
                  </span>
                </div>
                <p className="mt-1 text-slate-300 leading-relaxed">{n.message}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Past Events */}
        {snapshot.eventHistory.length > 0 && (
          <section>
            <h3 className="text-xs font-semibold text-teal-200/90 mb-3">
              Resolved Incident Archive ({snapshot.eventHistory.length})
            </h3>
            <div className="space-y-2">
              {snapshot.eventHistory.slice(0, 10).map((ev) => (
                <div
                  key={ev.uid}
                  className="p-3 rounded-xl bg-[#091c27] border border-teal-200/8 text-xs flex items-baseline justify-between gap-3"
                >
                  <div>
                    <span className="font-medium text-slate-200">{ev.title}</span>
                    <span className="text-slate-400 ml-2">{ev.consequenceDescription}</span>
                  </div>
                  <span className="font-mono-num text-slate-500 shrink-0">Day {ev.startedDay}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </UiNineSlicePanel>
  );
};
