import {
  CarpAgent,
  ResourceState,
  TankBounds,
  WorldResourceNode,
} from '../types/game';
import { SPECIES_MAP } from '../data/species';
import { RESOURCE_MAP } from '../data/resources';
import { SpatialHash } from './SpatialHash';
import { SeededRNG } from './SeededRNG';
import { DEFAULT_TANK_BOUNDS } from './PhysicsSystem';
import { addResourceInternal, consumeResourceInternal, sanitizeNumber } from './ResourceSystem';

export interface BehaviorCallbacks {
  onSpawnParticle: (
    type: 'bite' | 'excrete' | 'bubble' | 'reproduce' | 'glow' | 'dig',
    x: number,
    y: number,
    color: string,
    speciesId: number
  ) => void;
  onFeedSuccess: (carp: CarpAgent, consumed: number, speciesEra: number) => void;
  onReproduce: (parent: CarpAgent) => void;
  onCarpDied: (carp: CarpAgent) => void;
}

export interface BehaviorContext {
  dt: number;
  dayLengthSec: number;
  immortal: boolean;
  waterQuality: number;
  resources: Record<string, ResourceState>;
  nodeHash: SpatialHash<WorldResourceNode>;
  nodesById: Map<number, WorldResourceNode>;
  nodesByResource: Map<string, WorldResourceNode[]>;
  speciesPopulations: Record<number, number>;
  maxPerSpecies: number;
  totalCarps: number;
  maxTotalCarps: number;
  bounds?: TankBounds;
  overcrowdingSeverity?: number;
  stressReduction?: number;
  canReproduce?: boolean;
  resourceCapacityMultiplier?: number;
  rng: SeededRNG;
  callbacks: BehaviorCallbacks;
  nodeScratch: WorldResourceNode[];
}

function pickExploreTarget(carp: CarpAgent, rng: SeededRNG, bounds: TankBounds): void {
  const spec = SPECIES_MAP[carp.speciesId];
  const minX = bounds.marginX + 40;
  const maxX = bounds.width - bounds.marginX - 40;
  const waterSpan = Math.max(120, bounds.substrateY - bounds.waterTop - 84);
  const prefY = bounds.waterTop + 36 + spec.preferredDepth * waterSpan;
  const spreadY = Math.min(180, waterSpan * 0.25);
  carp.targetX = rng.range(minX, maxX);
  carp.targetY = Math.max(
    bounds.waterTop + 26,
    Math.min(bounds.substrateY - 26, prefY + rng.range(-spreadY, spreadY))
  );
}

/**
 * Steps a single carp's autonomous behavior FSM.
 * Returns false if the carp has died and should be removed.
 */
