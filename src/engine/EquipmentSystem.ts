import {
  AquariumTierDefinition,
  AutomationConfig,
  InstalledEquipment,
  LightingSettings,
  ResourceState,
} from '../types/game';
import { STORE_ITEM_MAP } from '../data/store';
import { RESOURCE_MAP } from '../data/resources';
import { addResourceInternal, consumeResourceInternal, sanitizeNumber } from './ResourceSystem';
import { SeededRNG } from './SeededRNG';

export interface EquipmentAggregateModifiers {
  energyProduced: number;
  energyConsumed: number;
  oxygenBonus: number;
  waterQualityBonus: number;
  tempDeltaC: number;
  grassGrowthMult: number;
  algaeGrowthMult: number;
  researchSpeedMult: number;
  epGainMult: number;
  ccIncomeMult: number;
  stressReduction: number;
  catastropheShield: number;
  hasAutomation: Set<string>;
  omniscienceQuipReady: boolean;
}

export function createDefaultLighting(): LightingSettings {
  return {
    colorTint: '#e0f2fe',
    brightness: 1.0,
    dayNightCycle: false,
  };
}

export function createDefaultAutomation(): AutomationConfig {
  return {
    minGrassCarps: 2,
    maxPopSellThreshold: 0, // 0 = off until configured
    sellTargetSpeciesId: 4,
    autoFilterTurbidityThreshold: 35,
    autoCoolTempThreshold: 30,
    minCarpCoinReserve: 100,
    autoMaintenance: false,
    allowSellLastSpecimen: false,
    autoTriggerDisasters: true,
  };
}

/**
 * Evaluates all installed equipment, substrates, energy budgets, degradation,
 * resource filtration, and secondary problem outputs.
 */
