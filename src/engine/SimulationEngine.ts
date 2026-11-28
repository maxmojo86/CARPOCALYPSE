import {
  ActiveWorldEvent,
  AquariumTierDefinition,
  AutomationConfig,
  CarpAgent,
  ERA_INFO,
  EraId,
  GameMode,
  GameNotification,
  InspectionReport,
  InstalledEquipment,
  LightingSettings,
  MarketplaceState,
  PrestigeState,
  ResearchProgress,
  ResourceState,
  SaveSlotData,
  SimHistoryPoint,
  SimulationSettings,
  SimulationSnapshot,
  TankBounds,
  TutorialState,
  WorldResourceNode,
} from '../types/game';
import { RESOURCES, RESOURCE_MAP } from '../data/resources';
import { SPECIES, SPECIES_MAP } from '../data/species';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  AQUARIUM_TIERS,
  AQUARIUM_TIER_MAP,
  STORE_ITEM_MAP,
  getSpeciesBiomass,
} from '../data/store';
import { INSPECTION_AUTHORITIES, evaluateAquariumInspection } from '../data/inspections';
import { SeededRNG } from './SeededRNG';
import { SpatialHash } from './SpatialHash';
import { createTankBounds, stepCarpPhysics } from './PhysicsSystem';
import {
  addResourceInternal,
  consumeResourceInternal,
  createInitialResources,
  sanitizeNumber,
  stepResources,
} from './ResourceSystem';
import { createInitialEconomy, stepEconomy } from './EconomySystem';
import { stepCarpBehavior } from './CarpBehaviorSystem';
import { getAvailableResearchIds, stepEvolution } from './EvolutionSystem';
import { EventSystem } from './EventSystem';
import {
  createDefaultAutomation,
  createDefaultLighting,
  stepEquipmentSystem,
} from './EquipmentSystem';

export interface SimSoundEvent {
  type:
    | 'splash'
    | 'bite'
    | 'discover'
    | 'research_done'
    | 'achievement'
    | 'event_alert'
    | 'burp'
    | 'glitch'
    | 'era_up'
    | 'reset';
  speciesId?: number;
}

export interface SimParticleEvent {
  type: 'bite' | 'excrete' | 'bubble' | 'reproduce' | 'glow' | 'dig';
  x: number;
  y: number;
  color: string;
  speciesId: number;
}

const FIXED_DT = 1 / 30;
const DAY_LENGTH_SEC = 18;
const MAX_VISUAL_CARPS = 110;

const FLOATING_BUG_LABELS = [
  'ERR_CARP_UNDEFINED',
  'NullFishException',
  'NaN_GRAVEL_INDEX',
  '404_WATER_NOT_FOUND',
  'StackOverflow:Fins',
  'WARN_REALITY_LEAK',
];

const MARKET_HEADLINES = [
  'Local hobbyists report brisk demand for ornamental freshwater carps.',
  'Algae-clearing Silver Carps trending among backyard pond enthusiasts.',
  'Aquatic real-estate developers buying Brick Carps in bulk.',
  'Undersea economists debate whether carp supply drives flake inflation.',
  'Kaiju collectors seeking licensed specimens with intact glass warranties.',
  'Interdimensional brokers confirm strong liquidity in timeline-adjacent carps.',
];

const OMNISCIENCE_QUIPS = [
  'Omniscience Machine Alert: Grass Carp #1 is considering a career in philosophy.',
  'Omniscience Machine Alert: Exactly 42% of your bubbles are slightly behind schedule.',
  'Omniscience Machine Alert: Someone in another timeline just bought a second sponge filter.',
  'Omniscience Machine Alert: Water quality is fine; existential quality is pending review.',
];

export function createDefaultSettings(): SimulationSettings {
  return {
    musicVolume: 0.45,
    ambienceVolume: 0.5,
    sfxVolume: 0.65,
    muted: false,
    graphicsQuality: 'high',
    particleLimit: 260,
    sandboxImmortal: false,
    showDebugPanel: false,
  };
}

export function createInitialPrestige(): PrestigeState {
  return {
    universeNumber: 1,
    totalResets: 0,
    permanentCarpediaIds: [1],
    unlockedAchievements: [],
    activeBonuses: [],
    lifetimeConsumedAllUniverses: 0,
    lifetimeEpAllUniverses: 0,
  };
}

export function createInitialMarketplace(): MarketplaceState {
  return {
    speciesDemand: {},
    resourceDemand: {},
    lastHeadline: MARKET_HEADLINES[0],
    totalSalesCC: 0,
    totalCarpsSold: 0,
  };
}

export class SimulationEngine {
  public rng: SeededRNG;
  public mode: GameMode = 'classic';
  public era: EraId = 1;
  public day: number = 1;
  public simTimeSec: number = 0;
  public speed: number = 1;
  public paused: boolean = false;
  public evolutionPoints: number = 25;

  // Store, Currency, Expansion & Equipment State
  public carpCoins: number = 180;
  public ccIncomePerSec: number = 0;
  public aquariumTier: number = 1;
  public aggregatedBySpecies: Record<number, number> = {};
  public ownedInventory: Record<string, number> = { sub_gravel: 1 };
  public installedEquipment: InstalledEquipment[] = [];
  public activeSubstrateId: string = 'sub_gravel';
  public lighting: LightingSettings = createDefaultLighting();
  public automation: AutomationConfig = createDefaultAutomation();
  public marketplace: MarketplaceState = createInitialMarketplace();
  public passedInspections: string[] = [];
  public inspectionHistory: InspectionReport[] = [];
  public inspectionCooldownSec: number = 0;
  public expansionBannerTier: number | null = null;
  public expansionBannerTimer: number = 0;

  public energyProduced: number = 15;
  public energyConsumed: number = 0;

  public resources: Record<string, ResourceState> = createInitialResources();
  public carps: CarpAgent[] = [];
  public nodes: WorldResourceNode[] = [];
  public activeEvents: ActiveWorldEvent[] = [];
  public eventHistory: ActiveWorldEvent[] = [];
  public notifications: GameNotification[] = [];

  public speciesUnlocked: Set<number> = new Set([1]);
  public speciesDiscovered: Set<number> = new Set([1]);
  public discoveryDays: Record<number, number> = { 1: 1 };
  public activeResearch: ResearchProgress | null = null;
  public achievements: Set<string> = new Set();

  public waterQuality: number = 96;
  public oxygen: number = 94;
  public stability: number = 95;
  public realityStability: number = 100;
  public planetaryTempC: number = 23.5;

  public economy = createInitialEconomy();
  public tutorial: TutorialState = {
    active: true,
    step: 0,
    completed: false,
    dismissed: false,
  };
  public prestige: PrestigeState = createInitialPrestige();
  public settings: SimulationSettings = createDefaultSettings();
  public history: SimHistoryPoint[] = [];

  public selectedCarpId: number | null = null;

  private eventSystem = new EventSystem();
  private carpHash = new SpatialHash<CarpAgent>(120);
  private nodeHash = new SpatialHash<WorldResourceNode>(120);
  private nodesById = new Map<number, WorldResourceNode>();
  private nodesByResource = new Map<string, WorldResourceNode[]>();
  private carpScratch: CarpAgent[] = [];
  private nodeScratch: WorldResourceNode[] = [];
  private prevResourceAmounts: Record<string, number> = {};

  private nextEntityId: number = 1;
  private nextNotifId: number = 1;
  private nextInspectionId: number = 1;
  private accumulator: number = 0;
  private historySampleTimer: number = 0;
  private nodeSyncTimer: number = 0;
  private diversityBonusTimer: number = 0;
  private incomeTickTimer: number = 0;
  private automationTimer: number = 0;
  private aggSimTimer: number = 0;
  private feedCcEarnedThisSec: number = 0;
  private lastEpGainMult: number = 1;
  private lastCcIncomeMult: number = 1;
  private lastCatastropheShield: number = 0;
  private lastTickMs: number = 0;
  private currentFps: number = 60;
  private currentParticleCount: number = 0;

  public onSound?: (event: SimSoundEvent) => void;
  public onParticle?: (event: SimParticleEvent) => void;
  public onRequestUniverseReset?: () => void;

  constructor(seed: number = 20261128) {
    this.rng = new SeededRNG(seed);
    this.startNewGame('classic', false);
  }

  public getCurrentTier(): AquariumTierDefinition {
    return AQUARIUM_TIER_MAP[this.aquariumTier] ?? AQUARIUM_TIERS[0];
  }

  public getTankBounds(): TankBounds {
    const tier = this.getCurrentTier();
    return createTankBounds(tier.tankWidth, tier.tankHeight);
  }

  public getIndividualPopulation(): number {
    return this.carps.length;
  }

  public getAggregatedPopulation(): number {
    let total = 0;
    for (const val of Object.values(this.aggregatedBySpecies)) {
      if (Number.isFinite(val) && val > 0) total += Math.floor(val);
    }
    return total;
  }

  public getTotalPopulation(): number {
    return this.carps.length + this.getAggregatedPopulation();
  }

  public getSpeciesPopulations(): Record<number, number> {
    const map: Record<number, number> = {};
    for (let i = 0; i < this.carps.length; i++) {
      const spId = this.carps[i].speciesId;
      map[spId] = (map[spId] ?? 0) + 1;
    }
    for (const [k, v] of Object.entries(this.aggregatedBySpecies)) {
      const count = Math.floor(v);
      if (count > 0) {
        const spId = Number(k);
        map[spId] = (map[spId] ?? 0) + count;
      }
    }
    return map;
  }

  public getCurrentBiomass(): number {
    let biomass = 0;
    for (let i = 0; i < this.carps.length; i++) {
      biomass += getSpeciesBiomass(this.carps[i].speciesId);
    }
    for (const [k, v] of Object.entries(this.aggregatedBySpecies)) {
      const count = Math.floor(v);
      if (count > 0) {
        biomass += count * getSpeciesBiomass(Number(k));
      }
    }
    return Number(biomass.toFixed(1));
  }

  public getOvercrowdingSeverity(): number {
    const tier = this.getCurrentTier();
    const popRatio = this.getTotalPopulation() / Math.max(1, tier.maxPopulation);
    const bioRatio = this.getCurrentBiomass() / Math.max(1, tier.maxBiomass);
    const worst = Math.max(popRatio, bioRatio);
    if (worst <= 1.0) return 0;
    return sanitizeNumber((worst - 1.0) * 1.6, 0, 1);
  }

  public getSlotCounts(): {
    equipmentSlotsUsed: number;
    equipmentSlotsMax: number;
    decorationSlotsUsed: number;
    decorationSlotsMax: number;
  } {
    const tier = this.getCurrentTier();
    let eqUsed = 0;
    let decUsed = 0;
    for (const eq of this.installedEquipment) {
      const def = STORE_ITEM_MAP[eq.itemId];
      if (!def) continue;
      if (def.isDecoration) decUsed++;
      else eqUsed++;
    }
    return {
      equipmentSlotsUsed: eqUsed,
      equipmentSlotsMax: tier.equipmentSlots,
      decorationSlotsUsed: decUsed,
      decorationSlotsMax: tier.decorationSlots,
    };
  }