export function stepCarpBehavior(carp: CarpAgent, ctx: BehaviorContext): boolean {
  const spec = SPECIES_MAP[carp.speciesId];
  if (!spec) return false;

  const { dt, rng, resources } = ctx;
  const bounds = ctx.bounds ?? DEFAULT_TANK_BOUNDS;
  const crowd = Math.max(0, Math.min(1, ctx.overcrowdingSeverity ?? 0));
  const stressRelief = Math.max(0, Math.min(0.65, ctx.stressReduction ?? 0));
  const capMult = Math.max(1, ctx.resourceCapacityMultiplier ?? 1);

  // Age & metabolism
  carp.age += dt / ctx.dayLengthSec;
  carp.hunger = sanitizeNumber(carp.hunger + spec.metabolismRate * dt, 0, 100);
  carp.stateTimer -= dt;

  // Dynamic species-specific inflation visual (Inflation Carp #13)
  if (carp.speciesId === 13) {
    const infAmt = resources.inflation?.amount ?? 0;
    const targetInflate = 0.88 + Math.min(0.62, infAmt / 95);
    carp.inflateScale += (targetInflate - carp.inflateScale) * Math.min(1, dt * 2.5);
  } else {
    carp.inflateScale += (1 - carp.inflateScale) * Math.min(1, dt * 3);
  }

  // Health response to starvation, water quality & overcrowding (gradual, never instant mass death)
  if (carp.hunger > 85) {
    carp.energy = sanitizeNumber(carp.energy - dt * 2.8, 0, 100);
    if (!ctx.immortal) {
      carp.health = sanitizeNumber(carp.health - dt * 1.6, 0, 100);
    }
  } else if (carp.hunger < 55) {
    const recScale = Math.max(0.25, 1 - crowd * 0.65);
    carp.health = sanitizeNumber(carp.health + dt * 1.4 * recScale, 0, 100);
    carp.energy = sanitizeNumber(carp.energy + dt * 1.2 * recScale, 0, 100);
  }

  if (crowd > 0.15) {
    carp.energy = sanitizeNumber(carp.energy - dt * crowd * 0.85 * (1 - stressRelief), 0, 100);
    if (crowd > 0.65 && !ctx.immortal) {
      carp.health = sanitizeNumber(
        carp.health - dt * (crowd - 0.65) * 0.55 * (1 - stressRelief),
        0,
        100
      );
    }
  }

  if (ctx.waterQuality < 25 && !ctx.immortal && spec.era <= 3) {
    carp.health = sanitizeNumber(carp.health - dt * 0.65, 0, 100);
  }

  // Natural old age check (only if maxAge > 0 and not immortal)
  const isElderly = spec.maxAge > 0 && carp.age > spec.maxAge;
  if (!ctx.immortal && (carp.health <= 0 || isElderly)) {
    if (carp.state !== 'dying') {
      carp.state = 'dying';
      carp.stateTimer = 1.6;
      carp.targetY = bounds.waterTop + 22;
      carp.hurtFlash = 1;
    }
  }

  // Occasional bubble particle
  if (rng.next() < dt * 0.45) {
    ctx.callbacks.onSpawnParticle(
      'bubble',
      carp.x + carp.facing * 14 * spec.visual.sizeMultiplier,
      carp.y - 4,
      '#cffafe',
      carp.speciesId
    );
  }

  // Handle Dying state
  if (carp.state === 'dying') {
    carp.targetY = bounds.waterTop + 18;
    if (carp.stateTimer <= 0) {
      ctx.callbacks.onCarpDied(carp);
      return false;
    }
    return true;
  }

  // Reproduction readiness accumulation
  const spPop = ctx.speciesPopulations[carp.speciesId] ?? 1;
  const foodAvailable = (resources[spec.consumes]?.amount ?? 0) > 6;
  const canReproduce = ctx.canReproduce !== false;
  if (
    canReproduce &&
    carp.energy >= spec.reproductionThreshold &&
    carp.hunger < 45 &&
    foodAvailable &&
    spPop < ctx.maxPerSpecies &&
    ctx.totalCarps < ctx.maxTotalCarps
  ) {
    const crowdReproScale = Math.max(0.1, 1 - crowd * 0.85) * (1 + stressRelief * 0.35);
    carp.reproductionReadiness = sanitizeNumber(
      carp.reproductionReadiness + dt * 6.5 * crowdReproScale,
      0,
      100
    );
  } else {
    carp.reproductionReadiness = sanitizeNumber(carp.reproductionReadiness - dt * 1.2, 0, 100);
  }

  // Check if ready to reproduce
  if (
    canReproduce &&
    carp.reproductionReadiness >= 100 &&
    carp.state !== 'feeding' &&
    carp.state !== 'excreting' &&
    carp.state !== 'reproducing'
  ) {
    carp.state = 'reproducing';
    carp.stateTimer = 1.1;
    carp.reproductionReadiness = 0;
    carp.energy = Math.max(35, carp.energy - 38);
    carp.offspringCount += 1;
    ctx.callbacks.onSpawnParticle('reproduce', carp.x, carp.y, spec.visual.accentColor, carp.speciesId);
    ctx.callbacks.onReproduce(carp);
    return true;
  }

  // Main Finite State Machine
  switch (carp.state) {
    case 'reproducing': {
      if (carp.stateTimer <= 0) {
        carp.state = 'exploring';
        carp.stateTimer = rng.range(2.5, 5.5);
        pickExploreTarget(carp, rng, bounds);
      }
      break;
    }

    case 'idle':
    case 'exploring':
    case 'resting': {
      // Should we excrete buffered digested food?
      if (carp.stomachBuffer >= 0.6) {
        carp.state = 'excreting';
        carp.stateTimer = 0.65;
        break;
      }

      // Hungry enough to search for food?
      if (carp.hunger >= 22 && (resources[spec.consumes]?.amount ?? 0) >= 0.4) {
        carp.state = 'searching';
        carp.stateTimer = 2.0;
        break;
      }

      // Low energy -> rest briefly
      if (carp.energy < 25 && carp.state !== 'resting') {
        carp.state = 'resting';
        carp.stateTimer = rng.range(2.0, 4.0);
        carp.targetX = carp.x;
        carp.targetY = carp.y;
        break;
      }

      // Pick new exploration waypoint
      if (carp.stateTimer <= 0 || Math.hypot(carp.targetX - carp.x, carp.targetY - carp.y) < 28) {
        carp.state = rng.next() < 0.2 ? 'idle' : 'exploring';
        carp.stateTimer = rng.range(2.2, 5.2);
        pickExploreTarget(carp, rng, bounds);
      }
      break;
    }

    case 'searching': {
      // Find nearest physical food node of `spec.consumes` using spatial hash first, then fallback list
      let bestNode: WorldResourceNode | null = null;
      let bestDistSq = Infinity;

      ctx.nodeHash.queryRadius(carp.x, carp.y, 440, ctx.nodeScratch);
      for (let i = 0; i < ctx.nodeScratch.length; i++) {
        const n = ctx.nodeScratch[i];
        if (n.resourceId !== spec.consumes || n.amount <= 0.15) continue;
        const dSq = (n.x - carp.x) ** 2 + (n.y - carp.y) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestNode = n;
        }
      }

      if (!bestNode) {
        const candidates = ctx.nodesByResource.get(spec.consumes);
        if (candidates && candidates.length > 0) {
          for (let i = 0; i < candidates.length; i++) {
            const n = candidates[i];
            if (n.amount <= 0.15) continue;
            const dSq = (n.x - carp.x) ** 2 + (n.y - carp.y) ** 2;
            if (dSq < bestDistSq) {
              bestDistSq = dSq;
              bestNode = n;
            }
          }
        }
      }

      if (bestNode) {
        carp.targetNodeId = bestNode.id;
        carp.targetX = bestNode.x;
        carp.targetY = bestNode.y;
        carp.state = 'pursuing';
        carp.stateTimer = 8.0;
      } else {
        // No physical food node yet, wander
        carp.state = 'exploring';
        carp.stateTimer = rng.range(1.6, 3.2);
        pickExploreTarget(carp, rng, bounds);
      }
      break;
    }

    case 'pursuing': {
      const node = carp.targetNodeId !== null ? ctx.nodesById.get(carp.targetNodeId) : undefined;
      if (!node || node.amount <= 0.1 || node.resourceId !== spec.consumes) {
        carp.targetNodeId = null;
        carp.state = 'searching';
        carp.stateTimer = 1.0;
        break;
      }

      carp.targetX = node.x;
      carp.targetY = node.y;
      const dist = Math.hypot(node.x - carp.x, node.y - carp.y);
      const biteReach = 28 + 14 * spec.visual.sizeMultiplier + node.size * 0.5;

      if (dist <= biteReach) {
        carp.state = 'feeding';
        carp.stateTimer = 0.52;
        carp.mouthOpen = 1.0;
      } else if (carp.stateTimer <= 0) {
        carp.targetNodeId = null;
        carp.state = 'exploring';
        carp.stateTimer = 2.0;
        pickExploreTarget(carp, rng, bounds);
      }
      break;
    }

    case 'feeding': {
      const node = carp.targetNodeId !== null ? ctx.nodesById.get(carp.targetNodeId) : undefined;
      const resState = resources[spec.consumes];

      if (carp.stateTimer <= 0) {
        if (node && resState && resState.amount > 0.05) {
          const biteWanted = Math.min(spec.feedingRate, node.amount, resState.amount);
          const consumed = consumeResourceInternal(resState, biteWanted);
          node.amount = sanitizeNumber(node.amount - consumed, 0, node.maxAmount);

          if (consumed > 0) {
            carp.stomachBuffer += consumed;
            carp.lifetimeConsumed += consumed;
            carp.hunger = sanitizeNumber(carp.hunger - consumed * 11.5, 0, 100);
            carp.energy = sanitizeNumber(carp.energy + consumed * 8.5, 0, 100);
            carp.mouthOpen = 1.0;
            carp.glowPulse = 1.0;
            carp.quipIndex = (carp.quipIndex + 1) % spec.statusQuips.length;

            // Deflate visual punch for Inflation Carp
            if (carp.speciesId === 13) {
              carp.inflateScale = Math.max(0.8, carp.inflateScale - 0.14);
            }

            const resDef = RESOURCE_MAP[spec.consumes];
            ctx.callbacks.onSpawnParticle(
              carp.speciesId === 4 ? 'dig' : 'bite',
              node.x,
              node.y,
              resDef?.color ?? '#34d399',
              carp.speciesId
            );

            ctx.callbacks.onFeedSuccess(carp, consumed, spec.era);
          }
        }
        carp.targetNodeId = null;
        carp.state = 'digesting';
        carp.stateTimer = rng.range(0.85, 1.5);
      }
      break;
    }

    case 'digesting': {
      if (carp.stateTimer <= 0) {
        if (carp.stomachBuffer > 0.05) {
          carp.state = 'excreting';
          carp.stateTimer = 0.55;
        } else {
          carp.state = 'exploring';
          carp.stateTimer = rng.range(1.8, 3.8);
          pickExploreTarget(carp, rng, bounds);
        }
      }
      break;
    }

    case 'excreting': {
      if (carp.stateTimer <= 0) {
        if (carp.stomachBuffer > 0.01) {
          const producedAmount = carp.stomachBuffer * spec.conversionRatio;
          const outDef = RESOURCE_MAP[spec.produces];
          const outState = resources[spec.produces];
          if (outDef && outState) {
            const added = addResourceInternal(outState, outDef.maxCapacity * capMult, producedAmount);
            carp.lifetimeProduced += added;
            ctx.callbacks.onSpawnParticle(
              'excrete',
              carp.x - carp.facing * 18 * spec.visual.sizeMultiplier,
              carp.y + 4,
              outDef.color,
              carp.speciesId
            );
          }

          // Optional secondary ecological output
          if (spec.secondaryProduces) {
            const secDef = RESOURCE_MAP[spec.secondaryProduces.resourceId];
            const secState = resources[spec.secondaryProduces.resourceId];
            if (secDef && secState) {
              addResourceInternal(
                secState,
                secDef.maxCapacity * capMult,
                carp.stomachBuffer * spec.secondaryProduces.ratio
              );
            }
          }

          // Atomic Bomb Carp / Cosmic carps emit extra glow pulse on excretion
          if (carp.speciesId === 28 || spec.era >= 5) {
            carp.glowPulse = 1.0;
            ctx.callbacks.onSpawnParticle(
              'glow',
              carp.x,
              carp.y,
              spec.visual.glowColor ?? spec.visual.accentColor,
              carp.speciesId
            );
          }

          carp.stomachBuffer = 0;
        }
        carp.state = 'exploring';
        carp.stateTimer = rng.range(1.8, 4.0);
        pickExploreTarget(carp, rng, bounds);
      }
      break;
    }

    case 'fleeing': {
      if (carp.stateTimer <= 0) {
        carp.state = 'exploring';
        carp.stateTimer = rng.range(1.5, 3.0);
        pickExploreTarget(carp, rng, bounds);
      }
      break;
    }
  }

  return true;
}
