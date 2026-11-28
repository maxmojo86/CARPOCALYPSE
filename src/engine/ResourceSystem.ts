import { GameMode, ResourceState } from '../types/game';
import { RESOURCES, RESOURCE_MAP } from '../data/resources';

export function createInitialResources(): Record<string, ResourceState> {
  const map: Record<string, ResourceState> = {};
  for (const def of RESOURCES) {
    map[def.id] = {
      amount: def.id === 'aquatic_grass' ? 28 : 0,
      ratePerSec: 0,
      peakAmount: def.id === 'aquatic_grass' ? 28 : 0,
      totalProduced: def.id === 'aquatic_grass' ? 28 : 0,
      totalConsumed: 0,
      discovered: def.id === 'aquatic_grass',
      history: def.id === 'aquatic_grass' ? [28] : [0],
    };
  }
  return map;
}

export function sanitizeNumber(val: number, min = 0, max = 1e9): number {
  if (!Number.isFinite(val) || Number.isNaN(val)) return min;
  if (val < min) return min;
  if (val > max) return max;
  return val;
}

export interface ResourceStepOptions {
  capacityMultiplier?: number;
  grassGrowthMult?: number;
  algaeGrowthMult?: number;
  oxygenBonus?: number;
  waterQualityBonus?: number;
  tempDeltaC?: number;
  overcrowdingSeverity?: number; // 0..1
  stressReduction?: number; // 0..0.65
}

export interface ResourceStepResult {
  waterQuality: number;
  oxygen: number;
  stability: number;
  realityStability: number;
  planetaryTempC: number;
  newlyDiscovered: string[];
}

/**
 * Updates natural growth, decay, resource-to-resource conversion bridges,
 * carrying capacities (scaled by aquarium tier), equipment modifiers,
 * overcrowding penalties, and aggregate environmental health metrics.
 */
