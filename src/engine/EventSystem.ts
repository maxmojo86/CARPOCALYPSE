import {
  ActiveWorldEvent,
  EraId,
  EventDefinition,
  GameMode,
  ResourceState,
} from '../types/game';
import { WORLD_EVENTS } from '../data/events';
import { RESOURCE_MAP } from '../data/resources';
import { addResourceInternal } from './ResourceSystem';
import { SeededRNG } from './SeededRNG';

export interface EventStepResult {
  triggeredEvent: ActiveWorldEvent | null;
  resolvedEvents: Array<{ event: ActiveWorldEvent; epReward: number }>;
  activeMultipliers: Record<string, number>;
}

/**
 * Schedules condition-driven and era-appropriate world events and applies
 * real resource modifications to the simulation.
 */
export class EventSystem {
  private cooldownSec: number = 34;
  private nextEventUid: number = 1;

  public reset(): void {
    this.cooldownSec = 34;
    this.nextEventUid = 1;
  }

  public step(
    dt: number,
    era: EraId,
    day: number,
    mode: GameMode,
    tutorialActive: boolean,
    resources: Record<string, ResourceState>,
    activeEvents: ActiveWorldEvent[],
    eventHistory: ActiveWorldEvent[],
    rng: SeededRNG,
    catastropheShield: number = 0,
    capacityMultiplier: number = 1
  ): EventStepResult {
    const resolvedEvents: Array<{ event: ActiveWorldEvent; epReward: number }> = [];
    const activeMultipliers: Record<string, number> = {};

    // Update active events
    for (let i = activeEvents.length - 1; i >= 0; i--) {
      const ev = activeEvents[i];
      ev.remainingSec -= dt;

      const def = WORLD_EVENTS.find((e) => e.id === ev.eventId);
      if (def) {
        for (const imp of def.resourceImpacts) {
          if (imp.rateMultiplier) {
            const dampedMult =
              imp.rateMultiplier > 1
                ? 1 + (imp.rateMultiplier - 1) * (1 - Math.min(0.65, catastropheShield))
                : imp.rateMultiplier;
            activeMultipliers[imp.resourceId] =
              (activeMultipliers[imp.resourceId] ?? 1) * dampedMult;
          }
        }
      }

      if (ev.remainingSec <= 0) {
        ev.remainingSec = 0;
        ev.resolved = true;
        activeEvents.splice(i, 1);
        eventHistory.unshift(ev);
        if (eventHistory.length > 40) eventHistory.pop();
        resolvedEvents.push({
          event: ev,
          epReward: def?.epRewardOnSurvive ?? 20,
        });
      }
    }

    // Do not interrupt the early tutorial or pile up too many simultaneous events
    let triggeredEvent: ActiveWorldEvent | null = null;
    if (tutorialActive || activeEvents.length >= (mode === 'apocalypse' ? 3 : 2)) {
      return { triggeredEvent, resolvedEvents, activeMultipliers };
    }

    const pace = mode === 'apocalypse' ? 1.85 : mode === 'sandbox' ? 0.45 : 1.0;
    this.cooldownSec -= dt * pace;

    if (this.cooldownSec <= 0) {
      const candidate = this.pickEligibleEvent(era, resources, activeEvents, rng);
      if (candidate) {
        triggeredEvent = this.activateEvent(
          candidate,
          day,
          resources,
          activeEvents,
          catastropheShield,
          capacityMultiplier
        );
        this.cooldownSec = mode === 'apocalypse' ? rng.range(18, 30) : rng.range(38, 64);
      } else {
        this.cooldownSec = 12;
      }
    }

    return { triggeredEvent, resolvedEvents, activeMultipliers };
  }

  public triggerSpecificEvent(
    eventId: string,
    day: number,
    resources: Record<string, ResourceState>,
    activeEvents: ActiveWorldEvent[],
    catastropheShield: number = 0,
    capacityMultiplier: number = 1
  ): ActiveWorldEvent | null {
    const def = WORLD_EVENTS.find((e) => e.id === eventId);
    if (!def) return null;
    return this.activateEvent(def, day, resources, activeEvents, catastropheShield, capacityMultiplier);
  }

  private pickEligibleEvent(
    era: EraId,
    resources: Record<string, ResourceState>,
    activeEvents: ActiveWorldEvent[],
    rng: SeededRNG
  ): EventDefinition | null {
    const activeIds = new Set(activeEvents.map((e) => e.eventId));
    const eligible = WORLD_EVENTS.filter((ev) => {
      if (ev.era > era) return false;
      if (activeIds.has(ev.id)) return false;
      if (ev.triggerCondition?.resourceId) {
        const res = resources[ev.triggerCondition.resourceId];
        if (!res || res.amount < (ev.triggerCondition.minAmount ?? 1)) {
          return false;
        }
      }
      return true;
    });

    if (eligible.length === 0) return null;
    // Prefer events closer to current era
    const weighted: EventDefinition[] = [];
    for (const ev of eligible) {
      const weight = ev.era === era ? 3 : ev.era === era - 1 ? 2 : 1;
      for (let w = 0; w < weight; w++) weighted.push(ev);
    }
    return rng.pick(weighted);
  }

  private activateEvent(
    def: EventDefinition,
    day: number,
    resources: Record<string, ResourceState>,
    activeEvents: ActiveWorldEvent[],
    catastropheShield: number = 0,
    capacityMultiplier: number = 1
  ): ActiveWorldEvent {
    const shieldScale = Math.max(0.35, 1 - Math.min(0.65, catastropheShield));
    // Apply immediate resource deltas
    for (const imp of def.resourceImpacts) {
      const rDef = RESOURCE_MAP[imp.resourceId];
      const rState = resources[imp.resourceId];
      if (rDef && rState && imp.delta > 0) {
        addResourceInternal(rState, rDef.maxCapacity * capacityMultiplier, imp.delta * shieldScale);
        rState.discovered = true;
      }
    }

    const active: ActiveWorldEvent = {
      uid: this.nextEventUid++,
      eventId: def.id,
      title: def.title,
      severity: def.severity,
      description: def.description,
      causeDescription: def.causeDescription,
      consequenceDescription: def.consequenceDescription,
      remainingSec: def.durationSec,
      totalSec: def.durationSec,
      startedDay: Math.floor(day),
      resolved: false,
    };

    activeEvents.push(active);
    return active;
  }
}