  public startNewGame(mode: GameMode, preservePrestige: boolean = false): void {
    const savedPrestige = preservePrestige ? { ...this.prestige } : createInitialPrestige();
    const savedSettings = { ...this.settings };

    this.mode = mode;
    this.era = 1;
    this.day = 1;
    this.simTimeSec = 0;
    this.speed = 1;
    this.paused = false;
    this.accumulator = 0;
    this.historySampleTimer = 0;
    this.nodeSyncTimer = 0;
    this.diversityBonusTimer = 0;
    this.incomeTickTimer = 0;
    this.automationTimer = 0;
    this.aggSimTimer = 0;
    this.feedCcEarnedThisSec = 0;

    // Reset Store & Expansion state
    this.aquariumTier = 1;
    this.aggregatedBySpecies = {};
    this.ownedInventory = { sub_gravel: 1 };
    this.installedEquipment = [];
    this.activeSubstrateId = 'sub_gravel';
    this.lighting = createDefaultLighting();
    this.automation = createDefaultAutomation();
    this.marketplace = createInitialMarketplace();
    this.passedInspections = [];
    this.inspectionHistory = [];
    this.inspectionCooldownSec = 0;
    this.expansionBannerTier = null;
    this.expansionBannerTimer = 0;
    this.energyProduced = 15;
    this.energyConsumed = 0;
    this.ccIncomePerSec = 0;
    this.lastEpGainMult = 1;
    this.lastCcIncomeMult = 1;
    this.lastCatastropheShield = 0;

    this.resources = createInitialResources();
    this.prevResourceAmounts = {};
    for (const def of RESOURCES) {
      this.prevResourceAmounts[def.id] = this.resources[def.id].amount;
    }

    this.carps = [];
    this.nodes = [];
    this.activeEvents = [];
    this.eventHistory = [];
    this.notifications = [];
    this.history = [];
    this.activeResearch = null;
    this.selectedCarpId = null;
    this.eventSystem.reset();
    this.economy = createInitialEconomy();

    this.waterQuality = 96;
    this.oxygen = 94;
    this.stability = 95;
    this.realityStability = 100;
    this.planetaryTempC = 23.5;

    this.prestige = savedPrestige;
    this.settings = savedSettings;
    this.achievements = new Set(savedPrestige.unlockedAchievements);

    const starterBonus = this.prestige.activeBonuses.includes('starter_grant') ? 150 : 0;

    if (mode === 'sandbox') {
      this.evolutionPoints = 999999;
      this.carpCoins = 999999999;
      this.speciesUnlocked = new Set(SPECIES.map((s) => s.id));
      this.speciesDiscovered = new Set(SPECIES.map((s) => s.id));
      this.discoveryDays = Object.fromEntries(SPECIES.map((s) => [s.id, 1]));
      this.tutorial = { active: false, step: 8, completed: true, dismissed: true };
      this.settings.sandboxImmortal = false;
      this.pushNotification(
        'Sandbox Aquarium Ready',
        'All 50 species, 12 aquarium tiers, and store equipment are available to test.',
        'info'
      );
    } else if (mode === 'endless') {
      this.evolutionPoints = 120 + starterBonus;
      this.carpCoins = 420 + starterBonus * 2;
      this.speciesUnlocked = new Set([1, 2, 3, 4]);
      this.speciesDiscovered = new Set([1, 2, 3, 4, 5]);
      this.discoveryDays = { 1: 1, 2: 1, 3: 1, 4: 1 };
      this.tutorial = { active: false, step: 8, completed: true, dismissed: true };
      this.spawnCarp(1, true);
      this.spawnCarp(1, true);
      this.pushNotification(
        'Endless Aquarium Opened',
        'Natural ecology is active. Expand your tank and maintain equilibrium.',
        'info'
      );
    } else {
      this.evolutionPoints = (mode === 'apocalypse' ? 20 : 25) + starterBonus;
      this.carpCoins = (mode === 'apocalypse' ? 240 : 180) + starterBonus * 2;
      this.speciesUnlocked = new Set([1]);
      this.speciesDiscovered = new Set([1]);
      this.discoveryDays = { 1: 1 };
      this.tutorial = {
        active: !preservePrestige && mode === 'classic',
        step: 0,
        completed: preservePrestige || mode === 'apocalypse',
        dismissed: preservePrestige || mode === 'apocalypse',
      };
      if (preservePrestige) {
        this.resources.aquatic_grass.amount = 34;
        this.spawnCarp(1, true);
        this.pushNotification(
          `Universe #${this.prestige.universeNumber} Initialized`,
          'In the beginning, there was grass. Again.',
          'info'
        );
      } else if (mode === 'apocalypse') {
        this.resources.aquatic_grass.amount = 45;
        this.spawnCarp(1, true);
        this.pushNotification(
          'Apocalypse Mode Active',
          'Ecological emergencies escalate rapidly. Visit the Store for filtration and defenses.',
          'warning'
        );
      } else {
        this.pushNotification(
          'Welcome to Your New Aquarium',
          'A quiet freshwater starter tank with a pleasant patch of aquatic grass.',
          'info'
        );
      }
    }

    this.syncPhysicalNodes();
    this.recordHistoryPoint();
  }

  public setTelemetry(fps: number, particleCount: number): void {
    this.currentFps = fps;
    this.currentParticleCount = particleCount;
  }

  public advanceWallTime(deltaSeconds: number): void {
    if (this.paused || this.speed <= 0) return;

    const clampedWall = Math.min(0.1, Math.max(0, deltaSeconds));
    const simDelta = clampedWall * this.speed;
    this.accumulator += simDelta;

    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    let steps = 0;
    const maxSteps = Math.max(12, Math.ceil(this.speed * 4));
    while (this.accumulator >= FIXED_DT && steps < maxSteps) {
      this.fixedStep(FIXED_DT);
      this.accumulator -= FIXED_DT;
      steps++;
    }
    if (steps >= maxSteps) {
      this.accumulator = 0;
    }
    if (typeof performance !== 'undefined') {
      const elapsed = performance.now() - t0;
      this.lastTickMs = this.lastTickMs * 0.85 + elapsed * 0.15;
    }
  }

  public stepFixedSteps(numSteps: number): void {
    for (let i = 0; i < numSteps; i++) {
      this.fixedStep(FIXED_DT);
    }
  }

  private fixedStep(dt: number): void {
    this.simTimeSec += dt;
    this.day = 1 + this.simTimeSec / DAY_LENGTH_SEC;

    if (this.inspectionCooldownSec > 0) {
      this.inspectionCooldownSec = Math.max(0, this.inspectionCooldownSec - dt);
    }
    if (this.expansionBannerTimer > 0) {
      this.expansionBannerTimer = Math.max(0, this.expansionBannerTimer - dt);
      if (this.expansionBannerTimer <= 0) {
        this.expansionBannerTier = null;
      }
    }

    const tier = this.getCurrentTier();
    const bounds = this.getTankBounds();
    const overcrowdingSeverity = this.getOvercrowdingSeverity();

    // 1. Step installed equipment, energy budget, degradation & filtration
    const eqMods = stepEquipmentSystem(
      dt,
      this.simTimeSec,
      tier,
      this.installedEquipment,
      this.activeSubstrateId,
      this.lighting,
      this.resources,
      this.rng
    );
    this.energyProduced = Math.round(eqMods.energyProduced);
    this.energyConsumed = Math.round(eqMods.energyConsumed);
    this.lastEpGainMult = eqMods.epGainMult;
    this.lastCcIncomeMult = eqMods.ccIncomeMult;
    this.lastCatastropheShield = eqMods.catastropheShield;

    if (eqMods.omniscienceQuipReady) {
      this.pushNotification(
        'Omniscience Machine',
        this.rng.pick(OMNISCIENCE_QUIPS),
        'info'
      );
    }

    // 2. Rebuild spatial hashes & population counts
    this.carpHash.clear();
    const speciesPopulations = this.getSpeciesPopulations();
    for (let i = 0; i < this.carps.length; i++) {
      this.carpHash.insert(this.carps[i]);
    }

    this.nodeHash.clear();
    this.nodesById.clear();
    this.nodesByResource.clear();
    const blackHoleNodes: WorldResourceNode[] = [];

    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      n.phase += dt * 1.8;
      if (n.vx !== 0 || n.vy !== 0) {
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        if (n.x < bounds.marginX + 20 || n.x > bounds.width - bounds.marginX - 20) n.vx *= -1;
        if (n.y < bounds.waterTop + 24 || n.y > bounds.substrateY - 24) n.vy *= -1;
      }

      this.nodeHash.insert(n);
      this.nodesById.set(n.id, n);
      let list = this.nodesByResource.get(n.resourceId);
      if (!list) {
        list = [];
        this.nodesByResource.set(n.resourceId, list);
      }
      list.push(n);
      if (n.resourceId === 'black_holes') {
        blackHoleNodes.push(n);
      }
    }

    // 3. Step dynamic world events (mitigated by catastropheShield)
    const eventResult = this.eventSystem.step(
      dt,
      this.era,
      this.day,
      this.mode,
      this.tutorial.active,
      this.resources,
      this.activeEvents,
      this.eventHistory,
      this.rng,
      eqMods.catastropheShield,
      tier.resourceCapacityMultiplier
    );

    if (eventResult.triggeredEvent) {
      this.pushNotification(
        eventResult.triggeredEvent.title,
        eventResult.triggeredEvent.description,
        eventResult.triggeredEvent.severity === 'crisis' ? 'crisis' : 'warning'
      );
      this.onSound?.({ type: 'event_alert' });

      if (
        eventResult.triggeredEvent.eventId === 'hyperinflation' ||
        eventResult.triggeredEvent.eventId === 'stock_crash'
      ) {
        this.unlockAchievement('too_big_to_fail');
      }
    }

    for (const res of eventResult.resolvedEvents) {
      this.grantEP(res.epReward);
      const ccBonus = Math.round(res.epReward * 4.5 * Math.pow(1.6, this.era - 1));
      this.grantCC(ccBonus);
      this.pushNotification(
        `Resolved: ${res.event.title}`,
        `Aquarium weathered the incident. +${res.epReward} EP & +${ccBonus.toLocaleString()} CC.`,
        'success'
      );
    }

    // 4. Step ecological resources with tier capacities, equipment & overcrowding
    const goldenGlass = this.prestige.activeBonuses.includes('golden_glass');
    const resResult = stepResources(
      this.resources,
      dt,
      this.mode,
      eventResult.activeMultipliers,
      goldenGlass,
      this.prevResourceAmounts,
      {
        capacityMultiplier: tier.resourceCapacityMultiplier,
        grassGrowthMult: eqMods.grassGrowthMult,
        algaeGrowthMult: eqMods.algaeGrowthMult,
        oxygenBonus: eqMods.oxygenBonus,
        waterQualityBonus: eqMods.waterQualityBonus,
        tempDeltaC: eqMods.tempDeltaC,
        overcrowdingSeverity,
        stressReduction: eqMods.stressReduction,
      }
    );

    this.waterQuality = resResult.waterQuality;
    this.oxygen = resResult.oxygen;
    this.stability = resResult.stability;
    this.realityStability = resResult.realityStability;
    this.planetaryTempC = resResult.planetaryTempC;

    for (const resId of resResult.newlyDiscovered) {
      const def = RESOURCE_MAP[resId];
      if (!def) continue;
      this.grantEP(8 + def.era * 10);
      this.grantCC(Math.round(35 * Math.pow(2.4, def.era - 1)));
      this.handleResourceDiscoveryMessage(resId);
    }

    // 5. Step macroeconomic metrics
    stepEconomy(
      this.economy,
      this.resources,
      this.getTotalPopulation(),
      this.waterQuality,
      dt
    );

    // 6. Step autonomous individual carp behavior & physics
    const physCtx = {
      timeSec: this.simTimeSec,
      gravityInstability: this.resources.gravitational_instability?.amount ?? 0,
      blackHoleNodes,
      carpHash: this.carpHash,
      bounds,
    };

    const newborns: CarpAgent[] = [];
    const currentBiomass = this.getCurrentBiomass();
    const totalPopNow = this.getTotalPopulation();
    const canReproduceGlobal =
      totalPopNow < tier.maxPopulation &&
      currentBiomass < tier.maxBiomass * 1.05 &&
      !eqMods.hasAutomation.has('breeding_controller');
    const maxPerSpecies = Math.max(12, Math.floor(tier.maxPopulation * 0.45));
    const feedCcCapPerSec = Math.max(18, tier.tier * 32 * Math.pow(2.4, this.era - 1));