export function stepResources(
  resources: Record<string, ResourceState>,
  dt: number,
  mode: GameMode,
  eventMultipliers: Record<string, number>,
  goldenGlassBonus: boolean,
  prevAmounts: Record<string, number>,
  opts: ResourceStepOptions = {}
): ResourceStepResult {
  const newlyDiscovered: string[] = [];
  const apocalypseScale = mode === 'apocalypse' ? 1.45 : 1.0;
  const capMult = Math.max(1.0, opts.capacityMultiplier ?? 1.0);
  const grassMult = opts.grassGrowthMult ?? 1.0;
  const algaeMult = opts.algaeGrowthMult ?? 1.0;
  const crowd = Math.max(0, Math.min(1, opts.overcrowdingSeverity ?? 0));
  const stressRelief = Math.max(0, Math.min(0.65, opts.stressReduction ?? 0));

  for (const def of RESOURCES) {
    const state = resources[def.id];
    if (!state) continue;

    const effectiveCap = def.maxCapacity * capMult;
    state.amount = sanitizeNumber(state.amount, 0, effectiveCap);

    // 1. Logistic natural growth
    if (def.naturalGrowthRate > 0) {
      const ratio = state.amount / effectiveCap;
      const minSeedBoost = state.amount < 10 ? 1.6 : 1.0;
      const tierGrowthBoost = Math.pow(capMult, 0.35);
      const lightBonus = def.id === 'aquatic_grass' ? grassMult : 1.0;
      const growth =
        def.naturalGrowthRate *
        tierGrowthBoost *
        lightBonus *
        (1 - ratio * 0.88) *
        minSeedBoost *
        apocalypseScale *
        (eventMultipliers[def.id] ?? 1) *
        dt;
      addResourceInternal(state, effectiveCap, growth);
    }

    // Extra algae bloom growth when high-intensity lighting is installed and algae exists
    if (def.id === 'algae' && state.amount > 1.5 && algaeMult > 1.01) {
      const extraAlgae = (algaeMult - 1.0) * 0.45 * Math.min(1, state.amount / 20) * dt;
      addResourceInternal(state, effectiveCap, extraAlgae);
    }

    // Overcrowding waste concentration penalty
    if (def.id === 'organic_sludge' && crowd > 0.05) {
      addResourceInternal(state, effectiveCap, crowd * 0.85 * (1 - stressRelief * 0.4) * dt);
    }

    // 2. Mild natural decay
    if (state.amount > 0 && def.naturalDecayRate > 0) {
      const decayFactor = state.amount > def.dangerThreshold * capMult ? 1.7 : 0.6;
      const decay = state.amount * def.naturalDecayRate * decayFactor * dt;
      state.amount = sanitizeNumber(state.amount - decay, 0, effectiveCap);
    }

    // 3. Natural conversion bridges (e.g. Excessive Money Supply -> Inflation)
    if (def.transformsInto && state.amount > def.transformsInto.threshold) {
      const excess = state.amount - def.transformsInto.threshold;
      const convert = Math.min(excess, excess * def.transformsInto.rate * dt);
      if (convert > 0.0001) {
        state.amount = sanitizeNumber(state.amount - convert * 0.35, 0, effectiveCap);
        const targetDef = RESOURCE_MAP[def.transformsInto.targetId];
        const targetState = resources[def.transformsInto.targetId];
        if (targetDef && targetState) {
          addResourceInternal(
            targetState,
            targetDef.maxCapacity * capMult,
            convert * def.transformsInto.ratio
          );
        }
      }
    }

    // 4. Water flea reproduction bonus when algae is low
    if (def.id === 'water_fleas' && state.discovered && state.amount > 1.5 && resources.algae.amount < 25) {
      const fleaGrowth = 0.08 * Math.min(1, state.amount / 20) * (1 - state.amount / effectiveCap) * dt;
      addResourceInternal(state, effectiveCap, fleaGrowth);
    }

    // 5. Discovery check
    if (!state.discovered && state.amount >= 1.2) {
      state.discovered = true;
      newlyDiscovered.push(def.id);
    }

    // 6. Smooth net rate tracking
    const prev = prevAmounts[def.id] ?? state.amount;
    const instantRate = dt > 0 ? (state.amount - prev) / dt : 0;
    state.ratePerSec = sanitizeNumber(state.ratePerSec * 0.88 + instantRate * 0.12, -500, 500);
    if (state.amount > state.peakAmount) {
      state.peakAmount = state.amount;
    }
    prevAmounts[def.id] = state.amount;
  }

  // Compute aggregate aquarium metrics (larger tanks dilute pollution proportionally)
  let pollutionLoad = 0;
  let dangerCount = 0;
  let realityLoad = 0;

  for (const def of RESOURCES) {
    const amt = resources[def.id]?.amount ?? 0;
    const normalizedAmt = amt / Math.pow(capMult, 0.5);
    if (def.waterQualityImpact < 0 && normalizedAmt > 8) {
      pollutionLoad += (normalizedAmt - 8) * Math.abs(def.waterQualityImpact) * 0.42;
    }
    if (amt > def.dangerThreshold * capMult) {
      dangerCount++;
    }
    if (def.category === 'reality' && normalizedAmt > 5) {
      realityLoad += (normalizedAmt - 5) * 0.35;
    }
  }

  const crowdWaterPenalty = crowd * 24 * (1 - stressRelief * 0.45);
  const resilienceBonus = (goldenGlassBonus ? 15 : 0) + (opts.waterQualityBonus ?? 0);
  const waterQuality = sanitizeNumber(
    100 - Math.min(92, pollutionLoad + crowdWaterPenalty) + resilienceBonus,
    8,
    100
  );

  const grassBoost = Math.min(14, (resources.aquatic_grass?.amount ?? 0) * 0.16);
  const oxygenLoss =
    (resources.oxygen_shortages?.amount ?? 0) * 0.55 +
    (resources.industrial_pollution?.amount ?? 0) * 0.25 +
    (resources.algae?.amount ?? 0) * 0.12 +
    crowd * 32 * (1 - stressRelief * 0.35);
  const oxygen = sanitizeNumber(88 + grassBoost + (opts.oxygenBonus ?? 0) - oxygenLoss, 12, 100);

  const crowdStabilityPenalty = crowd * 28 * (1 - stressRelief * 0.5);
  const stability = sanitizeNumber(
    waterQuality * 0.55 + oxygen * 0.3 + Math.max(0, 15 - dangerCount * 3.5) - crowdStabilityPenalty,
    5,
    100
  );

  const realityStability = sanitizeNumber(100 - Math.min(95, realityLoad), 5, 100);

  const heatDelta =
    (resources.extreme_heat?.amount ?? 0) * 0.45 -
    (resources.glaciers?.amount ?? 0) * 0.38 +
    (opts.tempDeltaC ?? 0);
  const planetaryTempC = sanitizeNumber(23.5 + heatDelta, -38, 160);

  return {
    waterQuality,
    oxygen,
    stability,
    realityStability,
    planetaryTempC,
    newlyDiscovered,
  };
}

export function addResourceInternal(
  state: ResourceState,
  maxCapacity: number,
  delta: number
): number {
  if (!Number.isFinite(delta) || delta <= 0) return 0;
  const before = state.amount;
  state.amount = sanitizeNumber(state.amount + delta, 0, maxCapacity);
  const added = state.amount - before;
  state.totalProduced = sanitizeNumber(state.totalProduced + added, 0, 1e12);
  if (state.amount > state.peakAmount) state.peakAmount = state.amount;
  return added;
}

export function consumeResourceInternal(state: ResourceState, amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const taken = Math.min(state.amount, amount);
  state.amount = sanitizeNumber(state.amount - taken, 0, 1e9);
  state.totalConsumed = sanitizeNumber(state.totalConsumed + taken, 0, 1e12);
  return taken;
}
