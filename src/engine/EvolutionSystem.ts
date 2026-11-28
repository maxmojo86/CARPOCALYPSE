import {
  EraId,
  GameMode,
  ResearchProgress,
  ResourceState,
  TutorialState,
} from '../types/game';
import { SPECIES, SPECIES_MAP } from '../data/species';

export interface EvolutionUpdateResult {
  newlyAvailable: number[];
  completedSpeciesId: number | null;
  newEra: EraId | null;
  tutorialChanged: boolean;
}

/**
 * Evaluates problem thresholds, advances active research, unlocks eras,
 * and progresses the gentle Era I opening tutorial.
 */
export function stepEvolution(
  dt: number,
  era: EraId,
  mode: GameMode,
  resources: Record<string, ResourceState>,
  speciesUnlocked: Set<number>,
  speciesDiscovered: Set<number>,
  speciesPopulations: Record<number, number>,
  activeResearch: ResearchProgress | null,
  tutorial: TutorialState,
  fastResearchBonus: boolean,
  researchSpeedMult: number = 1.0
): EvolutionUpdateResult {
  const newlyAvailable: number[] = [];
  let completedSpeciesId: number | null = null;
  let newEra: EraId | null = null;
  let tutorialChanged = false;

  // 1. Check species discovery (problem threshold reached + predecessor unlocked)
  for (const spec of SPECIES) {
    if (speciesUnlocked.has(spec.id) || speciesDiscovered.has(spec.id)) continue;

    const predOk = spec.predecessorId === null || speciesUnlocked.has(spec.predecessorId);
    if (!predOk) continue;

    const resAmt = resources[spec.consumes]?.amount ?? 0;
    const threshold = mode === 'sandbox' ? 0 : spec.unlockProblemThreshold;
    if (resAmt >= threshold) {
      speciesDiscovered.add(spec.id);
      newlyAvailable.push(spec.id);
    }
  }

  // 2. Advance active research
  if (activeResearch) {
    const speedMult =
      (fastResearchBonus ? 2.0 : 1.0) *
      Math.max(0.5, researchSpeedMult) *
      (mode === 'sandbox' ? 10.0 : 1.0);
    activeResearch.progressSec += dt * speedMult;
    if (activeResearch.progressSec >= activeResearch.durationSec) {
      completedSpeciesId = activeResearch.speciesId;
      speciesUnlocked.add(completedSpeciesId);
      speciesDiscovered.add(completedSpeciesId);
    }
  }

  // 3. Determine highest Era based on unlocked species
  let highestEra: EraId = era;
  for (const id of speciesUnlocked) {
    const spec = SPECIES_MAP[id];
    if (spec && spec.era > highestEra) {
      highestEra = spec.era;
    }
  }
  if (highestEra > era) {
    newEra = highestEra;
  }

  // 4. Opening tutorial state machine (Classic & Apocalypse only)
  if (tutorial.active && !tutorial.completed && !tutorial.dismissed) {
    const grass = resources.aquatic_grass?.amount ?? 0;
    const algae = resources.algae?.amount ?? 0;
    const fleas = resources.water_fleas?.amount ?? 0;
    const sludge = resources.organic_sludge?.amount ?? 0;
    const sediment = resources.suspended_sediment?.amount ?? 0;

    const grassCarps = speciesPopulations[1] ?? 0;
    const silverCarps = speciesPopulations[2] ?? 0;
    const bigheadCarps = speciesPopulations[3] ?? 0;
    const commonCarps = speciesPopulations[4] ?? 0;

    const prevStep = tutorial.step;

    if (tutorial.step === 0 && grass >= 35) {
      tutorial.step = 1; // "There appears to be too much grass." -> free Grass Carp button
    } else if (tutorial.step === 1 && grassCarps >= 1) {
      tutorial.step = 2; // Watch Grass Carp eat & create algae
    } else if (tutorial.step === 2 && algae >= 8) {
      tutorial.step = 3; // "Excellent! Grass resolved... Unfortunately, algae!" -> Silver Carp unlocked
      speciesDiscovered.add(2);
      speciesUnlocked.add(2);
    } else if (tutorial.step === 3 && silverCarps >= 1) {
      tutorial.step = 4; // Watch Silver Carp clear algae & cause water fleas
    } else if (tutorial.step === 4 && fleas >= 7) {
      tutorial.step = 5; // Water fleas emerged -> Bighead Carp unlocked
      speciesDiscovered.add(3);
      speciesUnlocked.add(3);
    } else if (tutorial.step === 5 && bigheadCarps >= 1 && sludge >= 6) {
      tutorial.step = 6; // Sludge accumulated -> Common Carp unlocked
      speciesDiscovered.add(4);
      speciesUnlocked.add(4);
    } else if (tutorial.step === 6 && commonCarps >= 1 && sediment >= 6) {
      tutorial.step = 7; // "You are beginning to understand aquarium management." -> Reveal Evolution Lab & Vacuum Carp!
      speciesDiscovered.add(5);
    } else if (tutorial.step === 7 && (speciesUnlocked.has(5) || activeResearch?.speciesId === 5)) {
      tutorial.step = 8;
      tutorial.completed = true;
      tutorial.active = false;
    }

    if (tutorial.step !== prevStep) {
      tutorialChanged = true;
    }
  }

  return {
    newlyAvailable,
    completedSpeciesId,
    newEra,
    tutorialChanged,
  };
}

export function getAvailableResearchIds(
  speciesUnlocked: Set<number>,
  speciesDiscovered: Set<number>,
  resources: Record<string, ResourceState>,
  mode: GameMode
): number[] {
  const result: number[] = [];
  for (const spec of SPECIES) {
    if (speciesUnlocked.has(spec.id)) continue;
    const predOk = spec.predecessorId === null || speciesUnlocked.has(spec.predecessorId);
    if (!predOk) continue;
    const resAmt = resources[spec.consumes]?.amount ?? 0;
    if (speciesDiscovered.has(spec.id) || mode === 'sandbox' || resAmt >= spec.unlockProblemThreshold) {
      result.push(spec.id);
    }
  }
  return result;
}