    for (let i = this.carps.length - 1; i >= 0; i--) {
      const carp = this.carps[i];
      const alive = stepCarpBehavior(carp, {
        dt,
        dayLengthSec: DAY_LENGTH_SEC,
        immortal: this.mode === 'sandbox' && this.settings.sandboxImmortal,
        waterQuality: this.waterQuality,
        resources: this.resources,
        nodeHash: this.nodeHash,
        nodesById: this.nodesById,
        nodesByResource: this.nodesByResource,
        speciesPopulations,
        maxPerSpecies,
        totalCarps: totalPopNow + newborns.length,
        maxTotalCarps: tier.maxPopulation,
        bounds,
        overcrowdingSeverity,
        stressReduction: eqMods.stressReduction,
        canReproduce: canReproduceGlobal,
        resourceCapacityMultiplier: tier.resourceCapacityMultiplier,
        rng: this.rng,
        nodeScratch: this.nodeScratch,
        callbacks: {
          onSpawnParticle: (type, x, y, color, speciesId) => {
            this.onParticle?.({ type, x, y, color, speciesId });
          },
          onFeedSuccess: (c, consumed, speciesEra) => {
            const eraScale = Math.pow(2.25, speciesEra - 1);
            const epGain = Math.max(0.8, consumed * 0.48 * eraScale) * this.lastEpGainMult;
            this.grantEP(epGain);
            this.prestige.lifetimeConsumedAllUniverses += consumed;

            // Capped anti-exploit feeding CarpCoin reward
            const crowdEff = Math.max(0.25, 1 - overcrowdingSeverity * 0.6);
            const rawCc = consumed * 1.45 * Math.pow(2.15, speciesEra - 1) * this.lastCcIncomeMult * crowdEff;
            const remainingBudget = Math.max(0, feedCcCapPerSec - this.feedCcEarnedThisSec);
            const actualCc = Math.min(rawCc, remainingBudget);
            if (actualCc > 0.05) {
              this.feedCcEarnedThisSec += actualCc;
              this.grantCC(actualCc);
            }

            if (c.speciesId === 28) {
              this.onSound?.({ type: 'burp', speciesId: 28 });
            } else if (c.speciesId >= 44 && c.speciesId <= 47) {
              this.onSound?.({ type: 'glitch', speciesId: c.speciesId });
            } else if (this.rng.next() < 0.35) {
              this.onSound?.({ type: 'bite', speciesId: c.speciesId });
            }
          },
          onReproduce: (parent) => {
            if (this.carps.length + newborns.length < MAX_VISUAL_CARPS) {
              const child = this.createCarpEntity(
                parent.speciesId,
                parent.x + this.rng.range(-24, 24),
                parent.y + this.rng.range(-16, 16)
              );
              newborns.push(child);
            } else {
              // Seamlessly spill reproduction into statistical aggregated population for large tanks
              this.aggregatedBySpecies[parent.speciesId] =
                (this.aggregatedBySpecies[parent.speciesId] ?? 0) + 1;
            }
            speciesPopulations[parent.speciesId] = (speciesPopulations[parent.speciesId] ?? 0) + 1;
            if (parent.speciesId === 28) {
              this.unlockAchievement('nuclear_family');
              this.pushNotification(
                'Atomic Reproduction Alert',
                'Your Atomic Bomb Carp has reproduced. Please remain calm.',
                'warning'
              );
            }
          },
          onCarpDied: (dead) => {
            if (this.selectedCarpId === dead.id) {
              this.selectedCarpId = null;
            }
          },
        },
      });

      if (!alive) {
        this.carps.splice(i, 1);
      } else {
        stepCarpPhysics(carp, dt, physCtx, this.carpScratch);
      }
    }

    for (const nb of newborns) {
      this.carps.push(nb);
    }

    // 7. Statistical simulation for large aggregated populations (Tier 4..12)
    this.aggSimTimer += dt;
    if (this.aggSimTimer >= 0.5) {
      this.stepAggregatedPopulations(this.aggSimTimer, tier, overcrowdingSeverity, eqMods.hasAutomation.has('breeding_controller'));
      this.aggSimTimer = 0;
    }

    // 8. Passive CarpCoin stewardship income, upkeep & market demand recovery (1.0s cadence)
    this.incomeTickTimer += dt;
    if (this.incomeTickTimer >= 1.0) {
      this.stepCarpCoinIncomeAndMarket(this.incomeTickTimer, tier, speciesPopulations, overcrowdingSeverity);
      this.incomeTickTimer = 0;
      this.feedCcEarnedThisSec = 0;
    }

    // 9. Configurable Automation Rules runner (1.5s cadence)
    this.automationTimer += dt;
    if (this.automationTimer >= 1.5) {
      this.stepAutomationRules(eqMods.hasAutomation, speciesPopulations, tier);
      this.automationTimer = 0;
    }

    // 10. Ecosystem diversity EP trickle
    this.diversityBonusTimer += dt;
    if (this.diversityBonusTimer >= 3.0) {
      this.diversityBonusTimer = 0;
      const activeSpeciesCount = Object.values(speciesPopulations).filter((n) => n > 0).length;
      if (activeSpeciesCount >= 2 && this.stability >= 55) {
        const eraMult = Math.pow(2.1, this.era - 1);
        this.grantEP(activeSpeciesCount * 0.85 * eraMult * this.lastEpGainMult);
      }
    }

    // 11. Evolution, research & tutorial progression
    const fastResearch = this.prestige.activeBonuses.includes('fast_research');
    const evoResult = stepEvolution(
      dt,
      this.era,
      this.mode,
      this.resources,
      this.speciesUnlocked,
      this.speciesDiscovered,
      speciesPopulations,
      this.activeResearch,
      this.tutorial,
      fastResearch,
      eqMods.researchSpeedMult
    );

    for (const spId of evoResult.newlyAvailable) {
      const spec = SPECIES_MAP[spId];
      if (!spec) continue;
      const resDef = RESOURCE_MAP[spec.consumes];
      this.pushNotification(
        `Adaptation Discovered: ${spec.name}`,
        `Elevated ${resDef?.name ?? spec.consumes} detected. Research ${spec.name} in the Evolution Lab.`,
        'info'
      );
      this.onSound?.({ type: 'discover', speciesId: spId });
    }

    if (evoResult.completedSpeciesId !== null) {
      const spId = evoResult.completedSpeciesId;
      const spec = SPECIES_MAP[spId];
      this.activeResearch = null;
      this.discoveryDays[spId] = Math.floor(this.day);
      if (!this.prestige.permanentCarpediaIds.includes(spId)) {
        this.prestige.permanentCarpediaIds.push(spId);
      }
      const epBonus = 15 * Math.pow(2.0, (spec?.era ?? 1) - 1);
      const ccBonus = Math.round(120 * Math.pow(2.9, (spec?.era ?? 1) - 1));
      this.grantEP(epBonus);
      this.grantCC(ccBonus);
      this.pushNotification(
        `Species Unlocked: ${spec?.name ?? 'Carp'}`,
        `${spec?.name} is ready! Research grant: +${ccBonus.toLocaleString()} CC.`,
        'success'
      );
      this.onSound?.({ type: 'research_done', speciesId: spId });
    }

    if (evoResult.newEra !== null) {
      this.era = evoResult.newEra;
      const info = ERA_INFO[this.era];
      this.marketplace.lastHeadline =
        MARKET_HEADLINES[Math.min(MARKET_HEADLINES.length - 1, this.era - 1)];
      this.pushNotification(
        `Era ${info.roman} — ${info.name}`,
        `${info.subtitle} New stock has arrived in the Aquarium Store!`,
        'success'
      );
      this.onSound?.({ type: 'era_up' });
    }

    // 12. Sync physical nodes & history
    this.nodeSyncTimer += dt;
    if (this.nodeSyncTimer >= 0.45) {
      this.nodeSyncTimer = 0;
      this.syncPhysicalNodes();
    }