export function stepEquipmentSystem(
  dt: number,
  simTimeSec: number,
  tier: AquariumTierDefinition,
  installed: InstalledEquipment[],
  activeSubstrateId: string,
  lighting: LightingSettings,
  resources: Record<string, ResourceState>,
  rng: SeededRNG
): EquipmentAggregateModifiers {
  const mods: EquipmentAggregateModifiers = {
    energyProduced: 15, // Free household wall outlet baseline (15W) so starter gear works immediately
    energyConsumed: 0,
    oxygenBonus: 0,
    waterQualityBonus: 0,
    tempDeltaC: 0,
    grassGrowthMult: 1.0,
    algaeGrowthMult: 1.0,
    researchSpeedMult: 1.0,
    epGainMult: 1.0,
    ccIncomeMult: 1.0,
    stressReduction: 0,
    catastropheShield: 0,
    hasAutomation: new Set<string>(),
    omniscienceQuipReady: false,
  };

  // Volume scaling factor for aeration/oxygen (small air stone is strong in 150L tank, weak in Planetary tank)
  const volumeScale = Math.max(0.08, Math.min(1.5, 1 / Math.pow(tier.waterVolumeLiters / 150, 0.34)));

  // Active substrate passive bonuses
  const subDef = STORE_ITEM_MAP[activeSubstrateId];
  if (subDef) {
    mods.grassGrowthMult += subDef.effects.grassGrowthDelta ?? 0;
    mods.algaeGrowthMult += subDef.effects.algaeGrowthDelta ?? 0;
    mods.stressReduction += subDef.effects.stressReduction ?? 0;
    mods.ccIncomeMult += subDef.effects.ccIncomeBonus ?? 0;
    mods.epGainMult += subDef.effects.epGainBonus ?? 0;
  }

  // Pass 1: Tick cooldowns and tally Power Generators first
  for (const eq of installed) {
    if (eq.cooldownRemaining > 0) {
      eq.cooldownRemaining = Math.max(0, eq.cooldownRemaining - dt);
    }
    const def = STORE_ITEM_MAP[eq.itemId];
    if (!def) continue;

    if (!eq.enabled) {
      eq.status = 'disabled';
      continue;
    }

    if ((def.effects.energyGenerated ?? 0) > 0) {
      // Condition affects generator output (min 30% when neglected)
      const condFactor = 0.3 + 0.7 * (eq.condition / 100);
      mods.energyProduced += (def.effects.energyGenerated ?? 0) * condFactor;
      eq.condition = sanitizeNumber(eq.condition - def.degradationPerSec * dt, 0, 100);
      eq.status = eq.condition < 25 ? 'maintenance' : 'operational';
    }
  }

  // Pass 2: Allocate power to consumers & compute diminishing returns per itemId
  const activeCountByItem: Record<string, number> = {};
  let remainingPower = mods.energyProduced;

  // Lighting day/night cycle brightness wave
  const cycleWave = lighting.dayNightCycle
    ? 0.55 + 0.45 * Math.sin(simTimeSec * 0.14)
    : 1.0;
  const effectiveBrightness = Math.max(0.25, Math.min(1.5, lighting.brightness * cycleWave));

  for (const eq of installed) {
    const def = STORE_ITEM_MAP[eq.itemId];
    if (!def || !eq.enabled) continue;

    const demand = def.energyDemand;
    if (demand > 0) {
      mods.energyConsumed += demand;
      if (remainingPower >= demand) {
        remainingPower -= demand;
      } else {
        eq.status = 'no_energy';
        continue;
      }
    }

    // Degrade condition slowly while active
    if (def.degradationPerSec > 0 && !(def.effects.energyGenerated ?? 0)) {
      eq.condition = sanitizeNumber(eq.condition - def.degradationPerSec * dt, 0, 100);
    }

    // Occasional minor fictional malfunction on complex automation when condition is low
    if (def.category === 'automation' && eq.condition < 20 && rng.next() < dt * 0.04) {
      eq.status = 'malfunctioning';
    } else if (eq.condition < 25 && def.maintenanceCostCC > 0) {
      eq.status = 'maintenance';
    } else {
      eq.status = 'operational';
    }

    // Diminishing returns for multiple copies of same item
    const stackIndex = activeCountByItem[eq.itemId] ?? 0;
    activeCountByItem[eq.itemId] = stackIndex + 1;
    const diminish = 1 / (1 + stackIndex * 0.38);
    const condEff = def.maintenanceCostCC > 0 ? 0.3 + 0.7 * (eq.condition / 100) : 1.0;
    const eff = diminish * condEff * (eq.status === 'malfunctioning' ? 0.25 : 1.0);

    const fx = def.effects;
    const lightMul = def.category === 'lighting' ? effectiveBrightness : 1.0;

    if (fx.oxygenBonus) {
      mods.oxygenBonus += fx.oxygenBonus * volumeScale * eff * lightMul;
    }
    if (fx.waterQualityBonus) {
      mods.waterQualityBonus += fx.waterQualityBonus * eff;
    }
    if (fx.tempDeltaC) {
      mods.tempDeltaC += fx.tempDeltaC * eff * lightMul;
    }
    if (fx.grassGrowthDelta) {
      mods.grassGrowthMult += fx.grassGrowthDelta * eff * lightMul;
    }
    if (fx.algaeGrowthDelta) {
      mods.algaeGrowthMult += fx.algaeGrowthDelta * eff * lightMul;
    }
    if (fx.researchSpeedBonus) {
      mods.researchSpeedMult += fx.researchSpeedBonus * eff;
    }
    if (fx.epGainBonus) {
      mods.epGainMult += fx.epGainBonus * eff;
    }
    if (fx.ccIncomeBonus) {
      mods.ccIncomeMult += fx.ccIncomeBonus * eff;
    }
    if (fx.stressReduction) {
      mods.stressReduction = Math.min(0.65, mods.stressReduction + fx.stressReduction * eff);
    }
    if (fx.catastropheShield) {
      mods.catastropheShield = Math.min(0.6, mods.catastropheShield + fx.catastropheShield * eff);
    }
    if (fx.automationKey && eq.status !== 'malfunctioning') {
      mods.hasAutomation.add(fx.automationKey);
    }

    // Active filtration / scrubbing (only emits secondary byproduct proportionally when running/processing!)
    let didProcess = true;
    if (fx.removesResource) {
      const target = resources[fx.removesResource.resourceId];
      if (target && target.amount > 0.05) {
        const want = fx.removesResource.ratePerSec * eff * dt;
        const removed = consumeResourceInternal(target, want);
        didProcess = removed > 0.001;
      } else {
        didProcess = false;
      }
    }

    // Secondary problem production ("Every solution creates another problem.")
    if (fx.producesResource && (didProcess || !fx.removesResource)) {
      const outDef = RESOURCE_MAP[fx.producesResource.resourceId];
      const outState = resources[fx.producesResource.resourceId];
      if (outDef && outState) {
        const cap = outDef.maxCapacity * tier.resourceCapacityMultiplier;
        addResourceInternal(outState, cap, fx.producesResource.ratePerSec * eff * lightMul * dt);
      }
    }

    if (eq.itemId === 'res_omniscience' && rng.next() < dt * 0.025) {
      mods.omniscienceQuipReady = true;
    }
  }

  mods.grassGrowthMult = Math.max(0.35, Math.min(3.5, mods.grassGrowthMult));
  mods.algaeGrowthMult = Math.max(0.4, Math.min(3.0, mods.algaeGrowthMult));
  return mods;
}