    this.historySampleTimer += dt;
    if (this.historySampleTimer >= 2.5) {
      this.historySampleTimer = 0;
      this.recordHistoryPoint();
      this.checkAchievements(speciesPopulations);
    }
  }

  /**
   * Statistically simulates carps beyond MAX_VISUAL_CARPS so aquariums up to 100,000 carps
   * run smoothly with authentic ecological inputs, outputs, and reproduction.
   */
  private stepAggregatedPopulations(
    dt: number,
    tier: AquariumTierDefinition,
    overcrowdingSeverity: number,
    breedingPaused: boolean
  ): void {
    const capMult = tier.resourceCapacityMultiplier;
    const totalPop = this.getTotalPopulation();
    const totalBio = this.getCurrentBiomass();

    for (const [k, rawCount] of Object.entries(this.aggregatedBySpecies)) {
      const count = Math.floor(rawCount);
      if (count <= 0) {
        delete this.aggregatedBySpecies[Number(k)];
        continue;
      }
      const spId = Number(k);
      const spec = SPECIES_MAP[spId];
      if (!spec) continue;

      const inState = this.resources[spec.consumes];
      const outDef = RESOURCE_MAP[spec.produces];
      const outState = this.resources[spec.produces];
      const effScale = Math.min(count, 16 + Math.log2(1 + count) * 10);

      let fedRatio = 0;
      if (inState && inState.amount > 0.5) {
        const want = Math.min(inState.amount * 0.25, spec.feedingRate * 0.08 * effScale * dt);
        const consumed = consumeResourceInternal(inState, want);
        if (consumed > 0 && outDef && outState) {
          addResourceInternal(outState, outDef.maxCapacity * capMult, consumed * spec.conversionRatio);
          if (spec.secondaryProduces) {
            const secDef = RESOURCE_MAP[spec.secondaryProduces.resourceId];
            const secState = this.resources[spec.secondaryProduces.resourceId];
            if (secDef && secState) {
              addResourceInternal(
                secState,
                secDef.maxCapacity * capMult,
                consumed * spec.secondaryProduces.ratio
              );
            }
          }
          fedRatio = Math.min(1, consumed / Math.max(0.01, want));
          const epGain = Math.min(18, consumed * 0.22 * Math.pow(2.0, spec.era - 1)) * this.lastEpGainMult;
          this.grantEP(epGain);
        }
      }

      // Statistical reproduction if well fed and under capacity
      if (
        !breedingPaused &&
        fedRatio > 0.4 &&
        overcrowdingSeverity <= 0.01 &&
        totalPop < tier.maxPopulation &&
        totalBio < tier.maxBiomass
      ) {
        const growthChance = Math.min(0.4, 0.02 * Math.log2(1 + count)) * dt;
        if (this.rng.next() < growthChance) {
          const addCount = Math.min(
            Math.max(1, Math.floor(count * 0.015)),
            tier.maxPopulation - totalPop
          );
          if (addCount > 0) {
            this.aggregatedBySpecies[spId] = count + addCount;
          }
        }
      }
    }
  }

  private stepCarpCoinIncomeAndMarket(
    dt: number,
    tier: AquariumTierDefinition,
    speciesPopulations: Record<number, number>,
    overcrowdingSeverity: number
  ): void {
    const totalPop = this.getTotalPopulation();
    const activeSpecies = Object.values(speciesPopulations).filter((n) => n > 0).length;

    // Healthy population stewardship + diversity + stability + tier scale
    const popFactor = Math.min(totalPop, 45) + Math.sqrt(Math.max(0, totalPop - 45)) * 6;
    const stabilityFactor = Math.max(0.2, this.stability / 100);
    const crowdPenalty = Math.max(0.25, 1 - overcrowdingSeverity * 0.65);
    const eraScale = Math.pow(2.65, this.era - 1);
    const tierScale = Math.pow(1.48, tier.tier - 1);

    const grossPerSec =
      totalPop > 0
        ? (3.2 + popFactor * 0.85 + activeSpecies * 2.4) *
          stabilityFactor *
          crowdPenalty *
          eraScale *
          tierScale *
          this.lastCcIncomeMult
        : 0;

    const upkeepPerSec = this.mode === 'sandbox' ? 0 : tier.maintenancePerDayCC / DAY_LENGTH_SEC;
    const netPerSec = grossPerSec - upkeepPerSec;
    this.ccIncomePerSec = Number(netPerSec.toFixed(1));

    if (this.mode !== 'sandbox') {
      this.carpCoins = sanitizeNumber(this.carpCoins + netPerSec * dt, 0, 1e14);
    }

    // Slowly normalize market supply/demand multipliers toward 1.0
    for (const k of Object.keys(this.marketplace.speciesDemand)) {
      const id = Number(k);
      const cur = this.marketplace.speciesDemand[id];
      const next = cur + (1.0 - cur) * 0.03 * dt;
      if (Math.abs(next - 1.0) < 0.005) {
        delete this.marketplace.speciesDemand[id];
      } else {
        this.marketplace.speciesDemand[id] = Number(next.toFixed(3));
      }
    }
    for (const k of Object.keys(this.marketplace.resourceDemand)) {
      const cur = this.marketplace.resourceDemand[k];
      const next = cur + (1.0 - cur) * 0.035 * dt;
      if (Math.abs(next - 1.0) < 0.005) {
        delete this.marketplace.resourceDemand[k];
      } else {
        this.marketplace.resourceDemand[k] = Number(next.toFixed(3));
      }
    }
  }

  private stepAutomationRules(
    hasAuto: Set<string>,
    speciesPopulations: Record<number, number>,
    tier: AquariumTierDefinition
  ): void {
    const hasUniversal = hasAuto.has('universal_ai');

    // 1. Auto Feeder & Grass Carp restock
    if (hasAuto.has('feeder') || hasUniversal) {
      if ((this.resources.aquatic_grass?.amount ?? 0) < 18) {
        addResourceInternal(
          this.resources.aquatic_grass,
          RESOURCE_MAP.aquatic_grass.maxCapacity * tier.resourceCapacityMultiplier,
          8
        );
      }
      const grassPop = speciesPopulations[1] ?? 0;
      if (
        grassPop < this.automation.minGrassCarps &&
        this.getTotalPopulation() < tier.maxPopulation &&
        this.evolutionPoints >= SPECIES_MAP[1].costEP
      ) {
        this.spawnCarp(1, false);
      }
    }

    // 2. Water Sensor: auto-enable filters & chillers when thresholds crossed
    if (hasAuto.has('water_sensor') || hasUniversal) {
      const sed = this.resources.suspended_sediment?.amount ?? 0;
      if (sed >= this.automation.autoFilterTurbidityThreshold) {
        for (const eq of this.installedEquipment) {
          const def = STORE_ITEM_MAP[eq.itemId];
          if (def?.category === 'filtration' && !eq.enabled) {
            eq.enabled = true;
          }
        }
      }
      if (this.planetaryTempC >= this.automation.autoCoolTempThreshold) {
        for (const eq of this.installedEquipment) {
          const def = STORE_ITEM_MAP[eq.itemId];
          if ((def?.effects.tempDeltaC ?? 0) < 0 && !eq.enabled) {
            eq.enabled = true;
          }
        }
      }
    }

    // 3. Auto-Maintenance (repairs worn equipment while respecting minCarpCoinReserve)
    if (this.automation.autoMaintenance && (hasAuto.has('water_sensor') || hasAuto.has('sludge_collector') || hasUniversal)) {
      for (const eq of this.installedEquipment) {
        if (eq.condition < 35) {
          const cost = this.getRepairCost(eq);
          if (cost > 0 && this.carpCoins - cost >= this.automation.minCarpCoinReserve) {
            this.repairEquipment(eq.uid);
          }
        }
      }
    }

    // 4. Auto-Seller (respects protected flag & allowSellLastSpecimen guard!)
    if ((hasAuto.has('auto_seller') || hasUniversal) && this.automation.maxPopSellThreshold > 0) {
      const totalPop = this.getTotalPopulation();
      if (totalPop > this.automation.maxPopSellThreshold) {
        const targetSp = this.automation.sellTargetSpeciesId;
        const targetPop = speciesPopulations[targetSp] ?? 0;
        if (targetPop > (this.automation.allowSellLastSpecimen ? 0 : 1)) {
          if ((this.aggregatedBySpecies[targetSp] ?? 0) > 0) {
            this.sellAggregatedCarps(targetSp, 1);
          } else {
            const candidate = this.carps.find((c) => c.speciesId === targetSp && !c.protected);
            if (candidate) {
              this.sellCarp(candidate.id);
            }
          }
        } else {
          // Otherwise sell an unprotected specimen of any species with > 1 count
          const candidate = this.carps.find((c) => {
            if (c.protected) return false;
            const spCount = speciesPopulations[c.speciesId] ?? 0;
            return this.automation.allowSellLastSpecimen ? spCount >= 1 : spCount > 1;
          });
          if (candidate) {
            this.sellCarp(candidate.id);
          }
        }
      }
    }

    // 5. Disaster Response Computer / Universal AI auto-triggers ready disaster equipment
    if (this.automation.autoTriggerDisasters && (hasAuto.has('disaster_computer') || hasUniversal)) {
      if (this.activeEvents.length > 0 || this.waterQuality < 45 || this.oxygen < 45) {
        for (const eq of this.installedEquipment) {
          const def = STORE_ITEM_MAP[eq.itemId];
          const action = def?.effects.disasterAction;
          if (
            eq.enabled &&
            action &&
            !action.triggersUniverseReset &&
            eq.cooldownRemaining <= 0 &&
            eq.chargesRemaining > 0 &&
            eq.status !== 'no_energy'
          ) {
            this.triggerDisasterEquipment(eq.uid);
            break;
          }
        }
      }
    }
  }

  private handleResourceDiscoveryMessage(resId: string): void {
    const customMessages: Record<string, [string, string]> = {
      algae: [
        'Algae Bloom Detected',
        'Your Grass Carp population has successfully reduced aquatic vegetation. Unfortunately, the aquarium is now green.',
      ],
      water_fleas: [
        'Water Fleas Emerging',
        'Silver Carp cleared the algae beautifully. Water fleas are now holding a block party.',
      ],
      organic_sludge: [
        'Benthic Sludge Notice',
        'Bighead Carps are thriving, leaving generous deposits along the substrate.',
      ],
      suspended_sediment: [
        'Turbidity Advisory',
        'Common Carps cleaned the bottom thoroughly by suspending the entire bottom in mid-water.',
      ],
      buildings: [
        'Underwater Zoning Alert',
        'Brick Carps have constructed miniature residences without consulting the aquarium owner.',
      ],
      money_supply: [
        'Aquarium Economy Formed',
        'Congratulations! Your aquarium has developed an economy.',
      ],
      inflation: [
        'Inflation Advisory',
        'Excessive waterproof currency is driving up the price of fish flakes.',
      ],
      recession: [
        'Economic Contraction',
        'Inflation is under control. Unfortunately, nobody can afford food.',
      ],
      reptilian_kaiju: [
        'Kaiju Sighting',
        'Giant reptilian infestation has reached unacceptable levels.',
      ],
      gravitational_instability: [
        'Gravity Advisory',
        'Gravity is currently experiencing technical difficulties.',
      ],
      temporal_anomalies: [
        'Chronology Notice',
        'Yesterday has been postponed until further notice.',
      ],
      alternate_timelines: [
        'Multiverse Notice',
        'Your aquarium contains seven observable universes. Water quality remains satisfactory.',
      ],
      primordial_grass: [
        'Primordial Sprout Detected',
        'A single blade of aquatic grass has appeared in the newborn universe. You may now unlock Original Carp or begin New Universe Plus.',
      ],
    };

    const custom = customMessages[resId];
    if (custom) {
      this.pushNotification(custom[0], custom[1], 'info');
    }
  }

  private checkAchievements(speciesPopulations: Record<number, number>): void {
    if (this.resources.algae?.discovered) this.unlockAchievement('it_started_with_poop');
    if ([1, 2, 3, 4].every((id) => this.speciesUnlocked.has(id))) {
      this.unlockAchievement('four_heavenly_carps');
    }
    if (this.resources.buildings?.peakAmount >= 8 || this.speciesUnlocked.has(6)) {
      this.unlockAchievement('fish_with_a_mortgage');
    }
    if ((speciesPopulations[11] ?? 0) >= 1) this.unlockAchievement('billable_bubbles');
    if (
      this.speciesUnlocked.has(13) &&
      (this.resources.inflation?.amount ?? 100) < 15 &&
      this.resources.inflation?.peakAmount >= 12
    ) {
      this.unlockAchievement('fish_and_fiscal_policy');
    }
    if (this.speciesUnlocked.has(24)) this.unlockAchievement('the_carp_terminator');
    if (this.era >= 4 && this.waterQuality >= 70) this.unlockAchievement('everything_is_fine');
    if ((speciesPopulations[39] ?? 0) >= 1) this.unlockAchievement('do_not_tap_glass');
    if (this.resources.alternate_timelines?.discovered) this.unlockAchievement('schrodingers_carp');
    if (this.speciesUnlocked.has(41)) this.unlockAchievement('there_is_no_outside');
    if (this.speciesUnlocked.has(43)) this.unlockAchievement('holy_carp');
    if (this.speciesUnlocked.has(45)) this.unlockAchievement('turn_it_off_and_on');
    if (this.speciesUnlocked.size >= 50 || this.prestige.permanentCarpediaIds.length >= 50) {
      this.unlockAchievement('carpocalypse');
    }
  }

  private unlockAchievement(id: string): void {
    if (this.achievements.has(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    this.achievements.add(id);
    if (!this.prestige.unlockedAchievements.includes(id)) {
      this.prestige.unlockedAchievements.push(id);
    }
    this.grantEP(def.epReward);
    const ccReward = Math.round(def.epReward * 8);
    this.grantCC(ccReward);
    this.pushNotification(
      `Achievement: ${def.name}`,
      `${def.description} (+${def.epReward} EP, +${ccReward.toLocaleString()} CC)`,
      'success'
    );
    this.onSound?.({ type: 'achievement' });
  }

  private grantEP(rawAmount: number): void {
    if (this.mode === 'sandbox') return;
    const mult = this.prestige.activeBonuses.includes('ep_multiplier') ? 1.5 : 1.0;
    const gain = sanitizeNumber(rawAmount * mult, 0, 1e8);
    this.evolutionPoints = sanitizeNumber(this.evolutionPoints + gain, 0, 1e12);
    this.prestige.lifetimeEpAllUniverses = sanitizeNumber(
      this.prestige.lifetimeEpAllUniverses + gain,
      0,
      1e14
    );
  }

  private grantCC(rawAmount: number): void {
    if (this.mode === 'sandbox') return;
    const gain = sanitizeNumber(rawAmount, 0, 1e11);
    this.carpCoins = sanitizeNumber(this.carpCoins + gain, 0, 1e14);
  }

  private createCarpEntity(speciesId: number, x?: number, y?: number): CarpAgent {
    const spec = SPECIES_MAP[speciesId] ?? SPECIES_MAP[1];
    const bounds = this.getTankBounds();
    const startX =
      x !== undefined
        ? Math.max(bounds.marginX + 35, Math.min(bounds.width - bounds.marginX - 35, x))
        : this.rng.range(bounds.marginX + 100, bounds.width - bounds.marginX - 100);
    const waterSpan = Math.max(120, bounds.substrateY - bounds.waterTop - 88);
    const prefY = bounds.waterTop + 40 + spec.preferredDepth * waterSpan;
    const startY =
      y !== undefined
        ? Math.max(bounds.waterTop + 26, Math.min(bounds.substrateY - 24, y))
        : Math.max(
            bounds.waterTop + 34,
            Math.min(bounds.substrateY - 30, prefY + this.rng.range(-70, 70))
          );

    return {
      id: this.nextEntityId++,
      speciesId,
      x: startX,
      y: startY,
      vx: this.rng.range(-25, 25),
      vy: this.rng.range(-8, 8),
      facing: this.rng.next() > 0.5 ? 1 : -1,
      angle: 0,
      age: 0,
      health: 100,
      hunger: 32,
      energy: 68,
      reproductionReadiness: 0,
      state: 'exploring',
      stateTimer: this.rng.range(1.2, 3.0),
      targetNodeId: null,
      targetX: startX + this.rng.range(-120, 120),
      targetY: startY,
      stomachBuffer: 0,
      lifetimeConsumed: 0,
      lifetimeProduced: 0,
      offspringCount: 0,
      swimPhase: this.rng.range(0, Math.PI * 2),
      mouthOpen: 0,
      glowPulse: 0.6,
      inflateScale: 1,
      hurtFlash: 0,
      quipIndex: this.rng.int(0, Math.max(0, spec.statusQuips.length - 1)),
      protected: false,
    };
  }

  private syncPhysicalNodes(): void {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      if (this.nodes[i].amount <= 0.1) {
        this.nodes.splice(i, 1);
      }
    }

    const countsByRes: Record<string, WorldResourceNode[]> = {};
    for (const n of this.nodes) {
      if (!countsByRes[n.resourceId]) countsByRes[n.resourceId] = [];
      countsByRes[n.resourceId].push(n);
    }

    const tier = this.getCurrentTier();
    const maxNodesGlobal = Math.min(300, 220 + tier.tier * 8);

    for (const def of RESOURCES) {
      const state = this.resources[def.id];
      if (!state || state.amount < 0.5) {
        const existing = countsByRes[def.id];
        if (existing && existing.length > 0) {
          for (const n of existing) n.amount = 0;
        }
        continue;
      }

      const existing = countsByRes[def.id] ?? [];
      const desiredNodes = Math.min(
        def.id === 'aquatic_grass' ? 16 : 10,
        Math.max(1, Math.ceil(state.amount / (11 * Math.sqrt(tier.resourceCapacityMultiplier))))
      );

      while (existing.length < desiredNodes && this.nodes.length < maxNodesGlobal) {
        const node = this.createResourceNode(def.id, Math.min(18, state.amount / desiredNodes));
        this.nodes.push(node);
        existing.push(node);
      }

      while (existing.length > desiredNodes) {
        const popped = existing.pop();
        if (popped) {
          const idx = this.nodes.indexOf(popped);
          if (idx >= 0) this.nodes.splice(idx, 1);
        }
      }

      if (existing.length > 0) {
        const share = state.amount / existing.length;
        for (const n of existing) {
          n.amount = Math.min(n.maxAmount * tier.resourceCapacityMultiplier, Math.max(0.5, share));
          n.size = 11 + Math.min(18, Math.sqrt(n.amount) * 2.3);
        }
      }
    }
  }

  private createResourceNode(resourceId: string, amount: number): WorldResourceNode {
    const def = RESOURCE_MAP[resourceId];
    const bounds = this.getTankBounds();
    const minX = bounds.marginX + 55;
    const maxX = bounds.width - bounds.marginX - 55;
    const x = this.rng.range(minX, maxX);

    let y = this.rng.range(bounds.waterTop + 60, bounds.substrateY - 50);
    let vx = 0;
    let vy = 0;

    if (def?.preferredZone === 'bottom') {
      y = this.rng.range(bounds.substrateY - 62, bounds.substrateY - 12);
    } else if (def?.preferredZone === 'top') {
      y = this.rng.range(bounds.waterTop + 26, bounds.waterTop + 155);
      vx = this.rng.range(-9, 9);
    } else {
      y = this.rng.range(bounds.waterTop + 110, bounds.substrateY - 110);
      vx = this.rng.range(-12, 12);
      vy = this.rng.range(-5, 5);
    }

    return {
      id: this.nextEntityId++,
      resourceId,
      x,
      y,
      amount: Math.max(1, amount),
      maxAmount: 45,
      size: 14,
      phase: this.rng.range(0, Math.PI * 2),
      vx,
      vy,
      label: resourceId === 'software_bugs' ? this.rng.pick(FLOATING_BUG_LABELS) : undefined,
    };
  }

  private recordHistoryPoint(): void {
    this.history.push({
      day: Number(this.day.toFixed(1)),
      population: this.getTotalPopulation(),
      waterQuality: Math.round(this.waterQuality),
      stability: Math.round(this.stability),
      ep: Math.round(this.evolutionPoints),
      gdp: Math.round(this.economy.gdp),
      carpCoins: Math.round(this.carpCoins),
    });
    if (this.history.length > 60) {
      this.history.shift();
    }

    for (const def of RESOURCES) {
      const r = this.resources[def.id];
      if (!r) continue;
      r.history.push(Number(r.amount.toFixed(1)));
      if (r.history.length > 36) {
        r.history.shift();
      }
    }
  }

  // ==================== CORE CARP & RESEARCH ACTIONS ====================

  public spawnCarp(speciesId: number, free: boolean = false, x?: number, y?: number): boolean {
    const spec = SPECIES_MAP[speciesId];
    if (!spec) return false;
    if (!free && this.mode !== 'sandbox' && !this.speciesUnlocked.has(speciesId)) {
      return false;
    }

    const tier = this.getCurrentTier();
    const totalPop = this.getTotalPopulation();
    // Allow minor overcrowding (up to 1.25x capacity) so overcrowding mechanics are organically playable,
    // while enforcing a firm glass safety limit at 1.25x capacity.
    const hardCap = Math.max(tier.maxPopulation, Math.floor(tier.maxPopulation * 1.25));
    if (totalPop >= hardCap) {
      this.pushNotification(
        'Aquarium At Structural Limit',
        `${tier.name} cannot hold more than ${hardCap.toLocaleString()} carps. Upgrade your aquarium in the Store or sell surplus specimens.`,
        'warning'
      );
      return false;
    }

    const cost = free || this.mode === 'sandbox' ? 0 : spec.costEP;
    if (this.evolutionPoints < cost) return false;

    this.evolutionPoints = sanitizeNumber(this.evolutionPoints - cost, 0, 1e12);
    this.speciesUnlocked.add(speciesId);
    this.speciesDiscovered.add(speciesId);
    if (!this.discoveryDays[speciesId]) {
      this.discoveryDays[speciesId] = Math.floor(this.day);
    }
    if (!this.prestige.permanentCarpediaIds.includes(speciesId)) {
      this.prestige.permanentCarpediaIds.push(speciesId);
    }

    if (this.carps.length < MAX_VISUAL_CARPS) {
      const carp = this.createCarpEntity(speciesId, x, y);
      this.carps.push(carp);
      this.onSound?.({ type: 'splash', speciesId });
      this.onParticle?.({
        type: 'bubble',
        x: carp.x,
        y: carp.y,
        color: '#e0f2fe',
        speciesId,
      });
    } else {
      this.aggregatedBySpecies[speciesId] = (this.aggregatedBySpecies[speciesId] ?? 0) + 1;
      this.onSound?.({ type: 'splash', speciesId });
    }
    return true;
  }

  public spawnBulkCarps(speciesId: number, count: number, free: boolean = false): number {
    const spec = SPECIES_MAP[speciesId];
    if (!spec || count <= 0) return 0;
    if (!free && this.mode !== 'sandbox' && !this.speciesUnlocked.has(speciesId)) return 0;

    const tier = this.getCurrentTier();
    const remaining = Math.max(0, tier.maxPopulation - this.getTotalPopulation());
    const toAdd = Math.min(Math.floor(count), remaining);
    if (toAdd <= 0) return 0;

    let added = 0;
    while (added < toAdd && this.carps.length < MAX_VISUAL_CARPS) {
      if (!this.spawnCarp(speciesId, free)) break;
      added++;
    }
    const aggLeft = toAdd - added;
    if (aggLeft > 0) {
      const unitCost = free || this.mode === 'sandbox' ? 0 : spec.costEP;
      const affordable = unitCost > 0 ? Math.min(aggLeft, Math.floor(this.evolutionPoints / unitCost)) : aggLeft;
      if (affordable > 0) {
        this.evolutionPoints = sanitizeNumber(this.evolutionPoints - affordable * unitCost, 0, 1e12);
        this.aggregatedBySpecies[speciesId] = (this.aggregatedBySpecies[speciesId] ?? 0) + affordable;
        added += affordable;
      }
    }
    return added;
  }

  public startResearch(speciesId: number): boolean {
    const spec = SPECIES_MAP[speciesId];
    if (!spec) return false;
    if (this.speciesUnlocked.has(speciesId)) return false;
    if (this.activeResearch !== null) return false;

    const predOk = spec.predecessorId === null || this.speciesUnlocked.has(spec.predecessorId);
    if (!predOk && this.mode !== 'sandbox') return false;

    const cost = this.mode === 'sandbox' ? 0 : spec.researchCostEP;
    if (this.evolutionPoints < cost) return false;

    this.evolutionPoints = sanitizeNumber(this.evolutionPoints - cost, 0, 1e12);
    this.speciesDiscovered.add(speciesId);
    this.activeResearch = {
      speciesId,
      progressSec: 0,
      durationSec: Math.max(2, spec.researchDurationSec),
    };
    this.onSound?.({ type: 'discover', speciesId });
    return true;
  }

  public spawnResource(resourceId: string, amount: number): boolean {
    const def = RESOURCE_MAP[resourceId];
    const state = this.resources[resourceId];
    if (!def || !state) return false;
    const cap = def.maxCapacity * this.getCurrentTier().resourceCapacityMultiplier;
    addResourceInternal(state, cap, amount);
    state.discovered = true;
    this.syncPhysicalNodes();
    return true;
  }

  public relocateCarp(carpId: number, x: number, y: number): boolean {
    const carp = this.carps.find((c) => c.id === carpId);
    if (!carp) return false;
    const bounds = this.getTankBounds();
    carp.x = Math.max(bounds.marginX + 30, Math.min(bounds.width - bounds.marginX - 30, x));
    carp.y = Math.max(bounds.waterTop + 24, Math.min(bounds.substrateY - 20, y));
    carp.vx = 0;
    carp.vy = 0;
    carp.targetX = carp.x;
    carp.targetY = carp.y;
    carp.targetNodeId = null;
    carp.state = 'idle';
    carp.stateTimer = 0.6;
    return true;
  }

  public removeCarp(carpId: number): boolean {
    const idx = this.carps.findIndex((c) => c.id === carpId);
    if (idx < 0) return false;
    this.carps.splice(idx, 1);
    if (this.selectedCarpId === carpId) {
      this.selectedCarpId = null;
    }
    return true;
  }

  public toggleCarpProtected(carpId: number): boolean {
    const carp = this.carps.find((c) => c.id === carpId);
    if (!carp) return false;
    carp.protected = !carp.protected;
    return true;
  }

  // ==================== AQUARIUM STORE, EXPANSION & EQUIPMENT ACTIONS ====================

  public upgradeAquariumTier(targetTier: number): { ok: boolean; reason?: string } {
    const targetDef = AQUARIUM_TIER_MAP[targetTier];
    if (!targetDef) return { ok: false, reason: 'Unknown aquarium tier.' };
    if (targetTier <= this.aquariumTier) {
      return { ok: false, reason: 'You already own this aquarium size or larger.' };
    }
    if (this.mode !== 'sandbox') {
      if (targetTier > this.aquariumTier + 1) {
        return { ok: false, reason: `Upgrade to Tier ${this.aquariumTier + 1} first.` };
      }
      if (targetDef.requiredSpeciesId && !this.speciesUnlocked.has(targetDef.requiredSpeciesId)) {
        const reqSpec = SPECIES_MAP[targetDef.requiredSpeciesId];
        return {
          ok: false,
          reason: `Requires unlocking ${reqSpec?.name ?? 'milestone species'} first.`,
        };
      }
      if (this.carpCoins < targetDef.priceCC) {
        return { ok: false, reason: 'Insufficient CarpCoins.' };
      }
      this.carpCoins = sanitizeNumber(this.carpCoins - targetDef.priceCC, 0, 1e14);
    }

    const oldBounds = this.getTankBounds();
    this.aquariumTier = targetTier;
    const newBounds = this.getTankBounds();

    const oldInnerW = Math.max(1, oldBounds.width - oldBounds.marginX * 2);
    const oldInnerH = Math.max(1, oldBounds.substrateY - oldBounds.waterTop);
    const newInnerW = Math.max(1, newBounds.width - newBounds.marginX * 2);
    const newInnerH = Math.max(1, newBounds.substrateY - newBounds.waterTop);

    // Preserve and smoothly reposition every existing carp inside the expanded glass walls
    for (const c of this.carps) {
      const nx = (c.x - oldBounds.marginX) / oldInnerW;
      const ny = (c.y - oldBounds.waterTop) / oldInnerH;
      c.x = newBounds.marginX + Math.max(0.05, Math.min(0.95, nx)) * newInnerW;
      c.y = newBounds.waterTop + Math.max(0.08, Math.min(0.92, ny)) * newInnerH;
      c.targetX = c.x;
      c.targetY = c.y;
    }

    // Reposition existing physical resource nodes proportionally
    for (const n of this.nodes) {
      const nx = (n.x - oldBounds.marginX) / oldInnerW;
      const ny = (n.y - oldBounds.waterTop) / oldInnerH;
      n.x = newBounds.marginX + Math.max(0.05, Math.min(0.95, nx)) * newInnerW;
      n.y = newBounds.waterTop + Math.max(0.08, Math.min(0.92, ny)) * newInnerH;
    }

    this.expansionBannerTier = targetTier;
    this.expansionBannerTimer = 4.8;
    this.onSound?.({ type: 'era_up' });
    this.pushNotification(
      `Aquarium Expanded: ${targetDef.name}`,
      `Capacity increased to ${targetDef.maxPopulation.toLocaleString()} carps and ${targetDef.maxBiomass.toLocaleString()} biomass. All residents transferred safely.`,
      'success'
    );
    return { ok: true };
  }

  public buyStoreItem(itemId: string): { ok: boolean; reason?: string } {
    const def = STORE_ITEM_MAP[itemId];
    if (!def) return { ok: false, reason: 'Item not found.' };
    if (def.isExclusiveReward) {
      return { ok: false, reason: 'Awarded exclusively by Aquarium Inspections.' };
    }

    if (this.mode !== 'sandbox') {
      if (def.requiredSpeciesId && !this.speciesUnlocked.has(def.requiredSpeciesId)) {
        const req = SPECIES_MAP[def.requiredSpeciesId];
        return { ok: false, reason: `Requires ${req?.name ?? 'required species'}.` };
      }
      if (def.requiredTier && this.aquariumTier < def.requiredTier) {
        const reqTier = AQUARIUM_TIER_MAP[def.requiredTier];
        return { ok: false, reason: `Requires ${reqTier?.name ?? `Tier ${def.requiredTier}`}.` };
      }
      if (this.carpCoins < def.priceCC) {
        return { ok: false, reason: 'Insufficient CarpCoins.' };
      }
      this.carpCoins = sanitizeNumber(this.carpCoins - def.priceCC, 0, 1e14);
    }

    this.ownedInventory[itemId] = (this.ownedInventory[itemId] ?? 0) + 1;

    // Substrates apply immediately when purchased
    if (def.isSubstrate) {
      this.activeSubstrateId = itemId;
      this.pushNotification(
        `Substrate Installed: ${def.name}`,
        `Your aquarium floor has been upgraded to ${def.name}.`,
        'success'
      );
    } else {
      this.pushNotification(
        `Purchased: ${def.name}`,
        `Added to your equipment inventory. Install it from Inventory or directly into the tank.`,
        'success'
      );
    }

    this.onSound?.({ type: 'research_done' });
    return { ok: true };
  }

  public setActiveSubstrate(itemId: string): boolean {
    const def = STORE_ITEM_MAP[itemId];
    if (!def || !def.isSubstrate) return false;
    if ((this.ownedInventory[itemId] ?? 0) < 1 && this.mode !== 'sandbox') return false;
    this.activeSubstrateId = itemId;
    return true;
  }

  public installEquipment(
    itemId: string,
    normX?: number,
    normY?: number
  ): { ok: boolean; uid?: number; reason?: string } {
    const def = STORE_ITEM_MAP[itemId];
    if (!def || def.isSubstrate) return { ok: false, reason: 'Item cannot be placed as equipment.' };

    const owned = this.ownedInventory[itemId] ?? 0;
    const currentlyInstalled = this.installedEquipment.filter((e) => e.itemId === itemId).length;
    if (owned - currentlyInstalled <= 0 && this.mode !== 'sandbox') {
      return { ok: false, reason: 'No uninstalled units in inventory.' };
    }
    if (def.maxInstalled && currentlyInstalled >= def.maxInstalled) {
      return { ok: false, reason: `Maximum of ${def.maxInstalled} installed at once.` };
    }

    const slots = this.getSlotCounts();
    if (def.isDecoration && slots.decorationSlotsUsed >= slots.decorationSlotsMax) {
      return { ok: false, reason: 'Decoration slots full. Upgrade aquarium or remove a decoration.' };
    }
    if (!def.isDecoration && slots.equipmentSlotsUsed >= slots.equipmentSlotsMax) {
      return { ok: false, reason: 'Equipment slots full. Upgrade aquarium or uninstall gear.' };
    }

    // Choose sensible default zone position when auto-placing
    const defaultX =
      normX !== undefined
        ? Math.max(0.06, Math.min(0.94, normX))
        : Math.max(0.1, Math.min(0.9, 0.14 + ((this.installedEquipment.length * 0.17) % 0.74)));
    let defaultY = normY !== undefined ? normY : 0.55;
    if (normY === undefined) {
      if (def.placementZone === 'top') defaultY = 0.08;
      else if (def.placementZone === 'bottom') defaultY = 0.88;
      else if (def.placementZone === 'wall') defaultY = 0.28 + ((this.installedEquipment.length * 0.13) % 0.45);
      else defaultY = 0.62;
    } else {
      if (def.placementZone === 'top') defaultY = Math.min(0.22, Math.max(0.04, normY));
      else if (def.placementZone === 'bottom') defaultY = Math.max(0.76, Math.min(0.94, normY));
      else defaultY = Math.max(0.1, Math.min(0.92, normY));
    }

    const instance: InstalledEquipment = {
      uid: this.nextEntityId++,
      itemId,
      x: defaultX,
      y: defaultY,
      rotation: 0,
      enabled: true,
      condition: 100,
      status: 'operational',
      cooldownRemaining: 0,
      chargesRemaining: def.effects.disasterAction?.maxCharges ?? 0,
    };
    this.installedEquipment.push(instance);

    // Apply lighting tint automatically when installing a new lamp
    if (def.effects.lightingSpec) {
      this.lighting.colorTint = def.effects.lightingSpec.defaultTint;
    }

    this.onSound?.({ type: 'splash' });
    return { ok: true, uid: instance.uid };
  }

  public moveEquipment(uid: number, normX: number, normY: number): boolean {
    const eq = this.installedEquipment.find((e) => e.uid === uid);
    if (!eq) return false;
    const def = STORE_ITEM_MAP[eq.itemId];
    eq.x = Math.max(0.06, Math.min(0.94, normX));
    if (def?.placementZone === 'top') eq.y = Math.max(0.04, Math.min(0.22, normY));
    else if (def?.placementZone === 'bottom') eq.y = Math.max(0.74, Math.min(0.94, normY));
    else eq.y = Math.max(0.08, Math.min(0.92, normY));
    return true;
  }

  public rotateEquipment(uid: number): boolean {
    const eq = this.installedEquipment.find((e) => e.uid === uid);
    if (!eq) return false;
    eq.rotation = eq.rotation === 0 ? 180 : 0;
    return true;
  }

  public toggleEquipment(uid: number): boolean {
    const eq = this.installedEquipment.find((e) => e.uid === uid);
    if (!eq) return false;
    eq.enabled = !eq.enabled;
    eq.status = eq.enabled ? 'operational' : 'disabled';
    return true;
  }

  public getRepairCost(eq: InstalledEquipment): number {
    const def = STORE_ITEM_MAP[eq.itemId];
    if (!def || def.maintenanceCostCC <= 0) return 0;
    const missingFrac = Math.max(0, (100 - eq.condition) / 100);
    return Math.ceil(def.maintenanceCostCC * missingFrac);
  }

  public repairEquipment(uid: number): boolean {
    const eq = this.installedEquipment.find((e) => e.uid === uid);
    if (!eq) return false;
    const cost = this.mode === 'sandbox' ? 0 : this.getRepairCost(eq);
    if (this.carpCoins < cost) return false;
    this.carpCoins = sanitizeNumber(this.carpCoins - cost, 0, 1e14);
    eq.condition = 100;
    if (eq.enabled && (eq.status === 'maintenance' || eq.status === 'malfunctioning')) {
      eq.status = 'operational';
    }
    const def = STORE_ITEM_MAP[eq.itemId];
    if (def?.effects.disasterAction) {
      eq.chargesRemaining = def.effects.disasterAction.maxCharges;
    }
    return true;
  }

  public repairAllEquipment(): number {
    let repaired = 0;
    for (const eq of this.installedEquipment) {
      if (eq.condition < 99) {
        if (this.repairEquipment(eq.uid)) repaired++;
      }
    }
    return repaired;
  }

  public uninstallEquipment(uid: number): boolean {
    const idx = this.installedEquipment.findIndex((e) => e.uid === uid);
    if (idx < 0) return false;
    this.installedEquipment.splice(idx, 1);
    return true;
  }

  public sellInventoryItem(itemId: string): { ok: boolean; refundCC: number } {
    const def = STORE_ITEM_MAP[itemId];
    if (!def || def.priceCC <= 0) return { ok: false, refundCC: 0 };
    const owned = this.ownedInventory[itemId] ?? 0;
    const installedCount = this.installedEquipment.filter((e) => e.itemId === itemId).length;
    if (owned - installedCount <= 0) return { ok: false, refundCC: 0 };

    const refundCC = Math.round(def.priceCC * 0.5);
    this.ownedInventory[itemId] = owned - 1;
    if (this.ownedInventory[itemId] <= 0) delete this.ownedInventory[itemId];
    this.grantCC(refundCC);
    return { ok: true, refundCC };
  }

  public triggerDisasterEquipment(uid: number): { ok: boolean; message: string } {
    const eq = this.installedEquipment.find((e) => e.uid === uid);
    if (!eq) return { ok: false, message: 'Equipment not found.' };
    const def = STORE_ITEM_MAP[eq.itemId];
    const action = def?.effects.disasterAction;
    if (!def || !action) return { ok: false, message: 'No active disaster trigger.' };
    if (!eq.enabled) return { ok: false, message: 'Equipment is disabled.' };
    if (eq.status === 'no_energy') return { ok: false, message: 'Insufficient energy.' };
    if (eq.cooldownRemaining > 0) {
      return { ok: false, message: `Cooling down (${Math.ceil(eq.cooldownRemaining)}s).` };
    }
    if (eq.chargesRemaining <= 0) {
      return { ok: false, message: 'Out of charges. Repair/restock equipment first.' };
    }

    if (action.triggersUniverseReset) {
      eq.cooldownRemaining = action.cooldownSec;
      this.onRequestUniverseReset?.();
      return { ok: true, message: 'Emergency Universe Reset confirmation opened.' };
    }

    const targets =
      action.targetResources.length > 0
        ? action.targetResources
        : RESOURCES.filter((r) => r.waterQualityImpact < 0 || r.era >= 3).map((r) => r.id);

    let clearedTotal = 0;
    for (const resId of targets) {
      const rState = this.resources[resId];
      if (rState && rState.amount > 0.5) {
        const cut = rState.amount * action.reductionPercent;
        clearedTotal += consumeResourceInternal(rState, cut);
      }
    }

    if (action.oxygenBoost) {
      this.oxygen = sanitizeNumber(this.oxygen + action.oxygenBoost, 12, 100);
    }

    eq.cooldownRemaining = action.cooldownSec;
    eq.chargesRemaining = Math.max(0, eq.chargesRemaining - 1);
    eq.condition = sanitizeNumber(eq.condition - 12, 0, 100);
    this.syncPhysicalNodes();

    const msg = `${def.name} activated! Mitigated ${Math.round(clearedTotal)} units of hazard.`;
    this.pushNotification(def.name, msg, 'success');
    this.onSound?.({ type: 'research_done' });
    return { ok: true, message: msg };
  }

  public updateLighting(partial: Partial<LightingSettings>): void {
    if (partial.colorTint !== undefined) this.lighting.colorTint = partial.colorTint;
    if (partial.brightness !== undefined) {
      this.lighting.brightness = sanitizeNumber(partial.brightness, 0.35, 1.4);
    }
    if (partial.dayNightCycle !== undefined) this.lighting.dayNightCycle = partial.dayNightCycle;
  }

  public updateAutomation(partial: Partial<AutomationConfig>): void {
    this.automation = { ...this.automation, ...partial };
  }

  // ==================== SELLING & CARP MARKETPLACE ====================

  public getSpeciesSellPrice(speciesId: number): number {
    const spec = SPECIES_MAP[speciesId];
    if (!spec) return 10;
    const base = (14 + spec.costEP * 0.45) * Math.pow(1.65, spec.era - 1);
    const demand = this.marketplace.speciesDemand[speciesId] ?? 1.0;
    return Math.max(5, Math.round(base * demand));
  }

  public getCarpSellPrice(carpId: number): number {
    const carp = this.carps.find((c) => c.id === carpId);
    if (!carp) return 0;
    const base = this.getSpeciesSellPrice(carp.speciesId);
    const healthScale = 0.65 + (carp.health / 100) * 0.35;
    return Math.max(4, Math.round(base * healthScale));
  }

  public sellCarp(carpId: number): { ok: boolean; earnedCC: number; reason?: string } {
    const idx = this.carps.findIndex((c) => c.id === carpId);
    if (idx < 0) return { ok: false, earnedCC: 0, reason: 'Carp not found.' };
    const carp = this.carps[idx];
    if (carp.protected) {
      return { ok: false, earnedCC: 0, reason: 'Carp is protected. Unprotect it before selling.' };
    }

    const price = this.getCarpSellPrice(carpId);
    const spec = SPECIES_MAP[carp.speciesId];
    this.carps.splice(idx, 1);
    if (this.selectedCarpId === carpId) this.selectedCarpId = null;

    this.grantCC(price);
    this.marketplace.totalSalesCC += price;
    this.marketplace.totalCarpsSold += 1;

    // Supply-and-demand dampening prevents reproduction-to-sell infinite money loops
    const curDemand = this.marketplace.speciesDemand[carp.speciesId] ?? 1.0;
    this.marketplace.speciesDemand[carp.speciesId] = Math.max(0.45, Number((curDemand - 0.065).toFixed(3)));
    this.marketplace.lastHeadline = `Sold 1 ${spec?.name ?? 'Carp'} for ${price.toLocaleString()} CC. Local market demand adjusted to ${Math.round(
      this.marketplace.speciesDemand[carp.speciesId] * 100
    )}%.`;

    this.onSound?.({ type: 'bite', speciesId: carp.speciesId });
    return { ok: true, earnedCC: price };
  }

  public sellAggregatedCarps(speciesId: number, requestedCount: number): { ok: boolean; sold: number; earnedCC: number } {
    const avail = Math.floor(this.aggregatedBySpecies[speciesId] ?? 0);
    const sold = Math.min(avail, Math.max(0, Math.floor(requestedCount)));
    if (sold <= 0) return { ok: false, sold: 0, earnedCC: 0 };

    let totalCC = 0;
    let curDemand = this.marketplace.speciesDemand[speciesId] ?? 1.0;
    const spec = SPECIES_MAP[speciesId];
    const base = spec ? (14 + spec.costEP * 0.45) * Math.pow(1.65, spec.era - 1) : 10;

    for (let i = 0; i < sold; i++) {
      totalCC += Math.max(5, Math.round(base * curDemand));
      curDemand = Math.max(0.45, curDemand - 0.035);
    }

    const remaining = avail - sold;
    if (remaining <= 0) delete this.aggregatedBySpecies[speciesId];
    else this.aggregatedBySpecies[speciesId] = remaining;

    this.marketplace.speciesDemand[speciesId] = Number(curDemand.toFixed(3));
    this.grantCC(totalCC);
    this.marketplace.totalSalesCC += totalCC;
    this.marketplace.totalCarpsSold += sold;
    this.marketplace.lastHeadline = `Wholesale order filled: ${sold.toLocaleString()} ${spec?.name ?? 'Carp'}s sold for ${totalCC.toLocaleString()} CC.`;
    return { ok: true, sold, earnedCC: totalCC };
  }

  public getResourceSellPricePerUnit(resourceId: string): number {
    const def = RESOURCE_MAP[resourceId];
    if (!def) return 0;
    const base = 1.6 * Math.pow(1.9, def.era - 1);
    const demand = this.marketplace.resourceDemand[resourceId] ?? 1.0;
    return Math.max(1, Math.round(base * demand));
  }

  public sellResource(resourceId: string, amount: number): { ok: boolean; sold: number; earnedCC: number } {
    const state = this.resources[resourceId];
    const def = RESOURCE_MAP[resourceId];
    if (!state || !def || state.amount < 1 || amount <= 0) {
      return { ok: false, sold: 0, earnedCC: 0 };
    }
    const taken = consumeResourceInternal(state, Math.min(amount, state.amount));
    if (taken <= 0.1) return { ok: false, sold: 0, earnedCC: 0 };

    const unitPrice = this.getResourceSellPricePerUnit(resourceId);
    const earnedCC = Math.max(1, Math.round(taken * unitPrice));
    this.grantCC(earnedCC);
    this.marketplace.totalSalesCC += earnedCC;

    const curDemand = this.marketplace.resourceDemand[resourceId] ?? 1.0;
    this.marketplace.resourceDemand[resourceId] = Math.max(0.45, Number((curDemand - 0.08).toFixed(3)));
    this.marketplace.lastHeadline = `Exported ${Math.round(taken)} ${def.unit} of ${def.name} for ${earnedCC.toLocaleString()} CC.`;
    this.syncPhysicalNodes();
    return { ok: true, sold: taken, earnedCC };
  }

  // ==================== AQUARIUM INSPECTIONS ====================

  public runAquariumInspection(authorityId: string): { ok: boolean; report?: InspectionReport; reason?: string } {
    const authority = INSPECTION_AUTHORITIES.find((a) => a.id === authorityId);
    if (!authority) return { ok: false, reason: 'Inspection authority not found.' };
    if (this.era < authority.era && this.mode !== 'sandbox') {
      return { ok: false, reason: `Available starting in Era ${ERA_INFO[authority.era].roman}.` };
    }
    if (this.inspectionCooldownSec > 0 && this.mode !== 'sandbox') {
      return {
        ok: false,
        reason: `Inspectors are filing paperwork. Next inspection in ${Math.ceil(this.inspectionCooldownSec)}s.`,
      };
    }

    const snap = this.getSnapshot();
    const report = evaluateAquariumInspection(authority, snap, this.nextInspectionId++);

    // Prevent repeat inspection farming: first pass pays 100%, subsequent passes pay 25%
    const alreadyPassed = this.passedInspections.includes(authority.id);
    if (alreadyPassed && report.overallResult !== 'Fail') {
      report.rewardCC = Math.round(report.rewardCC * 0.25);
      report.rewardEP = Math.round(report.rewardEP * 0.25);
    }

    if (report.overallResult !== 'Fail') {
      if (!alreadyPassed) this.passedInspections.push(authority.id);
      this.grantCC(report.rewardCC);
      this.grantEP(report.rewardEP);

      if (report.unlockedTrophyId) {
        const ownedCount = this.ownedInventory[report.unlockedTrophyId] ?? 0;
        if (ownedCount < 1) {
          this.ownedInventory[report.unlockedTrophyId] = 1;
        }
      }
      this.onSound?.({ type: 'achievement' });
    } else {
      this.onSound?.({ type: 'event_alert' });
    }

    this.inspectionHistory.unshift(report);
    if (this.inspectionHistory.length > 20) this.inspectionHistory.pop();
    this.inspectionCooldownSec = 25;

    this.pushNotification(
      `${authority.name}: ${report.overallResult}`,
      report.overallResult === 'Fail'
        ? 'Inspection failed. Review the report in the Store → Inspections tab.'
        : `Awarded +${report.rewardCC.toLocaleString()} CC & +${report.rewardEP} EP.`,
      report.overallResult === 'Fail' ? 'warning' : 'success'
    );

    return { ok: true, report };
  }

  // ==================== RECOVERY, DEBUG & PRESTIGE ====================

  public triggerEmergencyRecovery(): void {
    const cap = RESOURCE_MAP.aquatic_grass.maxCapacity * this.getCurrentTier().resourceCapacityMultiplier;
    addResourceInternal(this.resources.aquatic_grass, cap, 30);
    if (this.getTotalPopulation() === 0) {
      this.spawnCarp(1, true);
    }
    if (this.evolutionPoints < 20 && this.mode !== 'sandbox') {
      this.evolutionPoints = 20;
    }
    if (this.carpCoins < 100 && this.mode !== 'sandbox') {
      this.carpCoins = 100;
    }
    this.syncPhysicalNodes();
    this.pushNotification(
      'Emergency Ecological Grant',
      'Fresh aquatic grass, a baseline Grass Carp, and emergency funds have been supplied.',
      'success'
    );
  }

  public addCarpCoinsDebug(amount: number): void {
    this.carpCoins = sanitizeNumber(this.carpCoins + amount, 0, 1e14);
  }

  public unlockEraDebug(targetEra: EraId): void {
    for (const spec of SPECIES) {
      if (spec.era <= targetEra) {
        this.speciesUnlocked.add(spec.id);
        this.speciesDiscovered.add(spec.id);
        if (!this.discoveryDays[spec.id]) this.discoveryDays[spec.id] = Math.floor(this.day);
        if (!this.prestige.permanentCarpediaIds.includes(spec.id)) {
          this.prestige.permanentCarpediaIds.push(spec.id);
        }
      }
    }
    if (targetEra > this.era) {
      this.era = targetEra;
    }
    this.tutorial.active = false;
    this.tutorial.completed = true;
    this.pushNotification(
      `Debug: Era ${ERA_INFO[targetEra].roman} Unlocked`,
      `All species through ${ERA_INFO[targetEra].name} are now unlocked.`,
      'info'
    );
  }

  public triggerEventDebug(eventId: string): void {
    const ev = this.eventSystem.triggerSpecificEvent(
      eventId,
      this.day,
      this.resources,
      this.activeEvents,
      this.lastCatastropheShield,
      this.getCurrentTier().resourceCapacityMultiplier
    );
    if (ev) {
      this.syncPhysicalNodes();
      this.pushNotification(ev.title, ev.description, 'warning');
    }
  }

  public canResetUniverse(): boolean {
    return this.speciesUnlocked.has(49) || this.speciesUnlocked.has(50);
  }

  public executeUniverseReset(selectedBonusIds: string[]): void {
    this.prestige.universeNumber += 1;
    this.prestige.totalResets += 1;
    this.prestige.activeBonuses = Array.from(new Set(selectedBonusIds));
    for (const id of this.speciesUnlocked) {
      if (!this.prestige.permanentCarpediaIds.includes(id)) {
        this.prestige.permanentCarpediaIds.push(id);
      }
    }
    this.unlockAchievement('here_we_go_again');
    this.prestige.unlockedAchievements = Array.from(this.achievements);
    this.onSound?.({ type: 'reset' });
    this.startNewGame(this.mode === 'sandbox' ? 'classic' : this.mode, true);
  }

  public dismissTutorial(): void {
    this.tutorial.active = false;
    this.tutorial.dismissed = true;
  }

  public setSpeed(speed: number): void {
    this.speed = speed;
    if (speed > 0) this.paused = false;
  }

  public togglePause(): void {
    this.paused = !this.paused;
  }

  public pushNotification(
    title: string,
    message: string,
    severity: GameNotification['severity']
  ): void {
    const now = Date.now();
    const existing = this.notifications.find(
      (n) => n.title === title && now - n.timestamp < 15000
    );
    if (existing) {
      existing.count += 1;
      existing.timestamp = now;
      existing.day = Math.floor(this.day);
      return;
    }
    this.notifications.unshift({
      id: this.nextNotifId++,
      day: Math.floor(this.day),
      title,
      message,
      severity,
      count: 1,
      timestamp: now,
    });
    if (this.notifications.length > 35) {
      this.notifications.pop();
    }
  }

  public hasInvalidSimulationValues(): boolean {
    if (!Number.isFinite(this.evolutionPoints) || this.evolutionPoints < 0) return true;
    if (!Number.isFinite(this.carpCoins) || this.carpCoins < 0) return true;
    if (!Number.isFinite(this.waterQuality) || !Number.isFinite(this.stability)) return true;
    for (const def of RESOURCES) {
      const r = this.resources[def.id];
      if (!r || !Number.isFinite(r.amount) || r.amount < 0) return true;
    }
    for (const c of this.carps) {
      if (!Number.isFinite(c.x) || !Number.isFinite(c.y) || !Number.isFinite(c.health)) {
        return true;
      }
    }
    return false;
  }

  public getSnapshot(): SimulationSnapshot {
    const speciesPopulations = this.getSpeciesPopulations();
    let selectedCarp: CarpAgent | null = null;
    for (const c of this.carps) {
      if (c.id === this.selectedCarpId) {
        selectedCarp = { ...c };
        break;
      }
    }

    const resourcesCopy: Record<string, ResourceState> = {};
    for (const def of RESOURCES) {
      const r = this.resources[def.id];
      resourcesCopy[def.id] = {
        ...r,
        history: [...r.history],
      };
    }

    const tier = this.getCurrentTier();
    const currentBiomass = this.getCurrentBiomass();
    const overcrowdingSeverity = this.getOvercrowdingSeverity();
    const slots = this.getSlotCounts();

    return {
      day: Math.floor(this.day),
      simTimeSec: this.simTimeSec,
      era: this.era,
      eraName: ERA_INFO[this.era].name,
      mode: this.mode,
      speed: this.speed,
      paused: this.paused,
      evolutionPoints: Math.floor(this.evolutionPoints),
      carpCoins: Math.floor(this.carpCoins),
      ccIncomePerSec: this.ccIncomePerSec,
      aquariumTier: this.aquariumTier,
      maxPopulation: tier.maxPopulation,
      totalPopulation: this.getTotalPopulation(),
      individualPopulation: this.carps.length,
      aggregatedPopulation: this.getAggregatedPopulation(),
      aggregatedBySpecies: { ...this.aggregatedBySpecies },
      currentBiomass,
      maxBiomass: tier.maxBiomass,
      overcrowded: overcrowdingSeverity > 0,
      overcrowdingSeverity,
      energyProduced: this.energyProduced,
      energyConsumed: this.energyConsumed,
      equipmentSlotsUsed: slots.equipmentSlotsUsed,
      equipmentSlotsMax: slots.equipmentSlotsMax,
      decorationSlotsUsed: slots.decorationSlotsUsed,
      decorationSlotsMax: slots.decorationSlotsMax,
      ownedInventory: { ...this.ownedInventory },
      installedEquipment: this.installedEquipment.map((e) => ({ ...e })),
      activeSubstrateId: this.activeSubstrateId,
      lighting: { ...this.lighting },
      automation: { ...this.automation },
      marketplace: {
        ...this.marketplace,
        speciesDemand: { ...this.marketplace.speciesDemand },
        resourceDemand: { ...this.marketplace.resourceDemand },
      },
      passedInspections: [...this.passedInspections],
      latestInspection: this.inspectionHistory[0] ? { ...this.inspectionHistory[0] } : null,
      inspectionHistory: this.inspectionHistory.map((r) => ({ ...r, lines: r.lines.map((l) => ({ ...l })) })),
      inspectionCooldownSec: Math.ceil(this.inspectionCooldownSec),
      expansionBannerTier: this.expansionBannerTier,
      speciesPopulations,
      speciesDiscovered: Array.from(this.speciesDiscovered),
      speciesUnlocked: Array.from(this.speciesUnlocked),
      speciesAvailableToResearch: getAvailableResearchIds(
        this.speciesUnlocked,
        this.speciesDiscovered,
        this.resources,
        this.mode
      ),
      discoveryDays: { ...this.discoveryDays },
      activeResearch: this.activeResearch ? { ...this.activeResearch } : null,
      waterQuality: Math.round(this.waterQuality),
      oxygen: Math.round(this.oxygen),
      stability: Math.round(this.stability),
      realityStability: Math.round(this.realityStability),
      planetaryTempC: Number(this.planetaryTempC.toFixed(1)),
      economy: { ...this.economy },
      resources: resourcesCopy,
      activeEvents: this.activeEvents.map((e) => ({ ...e })),
      eventHistory: this.eventHistory.map((e) => ({ ...e })),
      notifications: this.notifications.slice(0, 20).map((n) => ({ ...n })),
      achievements: Array.from(this.achievements),
      tutorial: { ...this.tutorial },
      prestige: {
        ...this.prestige,
        permanentCarpediaIds: [...this.prestige.permanentCarpediaIds],
        unlockedAchievements: [...this.prestige.unlockedAchievements],
        activeBonuses: [...this.prestige.activeBonuses],
      },
      canResetUniverse: this.canResetUniverse(),
      history: [...this.history],
      selectedCarp,
      diagnostics: {
        fps: Math.round(this.currentFps),
        tickMs: Number(this.lastTickMs.toFixed(2)),
        nodeCount: this.nodes.length,
        particleCount: this.currentParticleCount,
        hasInvalidValues: this.hasInvalidSimulationValues(),
      },
    };
  }

  public serialize(slotId: string = 'autosave'): SaveSlotData {
    return {
      version: 2,
      slotId,
      savedAt: Date.now(),
      mode: this.mode,
      day: this.day,
      simTimeSec: this.simTimeSec,
      era: this.era,
      evolutionPoints: this.evolutionPoints,
      carpCoins: this.carpCoins,
      aquariumTier: this.aquariumTier,
      aggregatedBySpecies: { ...this.aggregatedBySpecies },
      ownedInventory: { ...this.ownedInventory },
      installedEquipment: this.installedEquipment.map((e) => ({ ...e })),
      activeSubstrateId: this.activeSubstrateId,
      lighting: { ...this.lighting },
      automation: { ...this.automation },
      marketplace: JSON.parse(JSON.stringify(this.marketplace)),
      passedInspections: [...this.passedInspections],
      inspectionHistory: JSON.parse(JSON.stringify(this.inspectionHistory)),
      rngState: this.rng.getState(),
      speciesUnlocked: Array.from(this.speciesUnlocked),
      speciesDiscovered: Array.from(this.speciesDiscovered),
      discoveryDays: { ...this.discoveryDays },
      activeResearch: this.activeResearch ? { ...this.activeResearch } : null,
      resources: JSON.parse(JSON.stringify(this.resources)),
      carps: this.carps.map((c) => ({ ...c })),
      nodes: this.nodes.map((n) => ({ ...n })),
      activeEvents: this.activeEvents.map((e) => ({ ...e })),
      eventHistory: this.eventHistory.map((e) => ({ ...e })),
      achievements: Array.from(this.achievements),
      tutorial: { ...this.tutorial },
      prestige: JSON.parse(JSON.stringify(this.prestige)),
      economy: { ...this.economy },
      history: [...this.history],
      settings: { ...this.settings },
      nextEntityId: this.nextEntityId,
    };
  }

  public loadFromSave(data: SaveSlotData, applyOfflineCatchup: boolean = true): boolean {
    if (!data || (data.version !== 1 && data.version !== 2) || !data.resources || !Array.isArray(data.carps)) {
      return false;
    }

    const isLegacyV1 = data.version === 1 || typeof data.aquariumTier !== 'number';

    this.mode = data.mode ?? 'classic';
    this.day = sanitizeNumber(data.day, 1, 1e8);
    this.simTimeSec = sanitizeNumber(data.simTimeSec, 0, 1e10);
    this.era = (data.era >= 1 && data.era <= 6 ? data.era : 1) as EraId;
    this.evolutionPoints = sanitizeNumber(data.evolutionPoints, 0, 1e12);
    this.rng.setState(data.rngState ?? 20261128);

    this.speciesUnlocked = new Set(data.speciesUnlocked ?? [1]);
    this.speciesDiscovered = new Set(data.speciesDiscovered ?? [1]);
    this.discoveryDays = { ...(data.discoveryDays ?? { 1: 1 }) };
    this.activeResearch = data.activeResearch ? { ...data.activeResearch } : null;

    // Determine safe Aquarium Tier (migrating v1 saves without overcrowding!)
    const validCarps = data.carps.filter((c) => c && SPECIES_MAP[c.speciesId]);
    if (isLegacyV1) {
      let legacyBiomass = 0;
      for (const c of validCarps) legacyBiomass += getSpeciesBiomass(c.speciesId);
      const safeTier =
        AQUARIUM_TIERS.find(
          (t) => t.maxPopulation >= validCarps.length && t.maxBiomass >= legacyBiomass
        ) ?? AQUARIUM_TIERS[AQUARIUM_TIERS.length - 1];
      this.aquariumTier = safeTier.tier;
      this.carpCoins =
        this.mode === 'sandbox'
          ? 999999999
          : Math.round(280 * Math.pow(3.4, this.era - 1));
      this.aggregatedBySpecies = {};
      this.ownedInventory = { sub_gravel: 1 };
      this.installedEquipment = [];
      this.activeSubstrateId = 'sub_gravel';
      this.lighting = createDefaultLighting();
      this.automation = createDefaultAutomation();
      this.marketplace = createInitialMarketplace();
      this.passedInspections = [];
      this.inspectionHistory = [];
    } else {
      this.aquariumTier = Math.max(1, Math.min(12, Math.floor(data.aquariumTier ?? 1)));
      this.carpCoins = sanitizeNumber(data.carpCoins ?? 180, 0, 1e14);
      this.aggregatedBySpecies = {};
      if (data.aggregatedBySpecies && typeof data.aggregatedBySpecies === 'object') {
        for (const [k, v] of Object.entries(data.aggregatedBySpecies)) {
          const spId = Number(k);
          const cnt = Math.floor(Number(v));
          if (SPECIES_MAP[spId] && cnt > 0) this.aggregatedBySpecies[spId] = cnt;
        }
      }
      this.ownedInventory = { sub_gravel: 1, ...(data.ownedInventory ?? {}) };
      this.installedEquipment = Array.isArray(data.installedEquipment)
        ? data.installedEquipment
            .filter((e) => e && STORE_ITEM_MAP[e.itemId])
            .map((e) => ({
              ...e,
              x: sanitizeNumber(e.x, 0.06, 0.94),
              y: sanitizeNumber(e.y, 0.04, 0.94),
              condition: sanitizeNumber(e.condition, 0, 100),
              cooldownRemaining: sanitizeNumber(e.cooldownRemaining, 0, 3600),
              chargesRemaining: sanitizeNumber(e.chargesRemaining, 0, 999),
            }))
        : [];
      this.activeSubstrateId =
        data.activeSubstrateId && STORE_ITEM_MAP[data.activeSubstrateId]?.isSubstrate
          ? data.activeSubstrateId
          : 'sub_gravel';
      this.lighting = data.lighting ? { ...createDefaultLighting(), ...data.lighting } : createDefaultLighting();
      this.automation = data.automation
        ? { ...createDefaultAutomation(), ...data.automation }
        : createDefaultAutomation();
      this.marketplace = data.marketplace
        ? { ...createInitialMarketplace(), ...data.marketplace }
        : createInitialMarketplace();
      this.passedInspections = Array.isArray(data.passedInspections) ? [...data.passedInspections] : [];
      this.inspectionHistory = Array.isArray(data.inspectionHistory) ? [...data.inspectionHistory] : [];
    }

    const tier = this.getCurrentTier();
    const bounds = this.getTankBounds();

    // Merge saved resources safely against scaled tier capacity
    const freshResources = createInitialResources();
    for (const def of RESOURCES) {
      const saved = data.resources[def.id];
      const cap = def.maxCapacity * tier.resourceCapacityMultiplier;
      if (saved) {
        freshResources[def.id] = {
          amount: sanitizeNumber(saved.amount, 0, cap),
          ratePerSec: sanitizeNumber(saved.ratePerSec, -500, 500),
          peakAmount: sanitizeNumber(saved.peakAmount, 0, cap),
          totalProduced: sanitizeNumber(saved.totalProduced, 0, 1e12),
          totalConsumed: sanitizeNumber(saved.totalConsumed, 0, 1e12),
          discovered: Boolean(saved.discovered),
          history: Array.isArray(saved.history) ? saved.history.slice(-36) : [0],
        };
      }
      this.prevResourceAmounts[def.id] = freshResources[def.id].amount;
    }
    this.resources = freshResources;

    this.carps = validCarps.map((c) => ({
      ...c,
      x: sanitizeNumber(c.x, bounds.marginX + 20, bounds.width - bounds.marginX - 20),
      y: sanitizeNumber(c.y, bounds.waterTop + 20, bounds.substrateY - 20),
      health: sanitizeNumber(c.health, 1, 100),
      hunger: sanitizeNumber(c.hunger, 0, 100),
      energy: sanitizeNumber(c.energy, 0, 100),
      protected: Boolean(c.protected),
    }));

    this.nodes = Array.isArray(data.nodes)
      ? data.nodes.map((n) => ({
          ...n,
          x: sanitizeNumber(n.x, bounds.marginX + 20, bounds.width - bounds.marginX - 20),
          y: sanitizeNumber(n.y, bounds.waterTop + 20, bounds.substrateY - 12),
        }))
      : [];
    this.activeEvents = Array.isArray(data.activeEvents) ? data.activeEvents.map((e) => ({ ...e })) : [];
    this.eventHistory = Array.isArray(data.eventHistory) ? data.eventHistory.map((e) => ({ ...e })) : [];
    this.achievements = new Set(data.achievements ?? []);
    this.tutorial = data.tutorial
      ? { ...data.tutorial }
      : { active: false, step: 8, completed: true, dismissed: true };
    this.prestige = data.prestige ? { ...createInitialPrestige(), ...data.prestige } : createInitialPrestige();
    this.economy = data.economy ? { ...createInitialEconomy(), ...data.economy } : createInitialEconomy();
    this.history = Array.isArray(data.history) ? [...data.history] : [];
    this.settings = data.settings ? { ...createDefaultSettings(), ...data.settings } : createDefaultSettings();
    this.nextEntityId = Math.max(100, data.nextEntityId ?? 100);
    this.selectedCarpId = null;
    this.inspectionCooldownSec = 0;
    this.expansionBannerTier = null;
    this.expansionBannerTimer = 0;

    this.syncPhysicalNodes();

    if (isLegacyV1) {
      this.pushNotification(
        'Save Migrated to Store Update',
        `Assigned ${tier.name} and ${this.carpCoins.toLocaleString()} CC to preserve your existing ecosystem safely.`,
        'success'
      );
    }

    if (applyOfflineCatchup && data.savedAt) {
      const elapsedSec = Math.max(0, (Date.now() - data.savedAt) / 1000);
      if (elapsedSec > 15 && this.getTotalPopulation() > 0) {
        const cappedSimSec = Math.min(45, elapsedSec * 0.1);
        const prevImmortal = this.settings.sandboxImmortal;
        const prevMode = this.mode;
        this.settings.sandboxImmortal = true;
        const steps = Math.floor(cappedSimSec / FIXED_DT);
        this.stepFixedSteps(Math.min(1350, steps));
        this.settings.sandboxImmortal = prevImmortal;
        this.mode = prevMode;
        this.pushNotification(
          'Welcome Back',
          `Simulated ${Math.round(cappedSimSec)}s of gentle offline aquarium activity while you were away.`,
          'info'
        );
      }
    }

    return true;
  }
}
